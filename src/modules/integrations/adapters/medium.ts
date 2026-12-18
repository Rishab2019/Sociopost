import { fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Medium. accessToken = integration token, externalAccountId = author id.
// Medium stopped issuing new integration tokens, so only people who already have
// one can connect. Images are placed in the story; Medium copies them on publish.
export const MediumAdapter: PlatformAdapter = {
  key: "md",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    if (!externalAccountId) return fail("Missing Medium author id");
    const lines = text.split("\n");
    const title = (lines[0] || "New story").slice(0, 100);
    const images = mediaOf(input).filter((m) => m.kind === "image").map((m) => `![](${m.url})`);
    const content = [`# ${title}`, ...images, lines.slice(1).join("\n").trim() || text].join("\n\n");
    try {
      const res = await fetch(`https://api.medium.com/v1/users/${externalAccountId}/posts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ title, contentFormat: "markdown", content, publishStatus: "public" }),
      });
      const data = await json(res);
      if (!res.ok) return fail(`Medium: ${data?.errors?.[0]?.message ?? res.status}`);
      return { ok: true, externalPostId: String(data?.data?.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
