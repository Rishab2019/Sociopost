import { prisma } from "../../lib/prisma";
import { encrypt, decrypt } from "../../lib/crypto";
import { AppError } from "../../middleware/error";

// Bring-your-own-key: a workspace's own provider API keys.
// Text: Anthropic (Claude), OpenAI (ChatGPT/GPT), Google (Gemini).
// Images: OpenAI (GPT image), Google (Gemini Nano Banana). A Claude key is text only.
// Keys belong to the workspace, so one key covers every brand in it. The plan's
// included allowance is used first; the key takes over when it runs out.
// Keys are encrypted at rest and never returned to the client.
export type AiProvider = "anthropic" | "openai" | "google";
const PROVIDERS: AiProvider[] = ["anthropic", "openai", "google"];

function validateKey(provider: AiProvider, key: string): string {
  const k = (key || "").trim();
  if (!k) throw new AppError(400, "API key is required");
  if (k.length < 20) throw new AppError(400, "That API key looks too short.");
  if (provider === "anthropic" && !k.startsWith("sk-ant-"))
    throw new AppError(400, "That doesn't look like an Anthropic key — it should start with 'sk-ant-'.");
  if (provider === "openai" && !k.startsWith("sk-"))
    throw new AppError(400, "That doesn't look like an OpenAI key — it should start with 'sk-'.");
  if (provider === "google" && !k.startsWith("AIza"))
    throw new AppError(400, "That doesn't look like a Google AI key — it should start with 'AIza'.");
  return k;
}

export async function setKey(workspaceId: string, provider: AiProvider, apiKey: string) {
  if (!PROVIDERS.includes(provider)) throw new AppError(400, "Unknown AI provider");
  const k = validateKey(provider, apiKey);
  const last4 = k.slice(-4);
  await prisma.aiKey.upsert({
    where: { workspaceId_provider: { workspaceId, provider } },
    update: { encKey: encrypt(k), last4 },
    create: { workspaceId, provider, encKey: encrypt(k), last4 },
  });
  return { provider, connected: true, last4 };
}

export async function removeKey(workspaceId: string, provider: AiProvider) {
  if (!PROVIDERS.includes(provider)) throw new AppError(400, "Unknown AI provider");
  await prisma.aiKey.deleteMany({ where: { workspaceId, provider } });
  return { provider, connected: false };
}

// Public status for the UI — no secrets, only whether connected and the last 4 chars.
export async function listKeys(workspaceId: string) {
  const rows = await prisma.aiKey.findMany({ where: { workspaceId }, select: { provider: true, last4: true } });
  const out: Record<string, { connected: boolean; last4?: string }> = {
    anthropic: { connected: false },
    openai: { connected: false },
    google: { connected: false },
  };
  for (const r of rows) out[r.provider] = { connected: true, last4: r.last4 };
  return out;
}

// Decrypted keys for generation. Internal use only — never expose these.
export async function getWorkspaceKeys(workspaceId: string): Promise<{ anthropic?: string; openai?: string; google?: string }> {
  const rows = await prisma.aiKey.findMany({ where: { workspaceId } });
  const out: { anthropic?: string; openai?: string; google?: string } = {};
  for (const r of rows) {
    try {
      (out as any)[r.provider] = decrypt(r.encKey);
    } catch {
      /* skip a corrupt row rather than failing the whole generation */
    }
  }
  return out;
}
