import { PROVIDERS, isConfigured, pausedReason } from "../oauth/providers";

// Networks connected with the user's own credential (no developer app needed).
// X is here too: each customer brings their own X developer app keys and pays X for
// their own posts. Sign-in networks (Facebook, LinkedIn...) connect through /api/oauth.
export const MANUAL_PLATFORMS = ["ms", "tg", "dc", "wp", "ln", "md", "tw", "px", "ns", "mk", "sl", "mx", "mm", "mt", "gh", "dv", "hn", "wf"];

export type ConnectKind = "manual" | "oauth" | "assisted";
/** Why a network can't be connected yet: Meta's review, or our developer app keys not set. */
export type SoonReason = "meta_review" | "keys" | null;

export interface PlatformStatus {
  connect: ConnectKind;
  /** Customers can connect it on this server now. */
  ready: boolean;
  /** Listed as "Coming soon": a sign-in network that can't be connected yet. */
  comingSoon: boolean;
  soonReason: SoonReason;
}

export function connectKind(key: string): ConnectKind {
  if (key === "bs" || key === "lm" || MANUAL_PLATFORMS.includes(key)) return "manual";
  return PROVIDERS[key] ? "oauth" : "assisted";
}

/** One answer for the app, the home page and the Help chat. */
export function platformStatus(key: string): PlatformStatus {
  const connect = connectKind(key);
  if (connect === "manual") return { connect, ready: true, comingSoon: false, soonReason: null };
  if (connect === "assisted") return { connect, ready: false, comingSoon: false, soonReason: null };
  const ready = isConfigured(key);
  const soonReason: SoonReason = ready ? null : pausedReason(key) ?? "keys";
  return { connect, ready, comingSoon: !ready, soonReason };
}

/** The message a customer sees when they try to connect a network that isn't ready. */
export function comingSoonMessage(key: string, name?: string): string {
  const n = name || "This network";
  return pausedReason(key) === "meta_review"
    ? `${n} is coming soon. It switches on once Meta approves SocioPost.`
    : `${n} is coming soon. It isn't switched on in SocioPost yet.`;
}
