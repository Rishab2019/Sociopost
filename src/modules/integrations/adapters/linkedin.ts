import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";
import { LINKEDIN_API_VERSION } from "../../../lib/networkHosts";

// LinkedIn Posts API. accessToken = member token (w_member_social),
// externalAccountId = author URN ("urn:li:person:xxxx"; organizations need the
// Community Management API, which LinkedIn grants on application).
// Images and video are uploaded to LinkedIn first, then attached to the post.
const REST = "https://api.linkedin.com/rest";

function headers(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    // LinkedIn retires API versions after a year; override without a code change if needed.
    "LinkedIn-Version": LINKEDIN_API_VERSION,
    "X-Restli-Protocol-Version": "2.0.0",
  };
}

async function uploadImage(token: string, owner: string, url: string): Promise<string> {
  const init = await fetch(`${REST}/images?action=initializeUpload`, {
    method: "POST",
    headers: headers(token),
    body: JSON.stringify({ initializeUploadRequest: { owner } }),
  });
  const d = await json(init);
  if (!init.ok) throw new Error(`image init ${init.status}: ${d?.message ?? ""}`);
  const file = await download(url, "image");
  const put = await fetch(d.value.uploadUrl, { method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": file.type }, body: file.buf });
  if (!put.ok) throw new Error(`image upload ${put.status}`);
  return d.value.image as string;
}

async function uploadVideo(token: string, owner: string, url: string): Promise<string> {
  const file = await download(url, "video");
  const init = await fetch(`${REST}/videos?action=initializeUpload`, {
    method: "POST",
    headers: headers(token),
    body: JSON.stringify({ initializeUploadRequest: { owner, fileSizeBytes: file.buf.length, uploadCaptions: false, uploadThumbnail: false } }),
  });
  const d = await json(init);
  if (!init.ok) throw new Error(`video init ${init.status}: ${d?.message ?? ""}`);
  const etags: string[] = [];
  for (const part of d.value.uploadInstructions as { uploadUrl: string; firstByte: number; lastByte: number }[]) {
    const put = await fetch(part.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": "application/octet-stream" },
      body: file.buf.subarray(part.firstByte, part.lastByte + 1),
    });
    if (!put.ok) throw new Error(`video upload ${put.status}`);
    etags.push(put.headers.get("etag") || "");
  }
  const fin = await fetch(`${REST}/videos?action=finalizeUpload`, {
    method: "POST",
    headers: headers(token),
    body: JSON.stringify({ finalizeUploadRequest: { video: d.value.video, uploadToken: d.value.uploadToken || "", uploadedPartIds: etags } }),
  });
  if (!fin.ok) throw new Error(`video finalize ${fin.status}`);
  return d.value.video as string;
}

export const LinkedInAdapter: PlatformAdapter = {
  key: "li",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken: token, text, externalAccountId: author } = input;
    if (!author) return fail("Missing LinkedIn author URN");
    const media = mediaOf(input);
    try {
      let content: any;
      const video = media.find((m) => m.kind === "video");
      if (video) {
        content = { media: { id: await uploadVideo(token, author, video.url) } };
      } else {
        const images = media.filter((m) => m.kind === "image").slice(0, 20);
        const ids: string[] = [];
        for (const m of images) ids.push(await uploadImage(token, author, m.url));
        if (ids.length === 1) content = { media: { id: ids[0] } };
        else if (ids.length > 1) content = { multiImage: { images: ids.map((id) => ({ id })) } };
      }
      const res = await fetch(`${REST}/posts`, {
        method: "POST",
        headers: headers(token),
        body: JSON.stringify({
          author,
          commentary: text,
          visibility: "PUBLIC",
          distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
          ...(content ? { content } : {}),
          lifecycleState: "PUBLISHED",
          isReshareDisabledByAuthor: false,
        }),
      });
      if (!res.ok) return fail(`LinkedIn ${res.status}: ${(await res.text()).slice(0, 300)}`);
      // The created post id is returned in the x-restli-id header.
      return { ok: true, externalPostId: res.headers.get("x-restli-id") ?? `li-${Date.now()}` };
    } catch (e: any) {
      return fail(`LinkedIn: ${e?.message ?? "Network error"}`);
    }
  },
};
