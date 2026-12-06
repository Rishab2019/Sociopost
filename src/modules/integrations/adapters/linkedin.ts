import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// LinkedIn Posts API. accessToken = member/org token,
// externalAccountId = author URN (e.g. "urn:li:person:xxxx" or "urn:li:organization:123").
export const LinkedInAdapter: PlatformAdapter = {
  key: "li",
  async publish({ accessToken, text, externalAccountId }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing LinkedIn author URN" };
    try {
      const res = await fetch("https://api.linkedin.com/rest/posts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "LinkedIn-Version": "202411",
          "X-Restli-Protocol-Version": "2.0.0",
        },
        body: JSON.stringify({
          author: externalAccountId,
          commentary: text,
          visibility: "PUBLIC",
          distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
          lifecycleState: "PUBLISHED",
          isReshareDisabledByAuthor: false,
        }),
      });
      if (!res.ok) return { ok: false, actionRequired: false, message: `LinkedIn ${res.status}: ${await res.text()}` };
      // The created post id is returned in the x-restli-id header.
      const id = res.headers.get("x-restli-id") ?? `li-${Date.now()}`;
      return { ok: true, externalPostId: id };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
