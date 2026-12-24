import { describe, it, expect } from "vitest";
import { activeUsersIn, dailyActive, describeDevice, funnelSteps, retentionTable, weekStart } from "./userAnalyticsMath";

const D = (s: string) => new Date(s + "T12:00:00Z");

describe("user analytics helpers", () => {
  it("names the device, system and browser", () => {
    expect(describeDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1")).toEqual({ device: "Mobile", browser: "Safari", os: "iOS" });
    expect(describeDevice("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0")).toEqual({ device: "Desktop", browser: "Edge", os: "Windows" });
    expect(describeDevice(null).device).toBe("Unknown");
  });

  it("works out funnel conversion from step to step", () => {
    const s = funnelSteps([
      { key: "a", label: "A", count: 200 },
      { key: "b", label: "B", count: 50 },
      { key: "c", label: "C", count: 10 },
      { key: "d", label: "D", count: 0 },
    ]);
    expect(s.map((x) => x.fromPrev)).toEqual([100, 25, 20, 0]);
    expect(s.map((x) => x.fromFirst)).toEqual([100, 25, 5, 0]);
    expect(funnelSteps([{ key: "a", label: "A", count: 0 }, { key: "b", label: "B", count: 0 }])[1].fromPrev).toBe(0);
  });

  it("starts weeks on Monday", () => {
    expect(weekStart(D("2026-12-23")).toISOString().slice(0, 10)).toBe("2026-12-21");
    expect(weekStart(D("2026-12-21")).toISOString().slice(0, 10)).toBe("2026-12-21");
    expect(weekStart(D("2026-12-27")).toISOString().slice(0, 10)).toBe("2026-12-21");
  });

  it("builds weekly returning-user cohorts", () => {
    const now = D("2026-12-23");
    const users = [
      { id: "u1", createdAt: D("2026-12-08") },
      { id: "u2", createdAt: D("2026-12-09") },
      { id: "u3", createdAt: D("2026-12-22") },
    ];
    const activity = [
      { userId: "u1", at: D("2026-12-15") }, // week 1
      { userId: "u1", at: D("2026-12-22") }, // week 2
      { userId: "u2", at: D("2026-12-16") }, // week 1
      { userId: "u2", at: D("2026-12-09") }, // same week, not counted
      { userId: "zz", at: D("2026-12-16") }, // unknown user
    ];
    const rows = retentionTable(users, activity, now, 3, 3);
    expect(rows.map((r) => r.week)).toEqual(["2026-12-07", "2026-12-14", "2026-12-21"]);
    expect(rows[0]).toEqual({ week: "2026-12-07", users: 2, weeks: [100, 50, null] });
    expect(rows[1]).toEqual({ week: "2026-12-14", users: 0, weeks: [0, null, null] });
    expect(rows[2]).toEqual({ week: "2026-12-21", users: 1, weeks: [null, null, null] });
  });

  it("counts active users per day and per period", () => {
    const now = new Date("2026-12-23T18:00:00Z");
    const act = [
      { userId: "a", at: new Date("2026-12-23T00:00:00Z") },
      { userId: "b", at: new Date("2026-12-20T00:00:00Z") },
      { userId: "a", at: new Date("2026-12-01T00:00:00Z") },
    ];
    expect(activeUsersIn(act, now, 1)).toBe(1);
    expect(activeUsersIn(act, now, 7)).toBe(2);
    const daily = dailyActive(act, now, 7);
    expect(daily).toHaveLength(7);
    expect(daily[6]).toEqual({ date: "2026-12-23", users: 1 });
    expect(daily[3]).toEqual({ date: "2026-12-20", users: 1 });
  });
});

import { trafficBuckets, trafficPeriod } from "./userAnalyticsMath";
describe("traffic period", () => {
  const now = new Date("2026-12-24T18:30:00Z");
  it("covers one day in the admin's time zone, hour by hour", () => {
    // Dec 24 in India (UTC+5:30)
    const p = trafficPeriod({ from: "2026-12-23T18:30:00.000Z", to: "2026-12-24T18:30:00.000Z" }, now);
    expect(p.hourly).toBe(true);
    const b = trafficBuckets(p);
    expect(b).toHaveLength(24);
    expect(b[0].date).toBe("2026-12-23T18:30:00.000Z");
    expect(b[23].date).toBe("2026-12-24T17:30:00.000Z");
  });
  it("covers the last 24 hours", () => {
    const p = trafficPeriod({ hours: "24" }, now);
    expect(p.to).toEqual(now);
    expect(p.from.toISOString()).toBe("2026-12-23T18:30:00.000Z");
    expect(p.hourly).toBe(true);
    expect(trafficBuckets(p)).toHaveLength(24);
  });
  it("keeps days by day and limits the span", () => {
    const p = trafficPeriod({ days: "14" }, now);
    expect(p.hourly).toBe(false);
    expect(p.days).toBe(14);
    expect(trafficBuckets(p)).toHaveLength(14);
    expect(trafficPeriod({ days: "500" }, now).days).toBe(90);
    expect(trafficPeriod({}, now).days).toBe(14);
    expect(trafficPeriod({ from: "2020-01-01T00:00:00Z", to: "2026-12-24T00:00:00Z" }, now).days).toBe(92);
    expect(trafficPeriod({ from: "nonsense" }, now).days).toBe(14);
    // no `to`: one day from `from`
    expect(trafficBuckets(trafficPeriod({ from: "2026-12-20T00:00:00Z" }, now))).toHaveLength(24);
  });
});
