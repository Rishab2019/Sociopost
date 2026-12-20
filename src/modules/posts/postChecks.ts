// Checks a post must pass before it is scheduled or published, so problems show
// in the composer instead of as a failed post later.

export const MIN_LEAD_MS = 60_000; // a scheduled time must be at least a minute away
export const MAX_AHEAD_MS = 366 * 864e5; // and at most about a year ahead

/** Why the scheduled times can't be used, or null when they're fine. */
export function scheduleProblem(action: string, times: (string | undefined)[], now = Date.now()): string | null {
  if (action !== "schedule") return null;
  if (!times.length || times.some((t) => !t)) return "Pick a date and time to schedule this post.";
  for (const t of times) {
    const at = new Date(t as string).getTime();
    if (!Number.isFinite(at)) return "That date and time couldn't be read. Pick it again.";
    if (at < now + MIN_LEAD_MS) return "That time has already passed. Pick a time at least a minute from now, or publish now.";
    if (at > now + MAX_AHEAD_MS) return "Posts can be scheduled up to a year ahead. Pick an earlier date.";
  }
  return null;
}

/** Accounts that can't receive a post right now, by handle and network name. */
export function disconnectedAccounts(accounts: { status: string; handle: string; platformName: string }[]): string[] {
  return accounts.filter((a) => a.status !== "connected").map((a) => `${a.handle} (${a.platformName})`);
}
