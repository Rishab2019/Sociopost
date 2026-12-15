import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error";
import { isFreePlan } from "../../lib/freePlan";

// Automations post on a schedule, so they come with paid plans like scheduling.
const FREE_NO_AUTOMATIONS = "Automations post on a schedule, which comes with paid plans. Upgrade to use them.";

export const automationsRouter = Router();
automationsRouter.use(authGuard, workspaceGuard);

automationsRouter.get("/", async (req, res) => {
  res.json(await prisma.automation.findMany({ where: { workspaceId: req.workspaceId }, orderBy: { createdAt: "asc" } }));
});

const createSchema = z.object({
  kind: z.enum(["rss", "blog", "evergreen", "recurring", "campaign", "approval"]),
  name: z.string().min(1),
  config: z.record(z.any()).default({}),
  enabled: z.boolean().default(true),
});

automationsRouter.post("/", validate(createSchema), async (req, res) => {
  const b = req.body as z.infer<typeof createSchema>;
  if (b.enabled && (await isFreePlan(req.workspaceId!))) throw new AppError(402, FREE_NO_AUTOMATIONS);
  const a = await prisma.automation.create({ data: { workspaceId: req.workspaceId!, kind: b.kind, name: b.name, config: b.config, enabled: b.enabled } });
  res.status(201).json(a);
});

automationsRouter.patch("/:id", async (req, res) => {
  const a = await prisma.automation.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!a) throw new AppError(404, "Automation not found");
  if ((req.body.enabled ?? a.enabled) && (await isFreePlan(req.workspaceId!))) throw new AppError(402, FREE_NO_AUTOMATIONS);
  const updated = await prisma.automation.update({ where: { id: a.id }, data: { enabled: req.body.enabled ?? a.enabled, config: req.body.config ?? a.config, name: req.body.name ?? a.name } });
  res.json(updated);
});

automationsRouter.delete("/:id", async (req, res) => {
  const a = await prisma.automation.findFirst({ where: { id: req.params.id, workspaceId: req.workspaceId } });
  if (!a) throw new AppError(404, "Automation not found");
  await prisma.automation.delete({ where: { id: a.id } });
  res.json({ ok: true });
});
