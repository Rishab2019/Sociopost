import { env } from "../../../config/env";
import { ImageProvider, ImageResult } from "./types";

// OpenAI image provider (gpt-image-2.5; gpt-image-1 was shut down on Oct 23,
// 2026). The "quality" is set per tier so the
// per-plan mapping (economy vs advanced) controls cost: economy plans get the
// low-cost render, higher plans get the high-quality one. Requires
// OPENAI_API_KEY; otherwise the router falls back to the mock image provider.
export class OpenAIImageProvider implements ImageProvider {
  key = "openai";
  constructor(private model: string, private quality: "low" | "medium" | "high" = "low", private apiKey?: string) {}

  async generateImage({ prompt, size = "1024x1024" }: { prompt: string; size?: string }): Promise<ImageResult> {
    // DB rows may carry a tier suffix (e.g. gpt-image-2.5-sunburst-adv); the API wants the base model name.
    const apiModel = this.model.replace(/-(eco|adv|economy|advanced)$/, "");
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey || env.ai.openaiKey}` },
      body: JSON.stringify({ model: apiModel, prompt, size, quality: this.quality, n: 1 }),
    });
    if (!res.ok) throw new Error(`OpenAI image error ${res.status}: ${await res.text()}`);
    const data: any = await res.json();
    const item = data.data?.[0] ?? {};
    // GPT image models return base64; older models could return a URL. Support both.
    const url = item.b64_json ? `data:image/png;base64,${item.b64_json}` : item.url;
    if (!url) throw new Error("OpenAI image: no image returned");
    return { url, providerReqId: data.created ? String(data.created) : undefined };
  }
}
