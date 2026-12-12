import { env } from "../../../config/env";
import { TextProvider, TextResult, estimateTokens } from "./types";

// Google Gemini text provider (Generative Language API, generateContent).
// The key is sent in the x-goog-api-key header (never in the URL). Primarily
// used for bring-your-own-key workspaces; GOOGLE_API_KEY may also back it.
export class GeminiTextProvider implements TextProvider {
  key = "google";
  constructor(private model: string, private apiKey?: string) {}

  async generateText({ prompt, system, maxTokens = 800 }: { prompt: string; system?: string; maxTokens?: number }): Promise<TextResult> {
    const model = this.model || "gemini-3.5-flash-lite";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey || env.ai.googleKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        // Current Gemini models think before answering and that counts against
        // maxOutputTokens, so leave room for it on top of the caption.
        generationConfig: { maxOutputTokens: maxTokens + 2000 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini error ${res.status}: ${await res.text()}`);
    const data: any = await res.json();
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const text = parts.filter((p: any) => !p.thought).map((p: any) => p.text || "").join("");
    const usage = data.usageMetadata || {};
    return {
      text,
      inTokens: usage.promptTokenCount ?? estimateTokens(prompt),
      outTokens: usage.candidatesTokenCount ?? estimateTokens(text),
      providerReqId: data.responseId,
    };
  }
}
