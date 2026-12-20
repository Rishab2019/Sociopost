import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { authGuard, canPublish, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error";
import { enqueueDestination } from "../../workers/queue";
import { publishDestination } from "./publish.service";
import { validateForPlatform } from "../integrations/validate";
import { disconnectedAccounts, scheduleProblem } from "./postChecks";
import { SPECS } from "../integrations/specs";
import * as credits from "../credits/credits.service";
import { moderateText } from "../moderation/moderation.service";
import { isAdminWorkspace, isFreePlan } from "../../lib/freePlan";
import { checkMediaKeys } from "../../lib/mediaKeys";

export const postsRouter = Router();
postsRouter.use(authGuard, workspaceGuard);

// Per-platform media/content constraints, so the composer can validate an
// upload (accepted types, max images, whether media is required) before send.
postsRouter.get("/specs", (_req, res) => res.json({ specs: SPECS }));

// Preflight: adapt/validate per destination so the composer can show truncation
// and "needs media" warnings before anything is scheduled.
const validateSchema = z.object({ sharedText: z.string().default(""), destinations: z.array(z.object({ accountId: z.string(), text: z.string().optional(), mediaCount: z.number().default(0) })).min(1) });
postsRouter.post("/validate", validate(validateSchema), async (req, res) => {
  const b = req.body as z.infer<typeof validateSchema>;
  const accounts = await prisma.socialAccount.findMany({
    where: { id: { in: b.destinations.map((d) => d.accountId) }, workspaceId: req.workspaceId },
    include: { platform: { select: { key: true, name: true } } },
  });
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const results = b.destinations.map((d) => {
    const acct = byId.get(d.accountId);
    if (!acct) return { accountId: d.accountId, ok: false, errors: ["Unknown account"], warnings: [], adaptedText: "" };
    const r = validateForPlatform(acct.platform.key, { text: d.text?.trim() ? d.text : b.sharedText, mediaCount: d.mediaCount });
    return { accountId: d.accountId, platform: acct.platform.key, handle: acct.handle, ...r };
  });
  res.json({ results });
});

const destSchema = z.object({
  accountId: z.string(),
  text: z.string().optional(), // per-destination variant; falls back to sharedText
  mediaKeys: z.array(z.string()).optional(),
  scheduledAt: z.string().datetime().optional(),
  timezone: z.string().optional(),
});

const createSchema = z.object({
  sharedText: z.string().default(""),
  action: z.enum(["draft", "schedule", "publish"]).default("draft"),
  destinations: z.array(destSchema).min(1),
});

// Create one campaign -> one post with a destination per account.
postsRouter.post("/", canPublish, validate(createSchema), async (req, res) => {
  const b = req.body as z.infer<typeof createSchema>;

  // All target accounts must belong to this workspace and be connected.
  const accountIds = b.destinations.map((d) => d.accountId);
  const accounts = await prisma.socialAccount.findMany({ where: { id: { in: accountIds }, workspaceId: req.workspaceId }, include: { platform: { select: { key: true, name: true } } } });
  if (accounts.length !== new Set(accountIds).size) throw new AppError(400, "One or more accounts are invalid for this workspace");
  if (b.action !== "draft") {
    // Problems the networks would reject later: say so now, before anything is used up.
    const gone = disconnectedAccounts(accounts.map((a) => ({ status: a.status, handle: a.handle, platformName: a.platform.name })));
    if (gone.length) throw new AppError(422, `Reconnect ${gone.join(", ")} under Accounts before posting there, or remove ${gone.length === 1 ? "it" : "them"} from this post.`);
    const when = scheduleProblem(b.action, b.destinations.map((d) => d.scheduledAt));
    if (when) throw new AppError(422, when);
    const byId = new Map(accounts.map((a) => [a.id, a]));
    const problems: string[] = [];
    for (const d of b.destinations) {
      const acct = byId.get(d.accountId)!;
      const text = d.text?.trim() ? d.text : b.sharedText;
      const r = validateForPlatform(acct.platform.key, { text, mediaCount: d.mediaKeys?.length ?? 0 });
      for (const e of r.errors) problems.push(`${acct.handle}: ${e}`);
    }
    if (problems.length) throw new AppError(422, problems.slice(0, 5).join(" "));
  }
  // Files must be this workspace's own uploads, or links to the public internet.
  for (const d of b.destinations) await checkMediaKeys(d.mediaKeys, req.workspaceId!);

  // Each plan caps how many social accounts one post can go to at once.
  const perPost = await prisma.entitlement.findUnique({ where: { workspaceId: req.workspaceId! }, select: { maxAccountsPerPost: true } });
  const maxPer = perPost?.maxAccountsPerPost ?? 20;
  if (b.action !== "draft" && !(await isAdminWorkspace(req.workspaceId!)) && new Set(accountIds).size > maxPer) {
    throw new AppError(402, `Your plan posts to up to ${maxPer} account${maxPer === 1 ? "" : "s"} at a time. Pick fewer accounts, or upgrade to post to more at once.`);
  }

  // Free publishes now only; scheduling comes with paid plans. A draft keeps no
  // send time on Free, so it can't be scheduled later through this route either.
  const wantsTime = b.action === "schedule" || b.destinations.some((d) => d.scheduledAt);
  if (wantsTime && (await isFreePlan(req.workspaceId!))) {
    if (b.action === "schedule") throw new AppError(402, "Scheduling comes with paid plans. Publish now, or upgrade to schedule posts.");
    b.destinations.forEach((d) => { delete d.scheduledAt; });
  }

  // AI safety review before anything goes live (publish or schedule). Drafts skip it.
  if (b.action !== "draft") {
    const texts = [b.sharedText, ...b.destinations.map((d) => d.text || "")].filter((t) => t && t.trim());
    for (const t of texts) {
      const verdict = await moderateText(t);
      if (!verdict.ok) throw new AppError(422, `Content review blocked this post: it ${verdict.reason}. Edit the text and try again.`);
    }

    // Per-post text cap: one post can't drain the whole month's text allowance.
    // The limit is the workspace's plan entitlement (admin-configurable). 0 = unlimited.
    const ent = await prisma.entitlement.findUnique({ where: { workspaceId: req.workspaceId! }, select: { maxPostChars: true } });
    const limit = (await isAdminWorkspace(req.workspaceId!)) ? 0 : ent?.maxPostChars ?? 0;
    if (limit > 0) {
      // Check the text that actually goes out per destination (variant, else shared).
      const outgoing = b.destinations.map((d) => (d.text && d.text.trim() ? d.text : b.sharedText) || "");
      const longest = outgoing.reduce((m, t) => Math.max(m, t.length), b.sharedText.length);
      if (longest > limit) {
        throw new AppError(422, `This post is ${longest} characters, over your plan's ${limit}-character per-post limit. Shorten it or upgrade for a higher limit.`);
      }
    }
  }

  // Scheduling/publishing a campaign consumes one adaptive post. Drafts are free.
  // A 402 here is the "upgrade for more adaptive posts" trigger on the client.
  if (b.action !== "draft") await credits.consumeAdaptive(req.workspaceId!, req.userId!);

  const post = await prisma.post.create({
    data: {
      workspaceId: req.workspaceId!,
      sharedText: b.sharedText,
      status: b.action === "draft" ? "draft" : b.action === "schedule" ? "scheduled" : "publishing",
      createdById: req.userId,
      destinations: {
        create: b.destinations.map((d) => ({
          socialAccountId: d.accountId,
          text: d.text ?? "",
          mediaKeys: d.mediaKeys ?? [],
          scheduledAt: d.scheduledAt ? new Date(d.scheduledAt) : null,
          timezone: d.timezone ?? "UTC",
          status: b.action === "draft" ? "DRAFT" : b.action === "schedule" ? "SCHEDULED" : "QUEUED",
        })),
      },
    },
    include: { destinations: true },
  });

  // Publish now: enqueue each destination as its own job.
  if (b.action === "publish") {
    for (const d of post.destinations) await enqueueDestination(d.id);
  }

  res.status(201).json(post);
});

postsRouter.get("/", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const posts = await prisma.post.findMany({
    where: { workspaceId: req.workspaceId, ...(status ? { status } : {}) },
    include: { destinations: { include: { socialAccount: { include: { platform: { select: { key: true } } } } } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  res.json(posts);
});

// Retry only the failed destinations — successes are never touched.
postsRouter.post("/:id/retry", canPublish, async (req, res) => {
  const post = await prisma.post.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId }, include: { destinations: true } });
  if (!post) throw new AppError(404, "Post not found");
  const toRetry = post.destinations.filter((d) => d.status === "FAILED" || d.status === "RETRY_PENDING");
  for (const d of toRetry) {
    await prisma.postDestination.update({ where: { id: d.id }, data: { status: "QUEUED", lastError: null } });
    await enqueueDestination(d.id);
  }
  res.json({ retried: toRetry.length });
});

// Edit a draft in place: update its shared text and destinations. Drafts only —
// scheduled/published/publishing posts are not edited here.
const editSchema = z.object({
  sharedText: z.string().max(20000),
  destinations: z
    .array(z.object({ accountId: z.string(), text: z.string().max(20000).optional(), mediaKeys: z.array(z.string()).optional() }))
    .min(1),
});
postsRouter.patch("/:id", validate(editSchema), async (req, res) => {
  const b = req.body as z.infer<typeof editSchema>;
  const post = await prisma.post.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId! } });
  if (!post) throw new AppError(404, "Post not found");
  if (post.status !== "draft") throw new AppError(400, "Only drafts can be edited here.");

  const accountIds = b.destinations.map((d) => d.accountId);
  const accounts = await prisma.socialAccount.findMany({ where: { id: { in: accountIds }, workspaceId: req.workspaceId } });
  if (accounts.length !== new Set(accountIds).size) throw new AppError(400, "One or more accounts are invalid for this workspace");
  for (const d of b.destinations) await checkMediaKeys(d.mediaKeys, req.workspaceId!);

  await prisma.$transaction([
    prisma.postDestination.deleteMany({ where: { postId: post.id } }),
    prisma.post.update({
      where: { id: post.id },
      data: {
        sharedText: b.sharedText,
        destinations: {
          create: b.destinations.map((d) => ({ socialAccountId: d.accountId, text: d.text ?? "", mediaKeys: d.mediaKeys ?? [], status: "DRAFT" })),
        },
      },
    }),
  ]);
  const updated = await prisma.post.findUnique({ where: { id: post.id }, include: { destinations: true } });
  res.json(updated);
});

// Delete a draft or a failed post (and its destinations). Live/scheduled posts
// are protected so nothing in flight is removed by accident.
postsRouter.delete("/:id", async (req, res) => {
  const post = await prisma.post.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId! } });
  if (!post) throw new AppError(404, "Post not found");
  if (post.status !== "draft" && post.status !== "failed") throw new AppError(400, "Only drafts or failed posts can be deleted.");
  await prisma.$transaction([
    prisma.postDestination.deleteMany({ where: { postId: post.id } }),
    prisma.post.delete({ where: { id: post.id } }),
  ]);
  res.json({ ok: true });
});

// Publish a single destination immediately (used by "Publish now" on one account).
postsRouter.post("/destination/:destId/publish", canPublish, async (req, res) => {
  const dest = await prisma.postDestination.findFirst({
    where: { id: req.params.destId, post: { workspaceId: req.workspaceId } },
  });
  if (!dest) throw new AppError(404, "Destination not found");
  await publishDestination(dest.id);
  const updated = await prisma.postDestination.findUnique({ where: { id: dest.id } });
  res.json(updated);
});
