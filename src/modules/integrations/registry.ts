import { AssistedAdapter } from "./adapters/assisted";
import { BlueskyAdapter } from "./adapters/bluesky";
import { DiscordAdapter } from "./adapters/discord";
import { FacebookAdapter } from "./adapters/facebook";
import { InstagramAdapter } from "./adapters/instagram";
import { LineAdapter } from "./adapters/line";
import { LinkedInAdapter } from "./adapters/linkedin";
import { MastodonAdapter } from "./adapters/mastodon";
import { PixelfedAdapter } from "./adapters/pixelfed";
import { LemmyAdapter } from "./adapters/lemmy";
import { NostrAdapter } from "./adapters/nostr";
import { MediumAdapter } from "./adapters/medium";
import { PinterestAdapter } from "./adapters/pinterest";
import { RedditAdapter } from "./adapters/reddit";
import { TelegramAdapter } from "./adapters/telegram";
import { ThreadsAdapter } from "./adapters/threads";
import { TikTokAdapter } from "./adapters/tiktok";
import { TumblrAdapter } from "./adapters/tumblr";
import { TwitterAdapter } from "./adapters/twitter";
import { VkAdapter } from "./adapters/vk";
import { WordPressAdapter } from "./adapters/wordpress";
import { YouTubeAdapter } from "./adapters/youtube";
import { MisskeyAdapter } from "./adapters/misskey";
import { SlackAdapter } from "./adapters/slack";
import { MatrixAdapter } from "./adapters/matrix";
import { MattermostAdapter } from "./adapters/mattermost";
import { TeamsAdapter } from "./adapters/teams";
import { GhostAdapter } from "./adapters/ghost";
import { DevtoAdapter } from "./adapters/devto";
import { HashnodeAdapter } from "./adapters/hashnode";
import { WriteFreelyAdapter } from "./adapters/writefreely";
import { BloggerAdapter } from "./adapters/blogger";
import { SnapchatAdapter } from "./adapters/snapchat";
import { PlatformAdapter } from "./adapters/types";

// Map of platform key -> adapter. Every listed network has a native adapter. Snapchat
// posts through Snap's Public Profile API, which Snap opens to a developer app only
// after allow-listing it, so it stays "Coming soon" until its keys are set.
const adapters: Record<string, PlatformAdapter> = {
  ig: InstagramAdapter,
  fb: FacebookAdapter,
  li: LinkedInAdapter,
  tw: TwitterAdapter,
  tk: TikTokAdapter,
  yt: YouTubeAdapter,
  pi: PinterestAdapter,
  th: ThreadsAdapter,
  rd: RedditAdapter,
  tg: TelegramAdapter,
  bs: BlueskyAdapter,
  ms: MastodonAdapter,
  px: PixelfedAdapter,
  lm: LemmyAdapter,
  ns: NostrAdapter,
  tu: TumblrAdapter,
  dc: DiscordAdapter,
  vk: VkAdapter,
  ln: LineAdapter,
  md: MediumAdapter,
  wp: WordPressAdapter,
  mk: MisskeyAdapter,
  sl: SlackAdapter,
  mx: MatrixAdapter,
  mm: MattermostAdapter,
  mt: TeamsAdapter,
  gh: GhostAdapter,
  dv: DevtoAdapter,
  hn: HashnodeAdapter,
  wf: WriteFreelyAdapter,
  bg: BloggerAdapter,
  sn: SnapchatAdapter,
};

export function adapterFor(platformKey: string): PlatformAdapter {
  return adapters[platformKey] ?? AssistedAdapter;
}

export function hasNativeAdapter(platformKey: string): boolean {
  return Boolean(adapters[platformKey]);
}
