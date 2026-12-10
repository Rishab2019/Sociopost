import { PlatformAdapter, PublishInput, PublishResult } from "./types";
import { env } from "../../../config/env";

// Discord: accessToken holds the channel webhook URL (simplest free path).
// If DISCORD_RELAY_URL is set, posts go through that relay (a Cloudflare Worker)
// instead of hitting the webhook directly — Discord rate-limits webhook posts from
// shared datacenter IPs, and the relay egresses from an IP Discord doesn't throttle.
export const DiscordAdapter: PlatformAdapter = {
  key: "dc",
  async publish({ accessToken, text }: PublishInput): Promise<PublishResult> {
    if (!accessToken) return { ok: false, actionRequired: false, message: "Missing Discord webhook URL" };
    const relay = env.discordRelayUrl;
    const send = () =>
      relay
        ? fetch(relay, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Relay-Secret": env.discordRelaySecret },
            body: JSON.stringify({ webhook: accessToken, content: text }),
          })
        : fetch(accessToken, {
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
