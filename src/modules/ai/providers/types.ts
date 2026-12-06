export interface TextResult {
  text: string;
  inTokens: number;
  outTokens: number;
  providerReqId?: string;
}

export interface ImageResult {
  url: string; // provider URL (often temporary) — download to storage before use
  providerReqId?: string;
}

export interface TextProvider {
  key: string;
  generateText(opts: { prompt: string; system?: string; maxTokens?: number }): Promise<TextResult>;
}

export interface ImageProvider {
  key: string;
  generateImage(opts: { prompt: string; size?: string }): Promise<ImageResult>;
}

// Rough token estimate when a provider doesn't report usage (~4 chars/token).
export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}
