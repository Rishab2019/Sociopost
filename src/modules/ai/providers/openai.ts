import { env } from "../../../config/env";
import { TextProvider, TextResult } from "./types";

// OpenAI text provider (Chat Completions). Current models (gpt-6-luna,
// gpt-5.4-mini) are reasoning models: max_tokens is deprecated in favour of
// max_completion_tokens, which also counts reasoning tokens, so effort is kept
// low and the cap leaves room for that reasoning on top of the caption.
// Requires OPENAI_API_KEY (or the workspace's own key); else the mock provider.
export class OpenAITextProvider implements TextProvider {
  key = "openai";
  constructor(private model: string, private apiKey?: string) {}

  async generateText({ prompt, system, maxTokens = 800 }: { prompt: string; system?: string; maxTokens?: number }): Promise<TextResult> {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey || env.ai.openaiKey}` },
      body: JSON.stringify({
        model: this.model,
        max_completion_tokens: maxTokens + 2000,
        reasoning_effort: "low",
        messages: [
          ...(system ? [{ role: "system", content: system }] : []),
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI error ${res.status}: ${await res.text()}`);
    const data: any = await res.json();
    return {
      text: data.choices?.[0]?.message?.content ?? "",
      inTokens: data.usage?.prompt_tokens ?? 0,
      outTokens: data.usage?.completion_tokens ?? 0,
      providerReqId: data.id,
    };
  }
}
