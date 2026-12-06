import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Medium. accessToken = integration token, externalAccountId = author id.
export const MediumAdapter: PlatformAdapter = {
  key: "md",
  async publish({ accessToken, text, externalAccountId }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing Medium author id" };
    const title = (text.split("\n")[0] || "New story").slice(0, 100);
    try {
      const res = await fetch(`https://api.medium.com/v1/users/${externalAccountId}/posts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ title, contentFormat: "markdown", content: text, publishStatus: "public" }),
      });
      const data: any = await res.json();
      if (!res.ok) return { ok: false, actionRequired: false, message: `Medium: ${data?.errors?.[0]?.message ?? res.status}` };
      return { ok: true, externalPostId: String(data?.data?.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
