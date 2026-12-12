import { env } from "../../../config/env";
import { TextProvider, TextResult } from "./types";

// Anthropic Claude provider (Messages API). Economy tier uses Claude Haiku 5.5,
// premium uses Claude Sonnet 5.5. Requires ANTHROPIC_API_KEY (or the workspace's
// own key); otherwise the router falls back to the mock provider.

// Claude 5.5 models think by default. A social caption doesn't need it, and the
// thinking would eat into the small max_tokens budget, so it is turned off:
// Haiku 5.5 takes {type:"disabled"}; Sonnet 5.5 rejects that and takes
// {type:"between_tools"} instead (both valid at the default effort).
export function claudeThinking(model: string): Record<string, unknown> {
  if (/^claude-haiku-5/.test(model)) return { thinking: { type: "disabled" } };
  if (/^claude-sonnet-5-5/.test(model)) return { thinking: { type: "between_tools" } };
  return {};
}
export class AnthropicTextProvider implements TextProvider {
  key = "anthropic";
  // apiKey overrides the platform key (used for bring-your-own-key workspaces).
  constructor(private model: string, private apiKey?: string) {}

  async generateText({ prompt, system, maxTokens = 800 }: { prompt: string; system?: string; maxTokens?: number }): Promise<TextResult> {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey || env.ai.anthropicKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: maxTokens,
        ...claudeThinking(this.model),
        ...(system ? { system } : {}),
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic error ${res.status}: ${await res.text()}`);
    const data: any = await res.json();
    const text = Array.isArray(data.content)
      ? data.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("")
      : "";
    return {
      text,
      inTokens: data.usage?.input_tokens ?? 0,
      outTokens: data.usage?.output_tokens ?? 0,
      providerReqId: data.id,
    };
  }
}
