import { publicFetch } from "../../../lib/safeFetch";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";
import { env } from "../../../config/env";
import { download, mediaOf } from "./media";

// Discord: accessToken holds the channel webhook URL (simplest free path).
// If DISCORD_RELAY_URL is set, posts go through that relay (a Cloudflare Worker)
// instead of hitting the webhook directly — Discord rate-limits webhook posts from
// shared datacenter IPs, and the relay egresses from an IP Discord doesn't throttle.
// Images and video are attached as files (up to 10, Discord's 25 MB limit per
// upload) and always go straight to the webhook, since the relay only carries text.
export const DiscordAdapter: PlatformAdapter = {
  key: "dc",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text } = input;
    if (!accessToken) return { ok: false, actionRequired: false, message: "Missing Discord webhook URL" };
    const items = mediaOf(input).slice(0, 10);
    const files: { buf: Buffer; type: string; filename: string }[] = [];
    try {
      for (let i = 0; i < items.length; i++) {
        const f = await download(items[i].url, items[i].kind);
        files.push({ ...f, filename: `${i}-${f.filename}` });
      }
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: `Discord media: ${e?.message ?? "failed"}` };
    }
    const relay = files.length ? "" : env.discordRelayUrl;
    const multipart = () => {
      const fd = new FormData();
      fd.append("payload_json", JSON.stringify({ content: text.slice(0, 2000) }));
      files.forEach((f, i) => fd.append(`files[${i}]`, new Blob([f.buf], { type: f.type }), f.filename));
      return fd;
    };
    const send = () =>
      files.length
        ? publicFetch(accessToken, { method: "POST", body: multipart() })
        : relay
        ? fetch(relay, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Relay-Secret": env.discordRelaySecret },
            body: JSON.stringify({ webhook: accessToken, content: text }),
          })
        : publicFetch(accessToken, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: text }),
          });
    try {
      let res = await send();
      // Discord rate-limits webhooks (often by source IP on shared hosts). Honor the
      // retry-after it sends and try once more, so a throttled post still lands.
      if (res.status === 429) {
        let waitMs = 2000;
        const header = res.headers.get("retry-after");
        if (header) waitMs = Math.ceil(parseFloat(header) * 1000);
        try {
          const body: any = await res.clone().json();
          if (body && typeof body.retry_after === "number") waitMs = Math.ceil(body.retry_after * 1000);
        } catch {}
        waitMs = Math.min(Math.max(waitMs, 1000) + 250, 15000);
        await new Promise((r) => setTimeout(r, waitMs));
        res = await send();
      }
      if (res.status !== 204 && !res.ok) return { ok: false, actionRequired: false, message: `Discord ${res.status}` };
      return { ok: true, externalPostId: `webhook-${Date.now()}` };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
