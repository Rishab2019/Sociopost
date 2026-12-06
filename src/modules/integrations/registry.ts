import { AssistedAdapter } from "./adapters/assisted";
import { BlueskyAdapter } from "./adapters/bluesky";
import { DiscordAdapter } from "./adapters/discord";
import { FacebookAdapter } from "./adapters/facebook";
import { InstagramAdapter } from "./adapters/instagram";
import { LinkedInAdapter } from "./adapters/linkedin";
import { MastodonAdapter } from "./adapters/mastodon";
import { PinterestAdapter } from "./adapters/pinterest";
import { TelegramAdapter } from "./adapters/telegram";
import { ThreadsAdapter } from "./adapters/threads";
import { TwitterAdapter } from "./adapters/twitter";
import { PlatformAdapter } from "./adapters/types";

// Map of platform key -> adapter. Networks without a shipped adapter fall back to
// the user-assisted flow, so we never silently drop or fake a publish.
const adapters: Record<string, PlatformAdapter> = {
  ms: MastodonAdapter,
  tg: TelegramAdapter,
  bs: BlueskyAdapter,
  dc: DiscordAdapter,
  fb: FacebookAdapter,
  ig: InstagramAdapter,
  li: LinkedInAdapter,
  tw: TwitterAdapter,
  pi: PinterestAdapter,
  th: ThreadsAdapter,
  // Remaining (tk, yt) need video-upload flows; they use the assisted fallback for now.
};

export function adapterFor(platformKey: string): PlatformAdapter {
  return adapters[platformKey] ?? AssistedAdapter;
}

export function hasNativeAdapter(platformKey: string): boolean {
  return Boolean(adapters[platformKey]);
}
