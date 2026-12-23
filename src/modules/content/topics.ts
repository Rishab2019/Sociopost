// What the News and Blog write about. Every topic is a real part of SocioPost
// today; the facts the writer may use come from the live product facts (plans,
// networks and features, see support/knowledge.ts), and "focus" only says which
// of those facts the post is about.
//
// Adding a feature: add it to NEWS_FEATURES (and, if it's a tool people use, to
// BLOG_TOPICS). The weekly job then writes its introduction by itself.

export interface Topic {
  key: string;
  /** Short name of the tool or feature. */
  name: string;
  /** Which part of the product facts this is about, and what the reader gets from it. */
  focus: string;
  /** Who it helps most. Used to pick a reader for the post. */
  audience: string;
  /** Where in the app it lives, for the "try it" line. */
  where: string;
}

export interface NewsFeature extends Topic {
  /** The day it went live on sociopostai.com (YYYY-MM-DD), from the release history. */
  launched: string;
}

// Each round through BLOG_TOPICS uses the next angle, so a topic written about
// again weeks later is a different post, not a reworded copy.
export const BLOG_ANGLES: { key: string; brief: string }[] = [
  {
    key: "how-it-helps",
    brief:
      "Explain the problem this tool solves for someone posting on social media, then how it works in SocioPost step by step, and finish with practical tips for getting good results from it.",
  },
  {
    key: "use-case",
    brief:
      "Follow one realistic kind of user (for example a solo creator, a small shop, a freelancer managing a few brands, or a club) through a typical week, showing exactly where this tool saves them time. Make clear the person is an example, not a real customer.",
  },
  {
    key: "checklist",
    brief:
      "Write a practical checklist: the common mistakes people make with this part of social media posting, and how to avoid each one, using this SocioPost tool where it genuinely helps.",
  },
  {
    key: "questions",
    brief:
      "Answer the questions people actually ask before using a tool like this (what it does, what it doesn't do, what it costs on which plan, how to start), plainly and honestly, using only the facts.",
  },
];

export const BLOG_TOPICS: Topic[] = [
  {
    key: "adapt-one-post",
    name: "Write once, adapt for every network",
    focus: "The Compose page: one post is adapted to each network's length and style instead of being copy-pasted, and the network rules SocioPost follows (character limits, which networks need an image or a video).",
    audience: "anyone posting the same news to several networks",
    where: "Compose",
  },
  {
    key: "scheduling-queue",
    name: "Scheduling, the Calendar and the Queue",
    focus: "Posting now or scheduling for later (scheduling is on paid plans; Free publishes right away), the Calendar and Queue views, and how failed posts are retried and shown.",
    audience: "people who want to plan a week of posts in one sitting",
    where: "Compose, Calendar and Queue",
  },
  {
    key: "ai-content",
    name: "AI Content: drafting posts with AI",
    focus: "AI Content: drafting a post for a chosen network and tone from a topic, then editing it in the composer before it goes out; the AI allowance each plan includes.",
    audience: "people who know what they want to say but are short on time",
    where: "AI Content",
  },
  {
    key: "post-from-link",
    name: "Turning a website link into a post",
    focus: "Pasting an article, product or blog link into AI Content and getting a post written from that page, ready to edit in the composer.",
    audience: "bloggers, shops and anyone sharing their own pages",
    where: "AI Content",
  },
  {
    key: "ai-images",
    name: "AI Images for posts",
    focus: "AI Images: creating an image from a description and using it in a post; which plans include AI images and how many.",
    audience: "people without a designer or stock photos",
    where: "AI Images",
  },
  {
    key: "brand-voice",
    name: "Brand voice and weekly drafts",
    focus: "Brand & Drafts: saving a brand profile so SocioPost learns the brand voice, and generating drafts in that voice.",
    audience: "small businesses that want posts to sound consistent",
    where: "Brand & Drafts",
  },
  {
    key: "blog-to-posts",
    name: "Automations: blog to posts",
    focus: "The \"Blog to posts\" automation: posting each new article from a blog's RSS or Atom feed (articles already there are not posted), pausing, editing and errors on its card; it is on paid plans and each post uses one AI post.",
    audience: "people who publish a blog or newsletter",
    where: "Automations",
  },
  {
    key: "evergreen",
    name: "Re-sharing evergreen posts",
    focus: "The \"Re-share evergreen posts\" automation: re-sharing the text of published posts every few days in rotation, on paid plans, each using one AI post.",
    audience: "people whose best posts are still useful months later",
    where: "Automations",
  },
  {
    key: "media-library",
    name: "The Media library",
    focus: "Keeping images to reuse in the Media library (paid plans), and that Free can still upload an image straight into a post; storage per plan.",
    audience: "people who reuse logos, product photos and templates",
    where: "Media",
  },
  {
    key: "analytics",
    name: "Analytics",
    focus: "Analytics: audience metrics from connected networks once posts are published.",
    audience: "people who want to see what is working",
    where: "Analytics",
  },
  {
    key: "brands-workspaces",
    name: "Managing several brands",
    focus: "Brands (workspaces): each brand keeps its own connected accounts and drafts; how many brands and seats each plan includes.",
    audience: "freelancers and agencies posting for more than one brand",
    where: "the brand switcher",
  },
  {
    key: "byok",
    name: "Bring your own AI key",
    focus: "Bring your own Claude, ChatGPT or Gemini key after the plan's AI allowance runs out, paying the AI provider directly; one key covers every brand; a Claude key writes text only, images need a ChatGPT or Gemini key.",
    audience: "heavy AI users",
    where: "AI Content or AI Images",
  },
  {
    key: "open-networks",
    name: "Posting to open networks: Bluesky, Mastodon and more",
    focus: "Connecting networks with the customer's own key or token that work today (Bluesky, Mastodon, Pixelfed, Lemmy, Nostr and others in the facts), with the exact connect steps the facts give.",
    audience: "people growing an audience outside the big platforms",
    where: "Accounts",
  },
  {
    key: "community-channels",
    name: "Posting to Telegram, Discord and team chats",
    focus: "Connecting Telegram channels, Discord, Slack, Mattermost, Matrix and Microsoft Teams with the steps the facts give, and what each supports.",
    audience: "communities and teams that announce updates in chat channels",
    where: "Accounts",
  },
  {
    key: "blogs-as-networks",
    name: "Cross-posting to WordPress, Ghost, DEV and Hashnode",
    focus: "Publishing to blog platforms (WordPress, Ghost, DEV, Hashnode, Write.as, Blogger where switched on): how the first line becomes the title and other rules in the facts.",
    audience: "writers who publish in more than one place",
    where: "Accounts",
  },
  {
    key: "free-plan",
    name: "What the Free plan includes",
    focus: "The Free plan exactly as the facts describe it, what upgrading adds, and the 7-day refund on paid plans.",
    audience: "people trying SocioPost for the first time",
    where: "sign-up",
  },
];

// Features introduced on SocioPost, newest last. The weekly job writes a News post
// for any feature here that has none yet (one a day at most).
export const NEWS_FEATURES: NewsFeature[] = [
  { key: "feature:ai-images-in-composer", name: "AI images inside the composer", launched: "2026-12-15", focus: "Making an AI image on the AI Images page and using it in the same post as AI-written text.", audience: "everyone writing posts", where: "AI Images and Compose" },
  { key: "feature:post-from-link", name: "Write a post from a website link", launched: "2026-12-18", focus: "AI Content can now write a post from an article, product or blog link.", audience: "bloggers and shops", where: "AI Content" },
  { key: "feature:help-chat", name: "The Help chat", launched: "2026-12-19", focus: "A Help chat on every page that answers questions about SocioPost and passes signed-in customers to the team when it can't answer.", audience: "visitors and customers", where: "the Help button on every page" },
  { key: "feature:google-sign-in", name: "Sign in with Google", launched: "2026-12-20", focus: "Signing up and logging in with a Google account.", audience: "new customers", where: "the sign-in screen" },
  { key: "feature:refund", name: "7-day refund, no questions asked", launched: "2026-12-20", focus: "Every paid plan payment and lifetime deal bought on sociopostai.com can be refunded in full within 7 days, by the customer in the Help chat, with the limits the facts give.", audience: "anyone deciding whether to pay", where: "the Help chat" },
  { key: "feature:automations", name: "Automations", launched: "2026-12-20", focus: "The Automations page with \"Blog to posts\" and \"Re-share evergreen posts\".", audience: "bloggers and busy posters", where: "Automations" },
  { key: "feature:networks-32", name: "More networks", launched: "2026-12-21", focus: "SocioPost now lists 32 networks, including Snapchat, Blogger and several that connect today with the customer's own key; use the live network list in the facts for which ones work today and which are coming soon.", audience: "everyone", where: "Accounts" },
  { key: "feature:rupee-checkout", name: "Pay in rupees from India", launched: "2026-12-21", focus: "Buyers in India can pay in rupees with Razorpay (UPI, Indian cards, netbanking, wallets), if the facts say it is switched on; otherwise do not write this post.", audience: "customers in India", where: "pricing and Plan & billing" },
];

export function blogTopic(key: string | null | undefined): Topic | undefined {
  return BLOG_TOPICS.find((t) => t.key === key);
}

export function newsFeature(key: string | null | undefined): NewsFeature | undefined {
  return NEWS_FEATURES.find((t) => t.key === key);
}

/**
 * The next blog topic and angle: the first topic not yet written in the current
 * round, where a round is one pass through every topic with the same angle.
 * `done` is the list of (topicKey, angle) pairs already published.
 */
export function nextBlogTopic(done: { topicKey: string | null; angle: string | null }[]): { topic: Topic; angle: (typeof BLOG_ANGLES)[number] } {
  const seen = new Set(done.map((d) => `${d.topicKey}|${d.angle}`));
  for (const angle of BLOG_ANGLES) {
    for (const topic of BLOG_TOPICS) {
      if (!seen.has(`${topic.key}|${angle.key}`)) return { topic, angle };
    }
  }
  // Every topic has been written with every angle: start again with the topic
  // written longest ago, first angle. (The writer is told the old titles.)
  return { topic: BLOG_TOPICS[done.length % BLOG_TOPICS.length], angle: BLOG_ANGLES[Math.floor(done.length / BLOG_TOPICS.length) % BLOG_ANGLES.length] };
}

/** Network launches: a sign-in network that has just been switched on gets a News post. */
export function networkNewsKey(networkKey: string): string {
  return `network:${networkKey}`;
}
