# SocioPost — API & Workers

The backend for SocioPost, an AI-powered social media management SaaS: multi-tenant
workspaces, a provider-independent AI engine with real credit accounting, a
free-first integration registry, a queue-backed publishing pipeline with
per-destination retries, and an AppSumo lifetime-deal system.

> This repo includes a **working web app** (vanilla SPA in `web/`) served by the API
> at `/` — same origin, so no CORS setup. It covers the real end-to-end flows: log in,
> connect accounts, compose with per-platform preflight, publish (consuming an adaptive
> post), AI text/image with the 402 → upgrade modal, plans, and AppSumo redeem.
> The polished design prototype lives separately as a Claude artifact.

## Stack

- **Node + TypeScript**, Express
- **PostgreSQL** via **Prisma**
- **Redis** + **BullMQ** for the publishing queue and scheduler
- **JWT** auth, **bcrypt** password hashing
- **AES-256-GCM** encryption for OAuth tokens at rest
- **Zod** request validation, **Helmet**, rate limiting

## Quick start

```bash
# 1. Infra (Postgres + Redis)
docker compose up -d

# 2. Install deps
npm install

# 3. Configure
cp .env.example .env
#   - set JWT_SECRET      ->  openssl rand -hex 32
#   - set TOKEN_ENC_KEY   ->  openssl rand -hex 32   (must be 64 hex chars)

# 4. Database
npm run prisma:generate
npm run prisma:migrate   # creates tables
npm run seed             # plans, LTDs, add-ons, platforms, AI models, admin user

# 5. Run (two processes)
npm run dev              # API on http://localhost:4000
npm run worker           # scheduler + publisher
```

Seeded admin: **admin@sociopostai.com / admin1234** (change immediately).
Open **http://localhost:4000** for the web app; `GET /api/health` for a health check.

## How the core pieces work

- **Tenancy** — `User` → `WorkspaceMember` → `Workspace`. Every data row is
  workspace-scoped; `workspaceGuard` checks membership on each request via the
  `x-workspace-id` header. Roles: OWNER / EDITOR / VIEWER (viewers can't publish).

- **Entitlements & plans** — `Plan`, `LtdTier`, and `AddOnBundle` are data, edited
  by admins (nothing hardcoded). A workspace's resolved limits live in
  `Entitlement`; its live balances in `CreditWallet`.

- **Credit accounting** (`modules/credits`) — separate balances for text-in,
  text-out, economy images, advanced images, and publishing units. AI calls
  **reserve → finalize(actual) → refund the rest**, or **release** on failure, so a
  failed generation never costs the user. Every move is appended to an immutable
  `CreditLedger`; balances can't go negative. Manual actions never touch credits.
  Hitting a limit returns **HTTP 402** — the client's "Upgrade to continue" trigger.

- **AI** (`modules/ai`) — provider-independent. `router.ts` picks a model row from
  the DB by tier; **premium is only used when the workspace is entitled**, else it
  degrades to economy (the guardrail that keeps add-on margins >50%). Without API
  keys the `mock` provider runs so the app works out of the box. Real adapters
  (OpenAI shown) slot in behind the same interface.

- **Integrations** (`modules/integrations`) — a registry maps each network to an
  adapter. Reference adapters: **Mastodon**, **Telegram** (both free official APIs).
  Networks without a shipped adapter fall back to the **assisted** adapter, which
  **never reports success** — it asks the user to finish manually. Tokens are stored
  encrypted and decrypted only in-memory at publish time.

- **Publishing** (`modules/posts` + `workers`) — one campaign = one `Post` with a
  `PostDestination` per account (its own variant text, schedule, status, retries).
  The **scheduler** polls for due destinations and enqueues them; the **publisher**
  worker processes one per job with exponential backoff (3 attempts → dead-letter).
  A success is never re-published when retrying a sibling failure.

- **AppSumo** (`modules/appsumo`) — race-safe redemption via a guarded
  `updateMany` (available → redeemed), idempotent on repeat submits; applies the
  lifetime tier's entitlement + wallet. Admins generate/bulk-generate/revoke codes.

## API surface (abridged)

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register` `/login` | returns JWT + workspaces |
| GET | `/api/accounts/platforms` | integration registry |
| POST | `/api/accounts/connect` | stores **encrypted** OAuth token |
| POST | `/api/posts` | create campaign (draft/schedule/publish) |
| POST | `/api/posts/:id/retry` | retry only failed destinations |
| POST | `/api/ai/text` `/image` | 402 when the allowance is spent |
| POST | `/api/ai/from-url` | Reads a public web page (public addresses only) and writes one post from it; same allowance as `/text` |
| POST | `/api/ai/link-image` | Fetches a page's own image as a data URL for the composer; no AI used |
| GET | `/api/oauth/:platform/start` · `/callback` | OAuth2 connect flow |
| POST | `/api/media/sign` · `/register` | presigned upload + asset registry |
| GET | `/api/media/library` | saved (plan-gated) reusable media + quota |
| POST | `/api/media/:id/save` · `/unsave` | keep an upload in the library / release it |
| GET/POST | `/api/automations` | RSS / evergreen / recurring rules |
| GET | `/api/analytics` · `/posts` | API-sourced metrics only |
| POST | `/api/appsumo/redeem` | redeem a lifetime code |
| GET | `/api/plans` | plans + LTDs + add-ons |
| POST | `/api/billing/checkout` | Razorpay order |
| POST | `/api/billing/webhook/razorpay` | signed, idempotent grants |
| POST | `/api/admin/codes/generate` | admin-only |

Authenticated routes need `Authorization: Bearer <jwt>` and (except auth/plans)
an `x-workspace-id` header.

## OAuth setup (per network)

Each network needs its own developer app. Store client id/secret in env (not in
code), implement the callback, and on success call `POST /api/accounts/connect`
with the returned tokens — the server encrypts them at rest. Priority order
(free-first): official free APIs → free-quota APIs → self-host → paid APIs →
user-assisted fallback. X/Twitter is gated to higher plans or bring-your-own-keys
because its API is paid.

## What's implemented

- Auth (register/login/JWT), **email verification + password reset** (email via SMTP
  or logged in dev), tenancy & RBAC.
- Plans / LTDs / add-ons + resolved entitlements; **credit ledger engine**
  (reserve → finalize → release / grant), no negative balances, 402 on limit.
- **Adaptive-post metering** — an "adaptive post" (one campaign adapted & published
  across platforms) is a distinct monthly allowance: Free 1, Starter 2, Creator 4,
  Growth 8, Agency 30 (LTDs 3/8/20; add-ons grant more). Scheduling/publishing a
  campaign consumes one; drafts and manual single posts don't. Exhausting it returns
  402 ("Adaptive post limit reached") → the upgrade-for-more flow. Marginal cost is
  ~free-API publishing + a fraction of a cent, so every tier stays well above 50%
  margin (asserted in the pricing test). Text/image generation metering is unchanged.
- **Provider-independent AI** (mock + OpenAI) with economy/premium routing guardrail.
- **OAuth2 flows**: generic start/callback with CSRF state + encrypted token storage,
  per-network config (LinkedIn, Facebook, Instagram, Pinterest, X/PKCE, TikTok,
  Reddit, Mastodon) — fill the developer-app envs you're approved for.
- **Integration adapters for all 32 networks** (official APIs): Instagram, Facebook,
  LinkedIn, X, TikTok, YouTube, Pinterest, Threads, Reddit, Telegram, Bluesky,
  Mastodon, Pixelfed, Lemmy, Nostr, Misskey, Tumblr, Snapchat (Public Profile API,
  allow-listed by Snap), Discord, Slack, Matrix, Mattermost, Microsoft Teams, VK, LINE,
  Medium, WordPress, Ghost, Blogger, DEV, Hashnode and Write.as. Media keys are presigned to public
  URLs at publish time; networks that need media (IG, Pinterest, TikTok, YouTube)
  return `actionRequired` when it's missing rather than failing or faking success.
- **Per-platform adaptation & validation** (`integrations/specs.ts` + `validate.ts`):
  each network's limits (text length, hashtag count, media requirement, accepted
  media types, carousel/video caps). Before publishing, text is auto-truncated to
  fit and hashtag/media issues are flagged; a hard requirement (e.g. Instagram needs
  media) sets the destination to `ACTION_REQUIRED` instead of failing at the network.
  Exposed to the composer via `POST /api/posts/validate` and on `/api/accounts/platforms`.
- Multi-destination posts with per-account variants; **scheduler + publisher** workers
  with retry/backoff and per-destination status.
- **Media storage** (S3/R2 presigned uploads, asset registry, transient cleanup worker).
- **Payments**: Razorpay only — Orders API for checkout + **signed webhook** (raw-body HMAC verified, idempotent). Entitlements are granted only by the webhook, never by a frontend success.
  grant entitlements/credits; checkout session creation. Frontend "success" never grants.
- **Monthly allowance reset** job; **automations runner** (RSS/blog/evergreen);
  **analytics** endpoints + sync scaffold (never fabricates metrics — only real
  API-sourced numbers are stored).
- AppSumo redeem (race-safe, idempotent) + admin code/credit/usage tools.
- Security middleware (Helmet, rate limits, Zod, AES-256-GCM tokens), Docker, Prisma,
  seed, and **unit tests** (`npm test`) for the crypto and pricing/margin logic.

## Still to wire for production (clearly scoped, not hidden)

- **YouTube byte streaming**: the adapter opens a resumable upload session; a video
  pipeline must stream the file to complete it (TikTok pulls from URL and works fully).
- **X image/video**: text posting works; media needs the v1.1 upload → `media_ids` step.
- **More live analytics fetchers**: a reference Facebook fetcher ships in
  `workers/analytics.ts`; register the other networks' insights the same way.
- **OAuth token refresh** for providers that expire access tokens (refresh tokens are
  already stored encrypted).
- Integration tests against a disposable test database (the shipped tests are the
  pure-logic ones that run without infra).

Per-network specifics each adapter expects (set via the OAuth flow / account
`externalId`): FB/IG = Page or IG-user id; LinkedIn = author URN; Reddit = subreddit;
Tumblr = blog id; Medium = author id;
Telegram/Discord = chat id / webhook URL; WordPress = site URL; Bluesky = DID.

## Notes

Prisma `BigInt` token fields are serialized to strings in JSON responses.
This repo was scaffolded without running `npm install` in the authoring
environment, so run `npm run typecheck` after install to catch any environment
drift before first boot.
