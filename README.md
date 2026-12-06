# Postly — API & Workers

The backend for Postly, an AI-powered social media management SaaS: multi-tenant
workspaces, a provider-independent AI engine with real credit accounting, a
free-first integration registry, a queue-backed publishing pipeline with
per-destination retries, and an AppSumo lifetime-deal system.

> This repo is the **server half** (REST API + background workers). The UI is a
> separate single-page app; a static smoke page is served at `/`.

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

Seeded admin: **admin@postly.app / admin1234** (change immediately).
Health check: `GET http://localhost:4000/api/health`.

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
| POST | `/api/appsumo/redeem` | redeem a lifetime code |
| GET | `/api/plans` | plans + LTDs + add-ons |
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

## What's implemented vs. what's next

**Implemented:** auth, tenancy & roles, plans/LTDs/add-ons + entitlements, the
credit ledger engine (reserve/finalize/release/grant), provider-independent AI
with mock + OpenAI adapters, integration registry with Mastodon/Telegram/assisted
adapters, multi-destination posts with per-account variants, scheduler + publisher
workers with retry/backoff, AppSumo redeem + admin code tools, admin users/credits/
usage, security middleware, Docker + Prisma + seed.

**Next (stubs or not yet built):** real OAuth callback routes for all 20 networks,
S3/R2 media storage + transient cleanup, Stripe/Razorpay webhooks for subscriptions
& add-ons, monthly allowance reset job, email sending for verification/reset,
automations runner (RSS/evergreen/recurring), analytics sync, and automated tests.

## Notes

Prisma `BigInt` token fields are serialized to strings in JSON responses.
This repo was scaffolded without running `npm install` in the authoring
environment, so run `npm run typecheck` after install to catch any environment
drift before first boot.
