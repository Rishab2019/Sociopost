import { ImageProvider, ImageResult, TextProvider, TextResult, estimateTokens } from "./types";

// Deterministic, no-network provider so the app runs without API keys.
export class MockTextProvider implements TextProvider {
  key = "mock";
  async generateText({ prompt }: { prompt: string }): Promise<TextResult> {
    const text =
      `Here's a draft based on: "${prompt.slice(0, 80)}"\n\n` +
      `We rebuilt this the hard way so you don't have to. One clear idea, said plainly, beats ten polished-but-empty posts.\n\n` +
      `What would you change first?\n\n#socialmedia #marketing`;
    return { text, inTokens: estimateTokens(prompt) + 40, outTokens: estimateTokens(text), providerReqId: "mock-" + Date.now() };
  }
}

export class MockImageProvider implements ImageProvider {
  key = "mock";
  async generateImage({ prompt }: { prompt: string }): Promise<ImageResult> {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'><rect width='512' height='512' fill='#1f45ff'/><text x='24' y='48' fill='white' font-size='18'>${prompt.slice(0, 40)}</text></svg>`;
    return { url: "data:image/svg+xml;utf8," + encodeURIComponent(svg), providerReqId: "mock-img-" + Date.now() };
  }
}
