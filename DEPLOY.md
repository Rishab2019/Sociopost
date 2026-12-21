# Deploying SocioPost

SocioPost is one Node service (API + served web app) plus a worker process, backed by **PostgreSQL** and **Redis**. This guide gets you live on Railway or Render in under an hour. Everything is configuration — no code changes needed.

---

## 0. What you need
- A GitHub repo (already done: `Rishab2019/Sociopost`).
- A **Razorpay** account (test keys to start; live keys need KYC — see `LAUNCH.md`).
- A domain (optional for first deploy; you can launch on the host's free subdomain).
- Object storage **only if** you want the media library (Cloudflare R2 recommended — free egress). The app runs fine without it; media upload just returns a clear "not configured" message.

## 1. Processes to run
| Process | Command | Purpose |
|---|---|---|
| web | `npm run start` | API + landing + app (one port) |
| worker | `npm run worker` | publisher, scheduler, maintenance, automations |

Build step for both: `npm ci && npx prisma generate && npm run build`.
Run migrations once per deploy: `npx prisma db push`.

## 2. Environment variables
Copy `.env.example` and fill these in on the host:

```
NODE_ENV=production
PORT=4000
APP_URL=https://yourdomain.com          # used in emails, OAuth redirects
DATABASE_URL=postgresql://...            # from the host's Postgres add-on
REDIS_URL=redis://...                    # from the host's Redis add-on
JWT_SECRET=<64+ random chars>            # openssl rand -hex 32
TOKEN_ENC_KEY=<64 hex chars = 32 bytes> # openssl rand -hex 32  (encrypts OAuth tokens)

# Payments in India (Razorpay); PayPal covers everyone else
RAZORPAY_KEY_ID=rzp_live_xxx
RAZORPAY_KEY_SECRET=xxx
RAZORPAY_WEBHOOK_SECRET=xxx              # set after creating the webhook (step 5)
RAZORPAY_CURRENCY=INR                    # default
RAZORPAY_INR_PER_USD=92                  # rupee prices = USD price x this, rounded to end in 9

# Email (for verification + LTD codes) — any SMTP works
MAIL_FROM=SocioPost <no-reply@yourdomain.com>
SMTP_HOST=... SMTP_PORT=587 SMTP_USER=... SMTP_PASS=...

# Object storage (optional — media library). Cloudflare R2:
S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com
S3_BUCKET=sociopost-media
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...

# Social OAuth apps (add as each is approved — see LAUNCH.md)
# e.g. TWITTER_CLIENT_ID / TWITTER_CLIENT_SECRET, META_..., LINKEDIN_..., GOOGLE_...
```

Generate secrets:
```bash
openssl rand -hex 32   # JWT_SECRET
openssl rand -hex 32   # TOKEN_ENC_KEY
```

## 3. Deploy on Railway (easiest)
1. **New Project → Deploy from GitHub** → pick `Sociopost`.
2. Add plugins: **PostgreSQL** and **Redis** (Railway injects `DATABASE_URL` / `REDIS_URL`).
3. On the service → **Variables**: paste the env block above.
4. **Settings → Deploy**:
   - Build: `npm ci && npx prisma generate && npm run build`
   - Pre-deploy: `npx prisma db push`
   - Start: `npm run start`
5. **Add a second service** from the same repo for the worker; same build, start = `npm run worker`.
6. First time only, run the seed once (Railway shell): `npm run seed` — creates plans, LTD tiers, the admin user, and demo codes.
7. Open the generated URL → landing page at `/`, app at `/app`.

## 4. Deploy on Render (alternative)
- **New → Blueprint** (or two services): a **Web Service** (start `npm run start`) and a **Background Worker** (start `npm run worker`), same build command.
- Add **Render Postgres** and **Render Key Value (Redis)**; copy their URLs into env.
- Add a one-off **Job** or use the shell for `npx prisma db push` then `npm run seed`.

## 5. Razorpay (buyers in India)
Razorpay shows on the site only once `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` are all set (and `PAYMENTS_ENABLED=true`).

**Test mode.** With Razorpay test keys (`rzp_test_...`) in, the rupee checkout shows only to site admins and the test logins (`REVIEWER_LOGIN_EMAILS`, by default razorpay-review@sociopostai.com and test@sociopostai.com), in the app's plan checkout, and the webhook secret isn't needed. Everyone else keeps PayPal, and lifetime deals on the home page stay on PayPal. Admin → Payments shows which mode Razorpay is in. Swap in live keys plus the webhook secret to open it to every buyer in India. Visitors whose browser is set to India's time zone see rupee prices and pay with Razorpay; anyone can switch between rupees and US dollars. A Razorpay payment pays for one month or one year (or one lifetime deal); it never charges again by itself. SocioPost emails a reminder 3 days before the paid time ends, and the buyer pays for the next period in Settings → Plan & billing.
1. Razorpay Dashboard → **Account & Settings → API Keys** (live mode) → generate keys → `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
2. Razorpay Dashboard → **Account & Settings → Webhooks → Add new webhook** (live mode).
3. URL: `https://sociopostai.com/api/billing/webhook/razorpay`
4. Secret: make one up (a long random string) and put the same value in `RAZORPAY_WEBHOOK_SECRET`.
5. Events: **order.paid**, **refund.processed** and **refund.failed**.
6. Payments must be captured automatically (Account & Settings → Payment capture → Automatic, the default). SocioPost also captures an authorized payment itself when it confirms it.
Entitlements are granted only after the server reads the payment from Razorpay (checkout callback with a verified signature, or the signed webhook), never from the browser. 7-day refunds of Razorpay payments go back through Razorpay from the Help chat.


## 5a. Auto-renewing plans (PayPal Subscriptions)
- Monthly and yearly plans are PayPal subscriptions: PayPal charges the buyer every month or year until they cancel. Lifetime deals and add-on packs stay one-time payments.
- The first checkout for each plan and price makes a PayPal product ("SocioPost") and a billing plan in your PayPal account by itself (5 plans x monthly/yearly = 10 at most). A new price makes a new billing plan; people already subscribed keep their price.
- **Required:** on the PayPal webhook for `https://yourdomain.com/api/billing/webhook/paypal`, tick these events as well as PAYMENT.CAPTURE.COMPLETED: **PAYMENT.SALE.COMPLETED** (each renewal), **BILLING.SUBSCRIPTION.ACTIVATED**, **BILLING.SUBSCRIPTION.PAYMENT.FAILED**, **BILLING.SUBSCRIPTION.SUSPENDED**, **BILLING.SUBSCRIPTION.CANCELLED**, **BILLING.SUBSCRIPTION.EXPIRED**. Without PAYMENT.SALE.COMPLETED, renewals are only picked up when a plan is about to end (the hourly expiry job asks PayPal first).
- Every paid plan now has an end date (`Workspace.paidUntil`, the renewal date plus 3 days' grace). An hourly job moves a workspace whose paid time ran out to Free (posts and accounts kept) and emails the owner. Admins, lifetime deals and plans set by hand (no end date, e.g. Business) never end.
- Buyers cancel in **Settings > Plan & billing > Cancel auto-renew** (or in PayPal); the plan works until the end of what was paid. A refund or a lifetime code redeemed on the workspace also cancels its subscription.
- Test in PayPal sandbox (`PAYPAL_ENV=sandbox`) before live: subscribe, check the plan turns on, then in the sandbox check a refund of a subscription payment goes through from the Help chat.

## 5b. 7-day refunds (PayPal)
- Customers refund a plan payment, or a lifetime deal bought on the site, themselves in the Help chat within 7 days of paying: once per payment, once per account, never more than PayPal captured for that payment. The workspace then moves to Free; a refunded lifetime code is revoked. Lifetime codes sold before this change carry no payment record, so the chat can't refund those; refund them by hand in PayPal. Every refund shows in **Admin > Refunds**.
- Nothing to set up: refunds use the same `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET`. The PayPal app needs the standard refund permission (on by default for REST apps).
- Optional: tick **PAYMENT.CAPTURE.REFUNDED** on the PayPal webhook, so a refund PayPal first reports as *pending* flips to *refunded* in Admin by itself.
- If PayPal won't take a refund, the request lands in **Admin > Support** (and the admins' email) for a manual refund in PayPal.

## 6. Domain + DNS
- Point your domain's `A`/`CNAME` at the host (Railway/Render show the exact target).
- Set `APP_URL` to the final `https://` domain and redeploy.
- Update each social app's **OAuth redirect URL** to `https://yourdomain.com/api/oauth/<platform>/callback`.

## 6b. Google Search Console
The server serves `/robots.txt` and `/sitemap.xml` (built from `APP_URL`), so nothing extra is needed for those.
1. In Search Console, add a property for the site.
   - **Domain property** (covers www and http too): verify with the DNS TXT record Google shows, added at your domain registrar. No app change needed.
   - **URL-prefix property** (`https://sociopostai.com/`): pick the **HTML tag** method, copy the `content` value (or the whole tag) into the `GOOGLE_SITE_VERIFICATION` env var on Render, redeploy, then press **Verify**.
2. Under **Sitemaps**, submit `sitemap.xml`.
3. Add new public pages to `PUBLIC_PAGES` in `src/lib/seo.ts` so they appear in the sitemap.

## 6c. Sign in with Google (optional)

1. In Google Cloud Console, **APIs & Services → OAuth consent screen**: app name SocioPost,
   support email, app domain `https://sociopostai.com`, privacy policy `https://sociopostai.com/privacy`,
   terms `https://sociopostai.com/terms`, authorized domain `sociopostai.com`. Scopes: only
   `openid`, `email` and `profile` are needed for sign-in (no Google review for these).
   Set publishing status to **In production**, or only listed test users can sign in.
2. **Credentials → Create credentials → OAuth client ID → Web application**.
   Authorized redirect URI: `https://sociopostai.com/api/auth/google/callback`.
   (Or add that URI to the existing YouTube / Business client and reuse it.)
3. In Render, set `GOOGLE_SIGNIN_CLIENT_ID` and `GOOGLE_SIGNIN_CLIENT_SECRET`, then redeploy.
   If you reuse the YouTube / Business client, its `OAUTH_GOOGLE_*` pair is used and nothing new is needed.

How accounts match: a Google account whose email Google has verified signs in to the
SocioPost account with that email (and links to it), or gets a new Free account.
Email and password sign-in keeps working.

## 7. Post-deploy smoke test
- `GET /api/health` → `{ ok: true }`.
- Visit `/` (landing), submit the waitlist form → a row appears in the `Waitlist` table.
- Log into `/app` as the seeded admin (`admin@sociopostai.com` / `admin1234`) → **change this password immediately**.
- Razorpay: with live keys, the hidden ₹99 test plan (`/app?buy=test_dollar`, shown when paying from India) checks a real payment end to end; refund it from the Help chat afterwards.

## 8. Costs (rough, monthly)
- Railway/Render starter: ~$5–10 (web) + ~$5 (worker) + DB/Redis add-ons (~$5–10 total on starter tiers).
- R2 storage: effectively cents at your scale (free egress).
- So ~$15–25/mo to run the whole thing before you have meaningful traffic.
