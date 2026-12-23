# Social platforms: how each one connects and posts

Every network SocioPost lists falls into one of three groups. The Accounts page reads
this from `GET /api/accounts/platforms` (`connect` and `ready` on each row), so a
network's Connect button switches on by itself once its keys are set on Render.

Redirect URL to register in every developer app:
`https://sociopostai.com/api/oauth/<key>/callback` (for example `/api/oauth/li/callback`).

## 1. Sign in with the network (needs our developer app keys)

A network whose keys aren't set (or still hold a placeholder such as
`paste-value-here`) shows as **Coming soon** and can't be connected.

**Meta's networks (Facebook, Instagram, Threads) are held back** until Meta verifies
the business and approves the app: they show "Coming soon · waiting on Meta approval"
and the server refuses new connections, even with keys set. Once Meta approves, set
`META_ENABLED=true` on Render and they switch on, with no code change.

| Network | Render settings | Where to get them | Before it works for customers |
|---|---|---|---|
| Facebook Pages (`fb`) | `OAUTH_META_CLIENT_ID`, `OAUTH_META_CLIENT_SECRET` (or `OAUTH_FB_*`) | developers.facebook.com → My Apps → Create app (Business) → App settings → Basic | App Review for `pages_manage_posts`, `pages_read_engagement`, `pages_show_list`; Business verification |
| Instagram (`ig`) | same Meta keys (or `OAUTH_IG_*`) | same Meta app, add the Instagram product | App Review for `instagram_content_publish`, `business_management`. Business or Creator account linked to a Facebook Page |
| Threads (`th`) | `OAUTH_TH_CLIENT_ID`, `OAUTH_TH_CLIENT_SECRET` | Meta app with the Threads API use case → Threads app id and secret | App Review for `threads_content_publish` |
| LinkedIn (`li`) | `OAUTH_LI_CLIENT_ID`, `OAUTH_LI_CLIENT_SECRET` | linkedin.com/developers → Create app → Auth tab; add products "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn" | Personal profiles work at once. Company pages need the Community Management API (separate approval). Tokens last 60 days, then the user reconnects |
| TikTok (`tk`) | `OAUTH_TK_CLIENT_ID` (client key), `OAUTH_TK_CLIENT_SECRET` | developers.tiktok.com → Manage apps → add Login Kit and Content Posting API (Direct Post) | Until TikTok audits the app, posts are private (only visible to the poster) |
| YouTube (`yt`) | none if Sign in with Google is set up: it reuses `GOOGLE_SIGNIN_*` (or set `OAUTH_YT_*` / `OAUTH_GOOGLE_*`) | in the same Google project, enable YouTube Data API v3 and add `/api/oauth/yt/callback` as a redirect URI on the client | Uploads from unverified projects are private until Google's audit |
| Pinterest (`pi`) | `OAUTH_PI_CLIENT_ID`, `OAUTH_PI_CLIENT_SECRET` | developers.pinterest.com → My apps → Connect app | Trial access posts to sandbox only; request Standard access |
| Reddit (`rd`) | `OAUTH_RD_CLIENT_ID`, `OAUTH_RD_CLIENT_SECRET` | reddit.com/prefs/apps → create app (type "web app") | Commercial use needs Reddit's API approval |
| Tumblr (`tu`) | `OAUTH_TU_CLIENT_ID`, `OAUTH_TU_CLIENT_SECRET` | tumblr.com/oauth/apps → Register application (OAuth consumer key and secret) | None |
| VK (`vk`) | `OAUTH_VK_CLIENT_ID` (no secret needed) | id.vk.ru → create a Web app, add the redirect URL | VK may require app moderation for wall posting |
| Snapchat (`sn`) | `OAUTH_SN_CLIENT_ID`, `OAUTH_SN_CLIENT_SECRET` | developers.snap.com → Snap Kit / Business: create an OAuth app with redirect `/api/oauth/sn/callback`, scope `snapchat-profile-api` | Snap must allow-list the app for the Public Profile API: send Snap the client id (never the secret) and the use case (businesshelp.snapchat.com, API application). Posts a photo as a Story, a 5 to 300 second video as a Spotlight |
| Blogger (`bg`) | `OAUTH_BG_CLIENT_ID`, `OAUTH_BG_CLIENT_SECRET` (or `OAUTH_GOOGLE_*`) | Google Cloud → enable Blogger API v3 on a project, OAuth client (Web), redirect `/api/oauth/bg/callback`, add the `blogger` scope to the consent screen | The `blogger` scope is sensitive: Google verification for more than 100 users. Text posts only |

## 2. Connect with the customer's own key (works now, no keys from us)

Bluesky (app password), Mastodon (access token), Telegram (bot token), Discord
(webhook), WordPress (application password), LINE (channel access token, text only),
Medium (existing integration token only: Medium stopped issuing new ones),
Misskey (`mk`, server + access token), Slack (`sl`, incoming webhook), Matrix (`mx`,
server + access token + room), Mattermost (`mm`, incoming webhook), Microsoft Teams
(`mt`, Workflows webhook URL), Ghost (`gh`, site + Admin API key), DEV (`dv`, API key),
Hashnode (`hn`, personal access token), Write.as / WriteFreely (`wf`, username and
password used once, not stored), and
X / Twitter (`tw`), Pixelfed (`px`, server + access token), Lemmy (`lm`, server +
username and password used once to sign in, not stored, + community) and Nostr
(`ns`, the customer's own nsec key, text notes sent to public relays).
Pixelfed, Lemmy and Nostr are open to every plan.
Each credential is checked with the network before it is saved.

X: SocioPost doesn't provide an X app. Each customer creates their own at
developer.x.com, sets User authentication settings to Read and write, and pastes the
four values from Keys and tokens (API Key, API Key Secret, Access Token, Access Token
Secret). Requests are signed with OAuth 1.0a, and X bills the customer's own
developer account for their posts. No `OAUTH_TW_*` settings are needed.

## 3. No posting API

None listed. (Snapchat posts through Snap's Public Profile API once Snap allow-lists
the app; see the table above.)

## Optional settings

- `LINKEDIN_API_VERSION` (default `202605`): LinkedIn's monthly API version.
- `META_GRAPH_VERSION` (default `v26.0`): Meta Graph API version for Facebook and Instagram.
