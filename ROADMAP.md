# SocioPost — Roadmap / planned features

Running list of features Rishab wants built. Kept here so they're remembered across sessions.

## 1. Comments & replies (engagement inbox)
Let a user see the comments/replies on the posts they published through SocioPost, and reply back — all from inside SocioPost, without opening each app.

Scope notes / platform reality (what's actually possible per network):
- **Can read comments + post replies via API:** Bluesky (reply threads), Mastodon (replies/mentions), Misskey, Lemmy (comments), Nostr (replies on relays). These are the realistic first set.
- **Read-only or notifications only:** YouTube (comments via Data API, needs OAuth + quota), WordPress/Ghost (comments if enabled).
- **No comment API (one-way / webhook posting):** Discord/Slack/Teams/Mattermost webhooks, Telegram channel broadcasts, Medium, DEV, Hashnode, Write.as, LINE push. These can't return comments, so they'd show "no inbox for this network."
- Facebook/Instagram/Threads/LinkedIn/X comments require their official APIs + app review (same gating as posting there).

Build order when we start:
1. Backend: a per-platform "fetch replies for a published post" adapter (start with Bluesky + Mastodon), stored in a Comment table, polled on a schedule.
2. Frontend: an "Inbox / Comments" page — list comments grouped by post, with a reply box that posts back through the same account.
3. Reply posting adapter per platform; mark replied; basic unread count.

This is a multi-step feature, not a quick toggle — do it deliberately, one platform at a time.

## 2. Auto-make posts from news & blogs
Automatically turn news items and blog posts into ready-to-publish SocioPost drafts.
- Pull from sources the user adds: an RSS/Atom feed (their own blog, or a news feed), later maybe a URL or keyword.
- For each new item, use the existing AI composer to draft a post adapted per network (same engine as manual compose), as a **draft the user approves** — never auto-publish without review, to stay honest and on-brand.
- Schedule or one-click publish from the draft.
- Settings: which feeds, how often, which networks, auto-draft vs. notify-only.

---
_Last updated: 2026-12-29_
