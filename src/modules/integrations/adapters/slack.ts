import { publicFetch } from "../../../lib/safeFetch";
import { fail } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Slack: accessToken = an incoming webhook URL for one channel
// (https://hooks.slack.com/services/...). Text only; links unfurl as Slack shows them.
export const SlackAdapter: PlatformAdapter = {
  key: "sl",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text } = input;
    if (!accessToken) return fail("Missing Slack webhook URL");
    try {
      const res = await publicFetch(accessToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 40000) }),
      });
      const body = (await res.text()).trim();
      if (!res.ok || (body && body !== "ok")) return fail(`Slack ${res.status}: ${body.slice(0, 120)}`);
      return { ok: true, externalPostId: `webhook-${Date.now()}` };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
