import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Discord: accessToken holds the channel webhook URL (simplest free path).
export const DiscordAdapter: PlatformAdapter = {
  key: "dc",
  async publish({ accessToken, text }: PublishInput): Promise<PublishResult> {
    if (!accessToken) return { ok: false, actionRequired: false, message: "Missing Discord webhook URL" };
    try {
      const res = await fetch(accessToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      if (res.status !== 204 && !res.ok) return { ok: false, actionRequired: false, message: `Discord ${res.status}` };
      return { ok: true, externalPostId: `webhook-${Date.now()}` };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
