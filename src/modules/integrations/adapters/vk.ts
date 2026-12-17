import { download, fail, json, mediaOf } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// VK wall.post. accessToken = VK ID user token (wall, photos, video),
// externalAccountId = owner_id (the user's id; "-123" for a community with a community token).
// Photos go through the wall upload server; a video through video.save.
const API = "https://api.vk.com/method";
const V = "5.199";

async function vk(method: string, token: string, params: Record<string, string>): Promise<any> {
  const res = await fetch(`${API}/${method}`, { method: "POST", body: new URLSearchParams({ ...params, access_token: token, v: V }) });
  const d = await json(res);
  if (d.error) throw new Error(`${method}: ${d.error.error_msg}`);
  return d.response;
}

async function uploadPhoto(token: string, owner: string | undefined, url: string): Promise<string> {
  const group = owner?.startsWith("-") ? owner.slice(1) : undefined;
  const server = await vk("photos.getWallUploadServer", token, group ? { group_id: group } : {});
  const file = await download(url, "image");
  const fd = new FormData();
  fd.append("photo", new Blob([file.buf], { type: file.type }), file.filename);
  const up = await json(await fetch(server.upload_url, { method: "POST", body: fd }));
  if (!up.photo || up.photo === "[]") throw new Error("photo upload rejected");
  const saved = await vk("photos.saveWallPhoto", token, {
    server: String(up.server),
    photo: up.photo,
    hash: up.hash,
    ...(group ? { group_id: group } : {}),
  });
  return `photo${saved[0].owner_id}_${saved[0].id}`;
}

async function uploadVideo(token: string, owner: string | undefined, url: string, name: string): Promise<string> {
  const group = owner?.startsWith("-") ? owner.slice(1) : undefined;
  const save = await vk("video.save", token, { name: name.slice(0, 100) || "Video", wallpost: "0", ...(group ? { group_id: group } : {}) });
  const file = await download(url, "video");
  const fd = new FormData();
  fd.append("video_file", new Blob([file.buf], { type: file.type }), file.filename);
  const up = await json(await fetch(save.upload_url, { method: "POST", body: fd }));
  const vid = up.video_id ?? save.video_id;
  const vOwner = up.owner_id ?? save.owner_id;
  if (!vid) throw new Error("video upload rejected");
  return `video${vOwner}_${vid}`;
}

export const VkAdapter: PlatformAdapter = {
  key: "vk",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId: owner } = input;
    try {
      const attachments: string[] = [];
      for (const m of mediaOf(input).slice(0, 10)) {
        attachments.push(m.kind === "video" ? await uploadVideo(accessToken, owner, m.url, text.split("\n")[0] || "") : await uploadPhoto(accessToken, owner, m.url));
      }
      const params: Record<string, string> = { message: text };
      if (owner) params.owner_id = owner;
      if (owner?.startsWith("-")) params.from_group = "1";
      if (attachments.length) params.attachments = attachments.join(",");
      const r = await vk("wall.post", accessToken, params);
      return { ok: true, externalPostId: String(r?.post_id) };
    } catch (e: any) {
      return fail(`VK: ${e?.message ?? "Network error"}`);
    }
  },
};
