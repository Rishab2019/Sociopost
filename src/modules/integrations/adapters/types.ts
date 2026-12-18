export interface MediaItem {
  url: string; // publicly fetchable (presigned) URL, valid ~1 hour
  kind: "image" | "video";
}

export interface PublishInput {
  accessToken: string;
  text: string;
  mediaUrls?: string[];
  media?: MediaItem[]; // same files as mediaUrls, with their kind
  externalAccountId?: string; // page id, chat id, instance domain, etc.
  meta?: Record<string, any>; // SocialAccount.meta (non-secret connection details)
}

export type PublishResult =
  | { ok: true; externalPostId: string }
  | { ok: false; actionRequired: true; message: string } // user-assisted fallback
  | { ok: false; actionRequired: false; message: string }; // hard failure (retryable)

export interface PlatformAdapter {
  key: string;
  publish(input: PublishInput): Promise<PublishResult>;
}
