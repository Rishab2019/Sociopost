import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Telegram: free Bot API. accessToken = bot token, externalAccountId = chat id/@channel.
export const TelegramAdapter: PlatformAdapter = {
  key: "tg",
  async publish({ accessToken, text, externalAccountId }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing Telegram chat id" };
    try {
      const res = await fetch(`https://api.telegram.org/bot${accessToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: externalAccountId, text }),
      });
      const data: any = await res.json();
      if (!data.ok) return { ok: false, actionRequired: false, message: `Telegram: ${data.description}` };
      return { ok: true, externalPostId: String(data.result.message_id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
