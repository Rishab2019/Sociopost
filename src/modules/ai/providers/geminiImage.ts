import { env } from "../../../config/env";
import { ImageProvider, ImageResult } from "./types";

// Google image provider using Gemini's own image model (Nano Banana 2.1) through
// generateContent with image output. Imagen 3 was shut down in Nov 2025 and
// Imagen 4 in Aug 2026; Google names gemini-nano-banana-2.1 as the replacement.
// Returns base64. The key is sent in the x-goog-api-key header, never the URL.
export class GeminiImageProvider implements ImageProvider {
  key = "google";
  constructor(private model: string, private apiKey?: string) {}

  async generateImage({ prompt }: { prompt: string; size?: string }): Promise<ImageResult> {
    const model = (this.model || "gemini-3.1-flash-image").replace(/-(eco|adv|economy|advanced)$/, "");
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey || env.ai.googleKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: "1:1" } },
      }),
    });
    if (!res.ok) throw new Error(`Gemini image error ${res.status}: ${await res.text()}`);
    const data: any = await res.json();
    const parts: any[] = data.candidates?.[0]?.content?.parts ?? [];
    const img = parts.map((p) => p.inlineData || p.inline_data).find((d) => d && d.data);
    if (!img) throw new Error("Gemini image: no image returned");
    const mime = img.mimeType || img.mime_type || "image/png";
    return { url: `data:${mime};base64,${img.data}`, providerReqId: data.responseId };
  }
}
