import { env } from "../../../config/env";
import { TextProvider, TextResult } from "./types";

// Reference adapter. Uses the Chat Completions API shape.
// Requires OPENAI_API_KEY; otherwise the router falls back to the mock provider.
export class OpenAITextProvider implements TextProvider {
  key = "openai";
  constructor(private model: string, private apiKey?: string) {}

  async generateText({ prompt, system, maxTokens = 800 }: { prompt: string; system?: string; maxTokens?: number }): Promise<TextResult> {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey || env.ai.openaiKey}` },
      body: JSON.stringify({
        model: this.model,
        max_tokens: maxTokens,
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
