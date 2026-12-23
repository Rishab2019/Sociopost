// The first News and Blog posts, written from what SocioPost does today (the
// support assistant's product facts and the app itself). Added once on start-up;
// after that the weekly schedule writes new posts and Admin can edit these.

export interface SeedArticle {
  kind: "news" | "blog";
  slug: string;
  title: string;
  description: string;
  body: string;
  topicKey: string;
  angle: string | null;
}

export const SEED_ARTICLES: SeedArticle[] = [
  {
    kind: "news",
    slug: "introducing-automations",
    title: "Introducing Automations: blog to posts and evergreen re-shares",
    description: "SocioPost Automations can now share each new blog article for you and keep your best posts in rotation. Here's what they do and how to start.",
    topicKey: "feature:automations",
    angle: null,
    body: `Some posts don't need you to write them by hand every time. Starting today, SocioPost's new **Automations** page handles two of them for you: sharing each new article from your blog, and bringing your best published posts back around every few days. Automations went live on December 20 and are available now on every paid plan.

## What it does

An automation is a small rule that runs on its own once you set it up. There are two kinds.

- **Blog to posts.** Give SocioPost your blog's RSS or Atom feed. Each time a new article appears, SocioPost writes a post about it, with the article's title and link, and sends it to the accounts you chose. Articles that were already on your blog when you started aren't posted, so you won't flood your followers with old links.
- **Re-share evergreen posts.** Some posts stay useful for months: a how-to, a product explainer, an answer to a question people keep asking. This automation re-shares the text of your published posts every few days, in rotation, so good work keeps reaching people who missed it the first time.

Each post an automation makes uses one AI post from your plan, the same as writing a post with AI yourself.

## How to use it

1. Open **Automations** in the SocioPost app.
2. Press **New automation** and pick **Blog to posts** or **Re-share evergreen posts**.
3. For Blog to posts, paste your blog's feed address. Most blogs have one, often at an address ending in /feed or /rss.
4. Choose the accounts the posts should go to, and save.

You stay in control after that. Every automation has its own card, where you can pause it, edit it or delete it. If something goes wrong, for example the feed address stops working, the last error shows right on the card, so you know what to fix.

## Who gets it

Automations come with every paid plan. On the Free plan you can still write and publish your own posts. You can compare what each plan includes on the [pricing page](/#pricing).

If you publish a blog, a newsletter with a feed, or simply have posts worth sharing more than once, [open SocioPost](/app) and set up your first automation.`,
  },
  {
    kind: "news",
    slug: "7-day-refund-no-questions-asked",
    title: "Every SocioPost plan now has a 7-day refund, no questions asked",
    description: "Paid plans and lifetime deals bought on sociopostai.com can be refunded in full within 7 days, straight from the Help chat. Here's how it works.",
    topicKey: "feature:refund",
    angle: null,
    body: `Trying a new tool shouldn't feel like a gamble. From December 20, every paid SocioPost plan payment, monthly or yearly, and every lifetime deal bought on sociopostai.com comes with a **7-day refund, no questions asked**. If SocioPost isn't right for you, you can get your money back yourself, in a couple of clicks.

## What it does

Within 7 days of paying, you can ask for a full refund of that payment. You don't have to explain why, and you don't have to wait for someone to read an email.

- The refund is exactly what you paid for that payment, in full.
- The money goes back the way it came: to the PayPal account or card you paid with, or, for a Razorpay payment in India, to the UPI account, card or bank account it came from.
- Your workspace moves to the Free plan afterwards. Your posts and connected accounts are kept.
- A refunded lifetime code stops working.

How long the money takes to show depends on how you paid. PayPal usually shows it within a few days, and a card can take up to 10 business days. Razorpay refunds usually arrive within 5 to 7 business days.

## How to use it

1. Sign in to your SocioPost account at [sociopostai.com/app](/app).
2. Open the **Help** chat and ask for a refund.
3. The chat shows your payments. Pick the one you want refunded and confirm.

That's it. The Help chat checks the rules itself and tells you right away what happens next.

## The fine print, in plain words

Each payment can be refunded once, and each account can get one refund in total. Add-on packs aren't part of the 7-day refund, and lifetime codes bought on AppSumo are refunded through AppSumo. After 7 days there's no refund. A lifetime deal is refunded by the person who bought it, signed in with the email they paid with, or by the owner of the workspace that redeemed the code.

## Who gets it

Everyone who pays for a monthly or yearly plan, or buys a lifetime deal on sociopostai.com. You can see the plans on the [pricing page](/#pricing), or start on the Free plan and upgrade when you're ready.`,
  },
  {
    kind: "blog",
    slug: "write-one-post-adapt-for-every-network",
    title: "How to write one post and adapt it for every social network",
    description: "Copy-pasting the same post everywhere rarely works. Here's how SocioPost adapts one post to each network's length and style, and how to get the best from it.",
    topicKey: "adapt-one-post",
    angle: "how-it-helps",
    body: `You have one thing to say: a new product, an event, a blog post, an opening. Then you open five apps and realise each one wants it differently. One cuts you off after a few hundred characters, one expects hashtags, one barely uses them, one won't take a post without a picture. This guide shows how SocioPost turns one post into the right version for each network, and how to get good results from it.

## Why the same post doesn't work everywhere

Each network has its own rules and its own habits. X allows 280 characters and Bluesky 300, while LinkedIn and Facebook give you room for a few short paragraphs. Instagram needs an image or a video, TikTok and YouTube need a video, and Pinterest needs an image. The habits differ too. Hashtags are how people find posts on Mastodon, while a Reddit or Lemmy community expects a plain, helpful post with no hashtags at all.

Copy-pasting one caption everywhere usually means it's too long somewhere, oddly formatted somewhere else, and out of place in a few communities. Rewriting it by hand five times is the other option, and it's the part that eats an afternoon.

## How SocioPost adapts a post

In SocioPost you write once on the **Compose** page and pick the networks and accounts it should go to. Then press **Adapt for each network**. SocioPost's AI rewrites your shared caption for each network you picked, fitting each one's length and style:

- On X and Bluesky it becomes short and direct, within the character limit.
- On LinkedIn it gets a strong first line, short paragraphs and a few hashtags at the end.
- On Mastodon and Pixelfed it uses a few CamelCase hashtags, since that's how people find posts there.
- On Reddit and Lemmy the first line becomes a clear title and the rest is written for the community, not as an ad.
- On blog networks such as WordPress, Ghost or DEV, it becomes a short article with a title line.

Each version is yours to read and edit before anything goes out. Adapting uses one AI post from your plan for each network.

## Step by step

1. Open **Compose** and write your post the way you'd explain it to a friend. Get the facts in: what it is, why it matters, where to find it.
2. Add an image or video if you have one. Networks like Instagram, TikTok, YouTube and Pinterest need one.
3. Pick the networks and accounts.
4. Press **Adapt for each network** and read each version.
5. Publish now, or schedule it for later on a paid plan. SocioPost checks each post against its network's rules before it goes out, retries a post that fails, and shows everything in the **Queue**.

## Tips for better results

**Start with substance, not slogans.** The adaptation can only work with what you give it. A caption with a clear point, a detail or two and a reason to care adapts far better than a line of excitement.

**Put the most important thing first.** Shorter networks keep the start of your message, so lead with the news.

**Keep your own voice.** If a version doesn't sound like you, edit it. If you post for a brand, save a brand profile in **Brand & Drafts** so drafts follow the brand's voice.

**Check the picture.** If a network needs an image or a video and you didn't add one, the post can't go there.

## Questions people ask

### Does it work on the Free plan?

The Free plan lets you write and publish your own posts, so you can still post everywhere you've connected, but AI writing, including adapting, comes with paid plans. You can also connect your own Claude, ChatGPT or Gemini key and use that instead.

### Can I edit a version after it's adapted?

Yes. Every version stays editable until you publish or schedule it.

### Which networks can I post to?

SocioPost lists more than 30 networks. Some connect today with your own key or token, and some are switched on as their approvals come through. The **Accounts** page shows which ones you can connect right now.

## Try it

Write your next post once and let SocioPost do the rewriting. [Open SocioPost](/app) and start on the Compose page, or see what each plan includes on the [pricing page](/#pricing).`,
  },
  {
    kind: "blog",
    slug: "turn-a-website-link-into-a-social-post",
    title: "How to turn a website link into a social media post",
    description: "Paste a link to your article, product or page and SocioPost writes a post from it. Here's how it works, what it can't read, and how to get a good result.",
    topicKey: "post-from-link",
    angle: "how-it-helps",
    body: `You've just published something: a blog post, a new product page, an event listing. Now it needs a post, and you're staring at an empty box trying to summarise your own page. SocioPost can read the page for you and write the post from it. This guide shows how, and how to get a post you're happy to publish.

## The problem with sharing your own pages

Sharing a link with "New post, check it out!" rarely gets anyone to click. A good post tells people what's on the page and why it's worth their time, in a way that fits the network. That means reading your own page again, picking out the useful part and rewriting it for each place you post. It's simple work, but it's slow, and it's the step that gets skipped when you're busy.

## How writing from a link works

In SocioPost, open **AI Content** and choose **From a website link**. Paste the address of the page, pick the network you're writing for and a tone (Professional, Friendly, Bold, Educational or Playful), and SocioPost reads the page and writes a post from what's on it.

You can tick **Put the link at the end of the post** so readers can go straight to the page. When the post looks right, send it to the composer, where you can edit it, add an image and publish or schedule it.

You can also start from the composer: the **From a link** button on the Content card takes you to the same place.

Writing a post from a link uses about one AI post from your plan.

## Step by step

1. Open **AI Content** and choose **From a website link**.
2. Paste the full address of your page.
3. Pick the network and the tone.
4. Decide whether the link should go at the end of the post.
5. Generate the post, read it, and send it to the composer.
6. Edit anything you'd say differently, then publish or schedule it.

## What it can and can't read

SocioPost reads public pages. **Pages that need a login can't be read**, so a members-only article or a page behind a sign-in screen won't work. For those, describe the topic yourself using **From a topic** instead.

The post can only be as good as the page. A page with a clear headline and a few solid paragraphs gives the AI something real to work with. A page that's mostly images or menus gives it very little.

## Tips for a better post

**Use your best page, not your home page.** A specific article or product page gives a much more specific post than a general home page.

**Match the tone to the network.** Professional often suits LinkedIn, while Friendly or Playful can suit Threads or Bluesky better.

**Read it as your audience would.** Make sure the post says one clear thing the reader gets from the page. Cut anything that sounds like an advert.

**Write once, then adapt.** Once the post is in the composer, pick more networks and use **Adapt for each network** to get a version for each one.

## Questions people ask

### Does it copy my page word for word?

No. It reads the page and writes a new post about it, sized and styled for the network you picked.

### Is it on every plan?

AI writing comes with paid plans. On the Free plan you can write your own posts, or connect your own Claude, ChatGPT or Gemini key to write with AI.

### Can I share pages from other websites?

You can paste any public page you're allowed to share. Make sure the post describes it fairly, since it goes out under your name.

## Try it

Next time you publish something, let SocioPost write the post about it. [Open SocioPost](/app), go to AI Content and paste your link. You can compare what each plan includes on the [pricing page](/#pricing).`,
  },
  {
    kind: "blog",
    slug: "share-every-new-blog-article-automatically",
    title: "How to share every new blog article on social media automatically",
    description: "SocioPost's Blog to posts automation shares each new article from your blog's feed for you. Here's how to set it up and keep it working well.",
    topicKey: "blog-to-posts",
    angle: "how-it-helps",
    body: `Publishing a blog article is only half the job. Someone still has to tell people about it, on every network, every time. When you're busy that step slips, and good articles go out to almost nobody. SocioPost's **Blog to posts** automation takes that step off your list. Here's how it works and how to set it up so it keeps working.

## What Blog to posts does

Blog to posts watches your blog's RSS or Atom feed. When a new article appears, SocioPost writes a post about it, with the article's title and link, and sends it to the accounts you chose. You set it up once.

Two details make it safe to switch on:

- **Old articles aren't posted.** Articles already on your blog when you start are skipped, so your followers don't get a burst of old links on day one.
- **You can see what it's doing.** Each automation has a card where you can pause, edit or delete it, and the last error shows there if something goes wrong.

Each post the automation makes uses one AI post from your plan. Automations come with paid plans.

## Find your blog's feed

Most blogging tools publish a feed without you doing anything. Common places to find it:

- An address ending in /feed or /rss on your blog.
- A small RSS or orange feed icon on your blog's pages.
- Your blogging tool's settings, often under a heading about feeds or syndication.

If you're not sure, open the address in your browser. A feed looks like a page of structured text rather than your normal blog design.

## Set it up step by step

1. Open **Automations** in the SocioPost app.
2. Press **New automation** and choose **Blog to posts**.
3. Paste your blog's feed address.
4. Choose the accounts the posts should go to.
5. Save. From now on, each new article gets its own post.

## Keep it working well

**Write a clear title for every article.** The post is built from your article, so a specific, descriptive title helps the post as much as it helps the article.

**Choose the accounts on purpose.** Not every article suits every network. If your blog mixes topics, consider which accounts really want every new article.

**Check the card now and then.** If your blog moves or the feed address changes, the automation can't read it. The error on the card tells you, and editing the automation to use the new address fixes it.

**Pair it with evergreen re-shares.** A new article is shared once when it's published. If your articles stay useful, the **Re-share evergreen posts** automation brings published posts back around every few days, in rotation.

## Questions people ask

### Will it post articles I published before I set it up?

No. Articles already in your feed when you start are not posted.

### Can I stop it for a while?

Yes. Pause it on its card and switch it back on when you're ready. You can also edit or delete it.

### Is it on the Free plan?

No. Automations come with paid plans, and each post an automation makes uses one AI post from your plan.

## Try it

If you write a blog, this is the easiest way to make sure every article gets seen. [Open SocioPost](/app) and set up Blog to posts under Automations, or compare plans on the [pricing page](/#pricing).`,
  },
];
