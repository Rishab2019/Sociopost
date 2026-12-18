# SocioPost launch checklist — from code to first revenue

The code is done. This is the ordered, practical path to money. Do them roughly top-to-bottom; the items marked ⏳ are slow (start them first and in parallel).

---

## Phase 0 — Prerequisites (week 1)
- [ ] ⏳ **Razorpay KYC.** Create a Razorpay account and complete business verification. Test mode works today; **you cannot receive real payouts until KYC is approved** (usually a few days). Start this on day one.
- [ ] **Deploy** per `DEPLOY.md` (Railway/Render + Postgres + Redis). Get it live on the host's free subdomain first — a domain can come later.
- [ ] **Buy a domain** (recommended `sociopost.com`, ~₹699/$9). Point DNS, set `APP_URL`.
- [ ] **Change the seeded admin password** and set a real `JWT_SECRET` / `ENCRYPTION_KEY`.
- [ ] Set up **SMTP** (e.g. a transactional provider) so verification + LTD-code emails actually send.

## Phase 1 — Go live lean (week 1–2)
You do **not** need all 20 networks to launch. Ship with the ones that approve fastest, earn while the big platforms review.
- [ ] **Launch with easy-approval networks first:** Mastodon, Bluesky, Telegram, Discord, WordPress, Tumblr, Reddit — these have light or no review. Create OAuth/apps and add their keys.
- [ ] ⏳ **Start the slow API reviews now** (they gate the networks buyers most want):
  - **Meta** (Facebook + Instagram): app review for `pages_manage_posts`, `instagram_content_publish`. Slowest — begin immediately. Needs a privacy policy URL, a demo video, and a business verification.
  - **X (Twitter):** developer account → app with `tweet.write` + `media.write`, apply for elevated/basic access.
  - **LinkedIn:** request the `w_member_social` / community management product.
  - **Google (YouTube):** OAuth consent screen verification for the YouTube upload scope.
- [ ] Each approved app → add its `CLIENT_ID`/`CLIENT_SECRET` env and set the redirect URL to `/api/oauth/<platform>/callback` (names and steps per network in PLATFORMS.md).

## Phase 2 — Pre-sell while you build trust (week 1–3, runs in parallel)
This is the shortest line to your first rupee — it's already built.
- [ ] Share the **landing page** (`/`). It has a waitlist and live **early-bird LTD pre-order** (Razorpay).
- [ ] Post it where your buyers already are: relevant subreddits (r/SaaS, r/Entrepreneur, r/socialmedia), IndieHackers, X, LinkedIn, and India startup/WhatsApp/Telegram communities.
- [ ] **Collect waitlist emails** — these are your launch-day buyers. Export from the `Waitlist` table.
- [ ] Offer a **genuine early discount** ("founding lifetime — first 100 only"). Scarcity + lifetime = conversions. The pre-order flow emails a redeem code on payment automatically.

## Phase 3 — AppSumo (the big revenue burst)
Your LTD tiers and economics are already built for this.
- [ ] Apply to **AppSumo as a partner** (sell.appsumo.com). Expect a review/negotiation on pricing and revenue share (~ you net ~65% after their cut).
- [ ] Prep the listing: 3–5 min demo video, before/after screenshots, the pricing tiers, and a clear "what you get for life" list.
- [ ] Make sure **refunds/60-day window** are handled — your LTD economics already assume this (break-even ~13–19 years at full usage, and real usage is far lower).
- [ ] Have **add-ons live** before AppSumo — the add-on funnel (each >50% margin) is where ongoing profit comes from once LTD buyers hit their limits.

## Phase 4 — Retain & monetize ongoing
- [ ] Watch the **402 → upgrade** flow convert (adaptive-post / AI limits → add-on or higher plan).
- [ ] Add the **dormancy-pause** safeguard (pause allowances for workspaces inactive > N months) to protect LTD margins long-term.
- [ ] Turn on **analytics fetchers** per network as apps get approved so buyers see real numbers.
- [ ] Ask happy users for **reviews** (AppSumo rating drives the algorithm) and testimonials for the landing page.

## Pricing sanity (already modelled, admin-editable)
- **Monthly:** Free (loss-leader, 1 account, 10 posts), Starter $9, Creator $19, Growth $39, Agency $79 — all 80–90% margin at economy routing, ≥50% even on full premium.
- **Lifetime (AppSumo):** Starter $49, Pro $89, Agency $149 — break-even far beyond realistic usage; add-ons carry the profit.
- Everything (prices, allowances, model costs) is **admin-configurable** — tune without code changes.

## The honest critical path
1. **Razorpay KYC** (slow, start now) → you literally cannot take money without it.
2. **Deploy + domain** → something to send people to.
3. **Landing page pre-sale** → first revenue before the product is "finished".
4. **Meta/X/LinkedIn/Google reviews** (slow) → unlocks the networks buyers want most.
5. **AppSumo** → the volume.

Ship lean, pre-sell early, let the slow approvals cook in the background.
