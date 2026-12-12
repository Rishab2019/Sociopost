import { env } from "../../../config/env";
import { TextProvider, TextResult } from "./types";

// Anthropic Claude provider (Messages API). Economy tier uses Claude Haiku —
// fast and inexpensive, a strong fit for social captions. Requires
// ANTHROPIC_API_KEY; otherwise the router falls back to the mock provider.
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
