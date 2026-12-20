import { Router } from "express";
import { z } from "zod";
import { authGuard, workspaceGuard } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { redeemLimiter } from "../../middleware/rateLimit";
import { redeemCode } from "./appsumo.service";

export const appsumoRouter = Router();
appsumoRouter.use(authGuard, workspaceGuard);

const schema = z.object({ code: z.string().min(4).max(64) });

appsumoRouter.post("/redeem", redeemLimiter, validate(schema), async (req, res) => {
  const { code } = req.body as z.infer<typeof schema>;
  const out = await redeemCode(code.trim().toUpperCase(), req.workspaceId!);
  res.json({ ok: true, ...out });
});
