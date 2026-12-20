import { publicFetch } from "../../../lib/safeFetch";
import { fail } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Mattermost: accessToken = an incoming webhook URL (https://<server>/hooks/<id>).
// Text (Markdown) only.
export const MattermostAdapter: PlatformAdapter = {
  key: "mm",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text } = input;
    if (!accessToken) return fail("Missing Mattermost webhook URL");
    try {
      const res = await publicFetch(accessToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 16383) }),
      });
      if (!res.ok) return fail(`Mattermost ${res.status}: ${(await res.text()).slice(0, 120)}`);
      return { ok: true, externalPostId: `webhook-${Date.now()}` };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
