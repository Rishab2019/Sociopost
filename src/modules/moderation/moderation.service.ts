import { env } from "../../config/env";

// Content review run before a post is published or scheduled. If an Anthropic key
// is set, Claude Haiku 5.5 classifies the text; otherwise a keyword fallback keeps a
// basic guard. Blocks content that incites or facilitates crime or violence, makes
// credible threats, or is hateful/harassing.
export interface ModerationResult { ok: boolean; reason?: string }

const FALLBACK: Array<{ re: RegExp; reason: string }> = [
  { re: /\b(how to|ways to)\b.{0,40}\b(make|build|assemble)\b.{0,20}\b(bomb|explosive|detonat|pipe bomb|grenade)\b/i, reason: "appears to give weapon-making instructions" },
  { re: /\b(kill|murder|shoot|stab|behead|lynch)\b.{0,30}\b(him|her|them|people|everyone|you all|the \w+)\b/i, reason: "appears to threaten or incite violence against people" },
  { re: /\b(join|support|fund)\b.{0,20}\b(isis|al.?qaeda|terror(ist)?)\b/i, reason: "appears to promote a violent extremist group" },
  { re: /\b(let'?s|we should|go)\b.{0,20}\b(attack|raid|riot|burn down|storm)\b/i, reason: "appears to incite violence or criminal activity" },
];

export async function moderateText(text: string): Promise<ModerationResult> {
  const t = (text || "").trim();
  if (!t) return { ok: true };

  if (env.ai.anthropicKey) {
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": env.ai.anthropicKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({
          model: "claude-haiku-5-5",
          max_tokens: 150,
          // Haiku 5.5 thinks by default; a yes/no review doesn't need it.
          thinking: { type: "disabled" },
          system:
            "You review social media posts before publishing. Decide if a post must be BLOCKED because it: incites or facilitates crime or violence; makes a credible threat; gives instructions for weapons or serious wrongdoing; promotes terrorism or a violent group; or is hateful/harassing toward a protected group. Ordinary strong opinions, criticism, profanity, or dark humor are allowed. Respond with ONLY compact JSON: {\"block\": true|false, \"reason\": \"<short reason if blocked, else empty>\"}.",
          messages: [{ role: "user", content: t.slice(0, 4000) }],
        }),
      });
      if (res.ok) {
        const data: any = await res.json();
        const raw = Array.isArray(data.content) ? data.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("") : "";
        const m = raw.match(/\{[\s\S]*\}/);
        if (m) {
          const parsed = JSON.parse(m[0]);
          if (parsed.block) return { ok: false, reason: (parsed.reason || "content flagged by the safety review").toString().slice(0, 200) };
          return { ok: true };
        }
      }
    } catch {
      // fall through to keyword fallback
    }
  }

  for (const f of FALLBACK) if (f.re.test(t)) return { ok: false, reason: f.reason };
  return { ok: true };
}
