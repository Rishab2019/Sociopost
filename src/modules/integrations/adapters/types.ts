export interface PublishInput {
  accessToken: string;
  text: string;
  mediaUrls?: string[];
  externalAccountId?: string; // page id, chat id, instance domain, etc.
}

export type PublishResult =
  | { ok: true; externalPostId: string }
  | { ok: false; actionRequired: true; message: string } // user-assisted fallback
  | { ok: false; actionRequired: false; message: string }; // hard failure (retryable)

export interface PlatformAdapter {
  key: string;
  publish(input: PublishInput): Promise<PublishResult>;
}
