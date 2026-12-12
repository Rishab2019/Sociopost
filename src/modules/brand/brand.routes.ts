import { Router } from "express";
import { z } from "zod";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { getProfile, saveProfile, analyzeVoice, generateWeek } from "./brand.service";

export const brandRouter = Router();
brandRouter.use(authGuard, workspaceGuard);

brandRouter.get("/", async (req, res) => {
  res.json(await getProfile(req.workspaceId!));
});

const saveSchema = z.object({
  brandName: z.string().max(120).optional(),
  description: z.string().max(2000).optional(),
  audience: z.string().max(1000).optional(),
  tone: z.string().max(1000).optional(),
  topics: z.array(z.string().max(120)).max(20).optional(),
  networks: z.array(z.string().max(40)).max(20).optional(),
  samples: z.string().max(5000).optional(),
  cadencePerWeek: z.number().int().min(1).max(14).optional(),
  autoWeekly: z.boolean().optional(),
});
brandRouter.put("/", validate(saveSchema), async (req, res) => {
  res.json(await saveProfile(req.workspaceId!, req.body));
});

brandRouter.post("/analyze", async (req, res) => {
  res.json(await analyzeVoice(req.workspaceId!, req.userId!));
});

const genSchema = z.object({ count: z.number().int().min(1).max(14).optional() });
brandRouter.post("/generate", validate(genSchema), async (req, res) => {
  const b = req.body as z.infer<typeof genSchema>;
  res.json(await generateWeek(req.workspaceId!, req.userId!, b.count));
});
