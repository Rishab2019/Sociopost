import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// WordPress REST API. externalAccountId = site base URL. accessToken is either a
// Basic credential (base64 of "user:application_password" — WordPress core
// Application Passwords, no plugin, no approval) or a JWT. If it already looks
// like base64 user:pass we send Basic; otherwise Bearer (JWT-plugin setups).
export const WordPressAdapter: PlatformAdapter = {
  key: "wp",
  async publish({ accessToken, text, externalAccountId }: PublishInput): Promise<PublishResult> {
    if (!externalAccountId) return { ok: false, actionRequired: false, message: "Missing WordPress site URL" };
    const site = externalAccountId.replace(/\/$/, "");
    const title = (text.split("\n")[0] || "New post").slice(0, 120);
    // Decode to check for a "user:pass" shape → Basic; else treat as a bearer token.
    let authHeader = `Bearer ${accessToken}`;
    try { if (Buffer.from(accessToken, "base64").toString("utf8").includes(":")) authHeader = `Basic ${accessToken}`; } catch { /* keep Bearer */ }
    try {
      const res = await fetch(`${site}/wp-json/wp/v2/posts`, {
        method: "POST",
        headers: { Authorization: authHeader, "Content-Type": "application/json" },
        body: JSON.stringify({ title, content: text, status: "publish" }),
      });
      const data: any = await res.json();
      if (!res.ok) return { ok: false, actionRequired: false, message: `WordPress: ${data?.message ?? res.status}` };
      return { ok: true, externalPostId: String(data.id) };
    } catch (e: any) {
      return { ok: false, actionRequired: false, message: e?.message ?? "Network error" };
    }
  },
};
