import { publicFetch } from "../../../lib/safeFetch";
import { fail } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Microsoft Teams: accessToken = the URL of a Teams Workflows webhook ("Post to a
// channel when a webhook request is received"). Microsoft retired the old Office 365
// connectors, so posts go out as an Adaptive Card, which is what Workflows expects.
export const TeamsAdapter: PlatformAdapter = {
  key: "mt",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text } = input;
    if (!accessToken) return fail("Missing Teams workflow URL");
    const card = {
      type: "message",
      attachments: [
        {
          contentType: "application/vnd.microsoft.card.adaptive",
          contentUrl: null,
          content: {
            $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
            type: "AdaptiveCard",
            version: "1.4",
            body: [{ type: "TextBlock", text: text.slice(0, 20000), wrap: true }],
          },
        },
      ],
    };
    try {
      const res = await publicFetch(accessToken, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(card) });
      if (!res.ok) return fail(`Teams ${res.status}: ${(await res.text()).slice(0, 120)}`);
      return { ok: true, externalPostId: `workflow-${Date.now()}` };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
