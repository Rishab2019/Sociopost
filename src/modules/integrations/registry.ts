import { AssistedAdapter } from "./adapters/assisted";
import { BlueskyAdapter } from "./adapters/bluesky";
import { DiscordAdapter } from "./adapters/discord";
import { MastodonAdapter } from "./adapters/mastodon";
import { TelegramAdapter } from "./adapters/telegram";
import { PlatformAdapter } from "./adapters/types";

// Map of platform key -> adapter. Networks without a shipped adapter fall back to
// the user-assisted flow, so we never silently drop or fake a publish.
const adapters: Record<string, PlatformAdapter> = {
  ms: MastodonAdapter,
  tg: TelegramAdapter,
  bs: BlueskyAdapter,
  dc: DiscordAdapter,
  // ig, fb, li, tw, tk, yt, pi, th, ... slot in here as each official API is implemented.
};

export function adapterFor(platformKey: string): PlatformAdapter {
  return adapters[platformKey] ?? AssistedAdapter;
}

export function hasNativeAdapter(platformKey: string): boolean {
  return Boolean(adapters[platformKey]);
}
