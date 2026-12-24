// Pure helpers for the admin's user analytics (no database), so they can be tested.

const DAY = 86_400_000;
const WEEK = 7 * DAY;

/** "Mobile · Chrome" style label from a user agent, for an admin's person view. */
export function describeDevice(ua?: string | null): { device: string; browser: string; os: string } {
  const s = ua || "";
  const device = /iPad|Tablet/i.test(s) ? "Tablet" : /Mobi|Android|iPhone/i.test(s) ? "Mobile" : s ? "Desktop" : "Unknown";
  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /SamsungBrowser/.test(s)
        ? "Samsung Internet"
        : /Firefox\//.test(s)
          ? "Firefox"
          : /Chrome\//.test(s)
            ? "Chrome"
            : /Safari\//.test(s)
              ? "Safari"
              : s
                ? "Other"
                : "Unknown";
  const os = /Windows/.test(s)
    ? "Windows"
    : /iPhone|iPad|iPod/.test(s)
      ? "iOS"
      : /Mac OS X|Macintosh/.test(s)
        ? "macOS"
        : /Android/.test(s)
          ? "Android"
          : /Linux/.test(s)
            ? "Linux"
            : s
              ? "Other"
              : "Unknown";
  return { device, browser, os };
}

export interface FunnelStep {
  key: string;
  label: string;
  count: number;
  /** Share of the step before, 0..100 (the first step is 100). */
  fromPrev: number;
  /** Share of the first step, 0..100. */
  fromFirst: number;
}

/** Adds the conversion percentages to a list of funnel step counts. */
export function funnelSteps(steps: { key: string; label: string; count: number }[]): FunnelStep[] {
  const first = steps[0]?.count ?? 0;
  return steps.map((s, i) => {
    const prev = i === 0 ? s.count : steps[i - 1].count;
    const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);
    return { ...s, fromPrev: i === 0 ? 100 : pct(s.count, prev), fromFirst: i === 0 ? 100 : pct(s.count, first) };
  });
}

/** Monday 00:00 UTC of the week that holds `d`. */
export function weekStart(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = (x.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(x.getTime() - dow * DAY);
}

export interface RetentionRow {
  week: string; // YYYY-MM-DD, the Monday the signups' week starts on
  users: number;
  /** Percent of the week's signups active in week 1, 2, ... after signing up; null = not reached yet. */
  weeks: (number | null)[];
}

/**
 * Weekly signup cohorts: of the people who signed up in a week, how many were
 * active again 1, 2, ... N weeks later. "Active" is any signed-in visit or post.
 */
export function retentionTable(
  users: { id: string; createdAt: Date }[],
  activity: { userId: string; at: Date }[],
  now: Date,
  cohorts = 8,
  horizon = 6,
): RetentionRow[] {
  const thisWeek = weekStart(now).getTime();
  const firstWeek = thisWeek - (cohorts - 1) * WEEK;
  const signupWeek = new Map<string, number>();
  for (const u of users) {
    const w = weekStart(u.createdAt).getTime();
    if (w >= firstWeek) signupWeek.set(u.id, w);
  }
  // userId -> set of week offsets (after their signup week) they were active in
  const activeWeeks = new Map<string, Set<number>>();
  for (const a of activity) {
    const sw = signupWeek.get(a.userId);
    if (sw === undefined) continue;
    const off = Math.round((weekStart(a.at).getTime() - sw) / WEEK);
    if (off < 1 || off > horizon) continue;
    let set = activeWeeks.get(a.userId);
    if (!set) activeWeeks.set(a.userId, (set = new Set()));
    set.add(off);
  }
  const rows: RetentionRow[] = [];
  for (let c = 0; c < cohorts; c++) {
    const w = firstWeek + c * WEEK;
    const ids = [...signupWeek.entries()].filter(([, sw]) => sw === w).map(([id]) => id);
    const weeks: (number | null)[] = [];
    for (let k = 1; k <= horizon; k++) {
      if (w + k * WEEK > thisWeek) {
        weeks.push(null);
        continue;
      }
      const n = ids.filter((id) => activeWeeks.get(id)?.has(k)).length;
      weeks.push(ids.length ? Math.round((n / ids.length) * 100) : 0);
    }
    rows.push({ week: new Date(w).toISOString().slice(0, 10), users: ids.length, weeks });
  }
  return rows;
}

/** Distinct active users in the window ending at `now` (inclusive of today). */
export function activeUsersIn(activity: { userId: string; at: Date }[], now: Date, days: number): number {
  const since = now.getTime() - days * DAY;
  const set = new Set<string>();
  for (const a of activity) if (a.at.getTime() > since) set.add(a.userId);
  return set.size;
}

/** Daily active users for the last `days` days, oldest first. */
export function dailyActive(activity: { userId: string; at: Date }[], now: Date, days: number): { date: string; users: number }[] {
  const out = new Map<string, Set<string>>();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = days - 1; i >= 0; i--) out.set(new Date(today - i * DAY).toISOString().slice(0, 10), new Set());
  for (const a of activity) {
    const key = a.at.toISOString().slice(0, 10);
    out.get(key)?.add(a.userId);
  }
  return [...out.entries()].map(([date, set]) => ({ date, users: set.size }));
}

export interface TrafficPeriod {
  from: Date;
  to: Date;
  /** Bucket size for the chart: an hour for a day or less of data, else a day. */
  bucketMs: number;
  hourly: boolean;
  /** Whole days covered (at least 1), for the old `days` field. */
  days: number;
}

/**
 * The period the admin's traffic view covers: `from`/`to` (ISO times, e.g. one
 * day in the admin's own time zone), `hours` (e.g. the last 24 hours) or `days`.
 * Spans are kept between 1 hour and 92 days.
 */
export function trafficPeriod(q: { from?: unknown; to?: unknown; hours?: unknown; days?: unknown }, now = new Date()): TrafficPeriod {
  const HOUR = 3_600_000;
  const MAX = 92 * DAY;
  let from: Date;
  let to: Date;
  const f = typeof q.from === "string" ? new Date(q.from) : null;
  if (f && !isNaN(f.getTime())) {
    const t = typeof q.to === "string" ? new Date(q.to) : null;
    from = f;
    to = t && !isNaN(t.getTime()) && t.getTime() > f.getTime() ? t : new Date(f.getTime() + DAY);
  } else if (Number(q.hours) > 0) {
    const h = Math.min(24 * 92, Math.max(1, Math.round(Number(q.hours))));
    to = now;
    from = new Date(now.getTime() - h * HOUR);
  } else {
    const d = Math.min(90, Math.max(1, Number(q.days) || 14));
    to = now;
    from = new Date(now.getTime() - d * DAY);
  }
  if (to.getTime() - from.getTime() > MAX) from = new Date(to.getTime() - MAX);
  if (to.getTime() - from.getTime() < HOUR) to = new Date(from.getTime() + HOUR);
  const span = to.getTime() - from.getTime();
  const hourly = span <= 2 * DAY;
  return { from, to, hourly, bucketMs: hourly ? HOUR : DAY, days: Math.max(1, Math.round(span / DAY)) };
}

/** Empty chart buckets from `from` to `to`, each labelled by its start time (ISO). */
export function trafficBuckets(p: TrafficPeriod): { date: string; pageviews: number; visitors: number; signups: number }[] {
  const out: { date: string; pageviews: number; visitors: number; signups: number }[] = [];
  const n = Math.ceil((p.to.getTime() - p.from.getTime()) / p.bucketMs);
  for (let i = 0; i < n; i++) out.push({ date: new Date(p.from.getTime() + i * p.bucketMs).toISOString(), pageviews: 0, visitors: 0, signups: 0 });
  return out;
}
