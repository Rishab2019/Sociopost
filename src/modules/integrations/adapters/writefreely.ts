import { publicFetch } from "../../../lib/safeFetch";
import { fail, json } from "./media";
import { titleAndBody } from "./text";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Write.as and other WriteFreely blogs. accessToken = access token from signing in
// once (the password isn't stored), externalAccountId = server (write.as),
// meta.collection = the blog's alias. First line is the title; text is Markdown.
export const WriteFreelyAdapter: PlatformAdapter = {
  key: "wf",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId, meta } = input;
    const server = (externalAccountId || "write.as").replace(/^https?:\/\//, "").replace(/\/$/, "");
    const api = server === "write.as" ? "https://write.as/api" : `https://${server}/api`;
    const blog = String(meta?.collection || "");
    if (!blog) return fail("Missing WriteFreely blog");
    const { title, body } = titleAndBody(text, 200);
    try {
      const res = await publicFetch(`${api}/collections/${encodeURIComponent(blog)}/posts`, {
        method: "POST",
        headers: { Authorization: `Token ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });
      const data = await json(res);
      const id = data?.data?.id;
      if (!res.ok || !id) return fail(`WriteFreely ${res.status}: ${data?.error_msg ?? ""}`);
      return { ok: true, externalPostId: String(id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
