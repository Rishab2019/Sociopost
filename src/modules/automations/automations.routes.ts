import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error";
import { isFreePlan } from "../../lib/freePlan";
import { assertPublicDestination, SafeFetchError } from "../../lib/safeFetch";

// Automations post on a schedule, so they come with paid plans like scheduling.
const FREE_NO_AUTOMATIONS = "Automations post on a schedule, which comes with paid plans. Upgrade to use them.";

export const automationsRouter = Router();
automationsRouter.use(authGuard, workspaceGuard);

// An automation may only post to this workspace's own accounts, and a feed must be
// a public web address (the server reads it on a schedule).
export async function checkConfig(workspaceId: string, config: unknown): Promise<Record<string, any>> {
  if (config == null || typeof config !== "object" || Array.isArray(config)) throw new AppError(400, "Automation settings aren't valid.");
  const cfg = config as Record<string, any>;
  if (cfg.accountIds !== undefined) {
    if (!Array.isArray(cfg.accountIds) || cfg.accountIds.length > 50 || cfg.accountIds.some((id: unknown) => typeof id !== "string")) {
      throw new AppError(400, "Pick the accounts again.");
    }
    const ids = [...new Set(cfg.accountIds as string[])];
    const n = ids.length ? await prisma.socialAccount.count({ where: { id: { in: ids }, workspaceId } }) : 0;
    if (n !== ids.length) throw new AppError(400, "One or more accounts are invalid for this workspace");
    cfg.accountIds = ids;
  }
  if (cfg.feedUrl !== undefined && cfg.feedUrl !== "") {
    if (typeof cfg.feedUrl !== "string" || cfg.feedUrl.length > 2000) throw new AppError(400, "That feed address isn't valid.");
    try {
      cfg.feedUrl = (await assertPublicDestination(cfg.feedUrl)).toString();
    } catch (e) {
      throw new AppError(400, e instanceof SafeFetchError ? e.message : "That feed address isn't valid.");
    }
  }
  return cfg;
}

automationsRouter.get("/", async (req, res) => {
  res.json(await prisma.automation.findMany({ where: { workspaceId: req.workspaceId }, orderBy: { createdAt: "asc" } }));
});

const createSchema = z.object({
  kind: z.enum(["rss", "blog", "evergreen", "recurring", "campaign", "approval"]),
  name: z.string().min(1).max(120),
  config: z.record(z.any()).default({}),
  enabled: z.boolean().default(true),
});

automationsRouter.post("/", validate(createSchema), async (req, res) => {
  const b = req.body as z.infer<typeof createSchema>;
  if (b.enabled && (await isFreePlan(req.workspaceId!))) throw new AppError(402, FREE_NO_AUTOMATIONS);
  const config = await checkConfig(req.workspaceId!, b.config);
  const a = await prisma.automation.create({ data: { workspaceId: req.workspaceId!, kind: b.kind, name: b.name, config, enabled: b.enabled } });
  res.status(201).json(a);
});

automationsRouter.patch("/:id", async (req, res) => {
  const a = await prisma.automation.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!a) throw new AppError(404, "Automation not found");
  if ((typeof req.body.enabled === "boolean" ? req.body.enabled : a.enabled) && (await isFreePlan(req.workspaceId!))) throw new AppError(402, FREE_NO_AUTOMATIONS);
  const config = req.body.config === undefined ? (a.config as any) : await checkConfig(req.workspaceId!, req.body.config);
  const enabled = typeof req.body.enabled === "boolean" ? req.body.enabled : a.enabled;
  const name = typeof req.body.name === "string" && req.body.name.trim() ? req.body.name.slice(0, 120) : a.name;
  const updated = await prisma.automation.update({ where: { id: a.id }, data: { enabled, config, name } });
  res.json(updated);
});

automationsRouter.delete("/:id", async (req, res) => {
  const a = await prisma.automation.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!a) throw new AppError(404, "Automation not found");
  await prisma.automation.delete({ where: { id: a.id } });
  res.json({ ok: true });
});
