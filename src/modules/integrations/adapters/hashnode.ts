import { fail, json } from "./media";
import { titleAndBody } from "./text";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Hashnode blogs. accessToken = personal access token (Account settings >
// Developer), externalAccountId = the publication (blog) id. First line is the title.
export const HASHNODE_GQL = "https://gql.hashnode.com";

export const HashnodeAdapter: PlatformAdapter = {
  key: "hn",
  async publish(input: PublishInput): Promise<PublishResult> {
    const { accessToken, text, externalAccountId } = input;
    if (!externalAccountId) return fail("Missing Hashnode blog");
    const { title, body } = titleAndBody(text, 250);
    const query = "mutation P($input: PublishPostInput!) { publishPost(input: $input) { post { id url } } }";
    try {
      const res = await fetch(HASHNODE_GQL, {
        method: "POST",
        headers: { Authorization: accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { input: { title, contentMarkdown: body, publicationId: externalAccountId, tags: [] } } }),
      });
      const data = await json(res);
      const post = data?.data?.publishPost?.post;
      if (!res.ok || !post?.id) return fail(`Hashnode ${res.status}: ${data?.errors?.[0]?.message ?? ""}`);
      return { ok: true, externalPostId: String(post.id) };
    } catch (e: any) {
      return fail(e?.message ?? "Network error");
    }
  },
};
