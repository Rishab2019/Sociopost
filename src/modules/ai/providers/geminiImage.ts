import { env } from "../../../config/env";
import { ImageProvider, ImageResult } from "./types";

// Google image provider via the Imagen model (Generative Language API, :predict).
// Returns base64 PNG. The key is sent in the x-goog-api-key header, never the URL.
export class GeminiImageProvider implements ImageProvider {
  key = "google";
  constructor(private model: string, private apiKey?: string) {}

  async generateImage({ prompt }: { prompt: string; size?: string }): Promise<ImageResult> {
    const model = (this.model || "imagen-3.0-generate-002").replace(/-(eco|adv|economy|advanced)$/, "");
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey || env.ai.googleKey },
      body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1 } }),
    });
    if (!res.ok) throw new Error(`Gemini image error ${res.status}: ${await res.text()}`);
    const data: any = await res.json();
    const b64 = data.predictions?.[0]?.bytesBase64Encoded;
    if (!b64) throw new Error("Gemini image: no image returned");
    return { url: `data:image/png;base64,${b64}` };
  }
}
