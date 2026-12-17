import { fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Telegram: free Bot API. accessToken = bot token, externalAccountId = chat id/@channel.
// Text -> sendMessage. One photo/video -> sendPhoto/sendVideo. 2-10 -> an album.
// Telegram fetches files by URL (photos up to 5 MB, video up to 20 MB). Captions
// are capped at 1,024 characters, so longer text follows as its own message.
const CAPTION_MAX = 1024;

async function call(token: string, method: string, body: any): Promise<any> {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await json(res);
  if (!data.ok) throw new Error(data.description || `HTTP ${res.status}`);
  return data.result;
}

export const TelegramAdapter: PlatformAdapter = {
  key: "tg",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId: chat_id } = input;
    if (!chat_id) return fail("Missing Telegram chat id");
    const media = mediaOf(input).slice(0, 10);
    const fits = text.length <= CAPTION_MAX;
    const caption = fits && text ? text : undefined;
    try {
      let first: any;
      if (media.length === 1) {
        const m = media[0];
        first = await call(accessToken, m.kind === "video" ? "sendVideo" : "sendPhoto", { chat_id, [m.kind === "video" ? "video" : "photo"]: m.url, caption });
      } else if (media.length > 1) {
        const group = media.map((m, i) => ({ type: m.kind === "video" ? "video" : "photo", media: m.url, ...(i === 0 && caption ? { caption } : {}) }));
        const msgs = await call(accessToken, "sendMediaGroup", { chat_id, media: group });
        first = msgs[0];
      }
      if (!media.length || (!fits && text)) {
        const msg = await call(accessToken, "sendMessage", { chat_id, text });
        first = first ?? msg;
      }
      return { ok: true, externalPostId: String(first.message_id) };
    } catch (e: any) {
      return fail(`Telegram: ${e?.message ?? "Network error"}`);
    }
  },
};
