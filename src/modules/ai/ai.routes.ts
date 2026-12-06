import { Router } from "express";
import { z } from "zod";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { getBalances } from "../credits/credits.service";
import { generateImage, generateText } from "./ai.service";

export const aiRouter = Router();
aiRouter.use(authGuard, workspaceGuard);

aiRouter.get("/credits", async (req, res) => {
  res.json(await getBalances(req.workspaceId!));
});

const textSchema = z.object({
  prompt: z.string().min(1),
  system: z.string().optional(),
  tier: z.enum(["economy", "premium"]).optional(),
});

// 402 here is the signal the client turns into the "Upgrade to continue" popup.
aiRouter.post("/text", validate(textSchema), async (req, res) => {
  const b = req.body as z.infer<typeof textSchema>;
  const out = await generateText({ workspaceId: req.workspaceId!, userId: req.userId!, prompt: b.prompt, system: b.system, tier: b.tier });
  res.json(out);
});

const imageSchema = z.object({ prompt: z.string().min(1), tier: z.enum(["economy", "advanced"]).optional() });

aiRouter.post("/image", validate(imageSchema), async (req, res) => {
  const b = req.body as z.infer<typeof imageSchema>;
  const out = await generateImage({ workspaceId: req.workspaceId!, userId: req.userId!, prompt: b.prompt, tier: b.tier });
  res.json(out);
});
