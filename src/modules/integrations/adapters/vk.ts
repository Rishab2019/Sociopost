import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// VK wall.post. accessToken = user/group token, externalAccountId = owner_id (optional, "-123" for a group).
export const VkAdapter: PlatformAdapter = {
  key: "vk",
  async publish({ accessToken, text, externalAccountId }: PublishInput): Promise<PublishResult> {
    const params = new URLSearchParams({ message: text, access_token: accessToken, v: "5.199" });
    if (externalAccountId) params.set("owner_id", externalAccountId);
    try {
      const res = await fetch(`https://api.vk.com/method/wall.post?${params.toString()}`, { method: "POST" });
      const data: any = await res.json();
      if (data.error) return { ok: false, actionRequired: false, message: `VK: ${data.error.error_msg}` };
      return { ok: true, externalPostId: String(data.response?.post_id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
