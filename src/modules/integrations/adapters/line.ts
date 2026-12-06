import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// LINE Messaging API broadcast. accessToken = channel access token.
// Broadcasts to all followers (free monthly quota, then paid).
export const LineAdapter: PlatformAdapter = {
  key: "ln",
  async publish({ accessToken, text }: PublishInput): Promise<PublishResult> {
    try {
      const res = await fetch("https://api.line.me/v2/bot/message/broadcast", {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ type: "text", text: text.slice(0, 5000) }] }),
      });
      if (!res.ok) return { ok: false, actionRequired: false, message: `LINE ${res.status}: ${await res.text()}` };
      return { ok: true, externalPostId: `line-${Date.now()}` };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
