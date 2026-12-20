import { describe, expect, it } from "vitest";
import { evergreenDays, evergreenDue, feedPostText, newFeedItems, nextEvergreen } from "./automationRules";

const items = [{ link: "c", title: "C" }, { link: "b", title: "B" }, { link: "a", title: "A" }]; // newest first, like feeds
describe("feed automations", () => {
  it("only remembers what's already in the feed the first time", () => {
    const r = newFeedItems(items, undefined);
    expect(r.post).toEqual([]);
    expect(r.seen).toEqual(["c", "b", "a"]);
  });
  it("posts new items, oldest first, at most three a run", () => {
    const feed = [{ link: "f" }, { link: "e" }, { link: "d" }, { link: "x" }, ...items];
    const r = newFeedItems(feed, ["c", "b", "a"]);
    expect(r.post.map((i) => i.link)).toEqual(["d", "e", "f"]);
    expect(r.seen).toContain("f");
    expect(newFeedItems(feed, r.seen).post.map((i) => i.link)).toEqual(["x"]);
  });
  it("writes title then link", () => {
    expect(feedPostText({ title: " Hello ", link: "https://x.co/1" })).toBe("Hello\n\nhttps://x.co/1");
  });
});
describe("evergreen automations", () => {
  it("keeps the interval within 1 to 60 days", () => {
    expect(evergreenDays(undefined)).toBe(7);
    expect(evergreenDays(0)).toBe(1);
    expect(evergreenDays(400)).toBe(60);
  });
  it("waits the interval between re-shares", () => {
    const now = Date.parse("2026-12-20T00:00:00Z");
    expect(evergreenDue(undefined, 7, now)).toBe(true);
    expect(evergreenDue("2026-12-15T00:00:00Z", 7, now)).toBe(false);
    expect(evergreenDue("2026-12-13T00:00:00Z", 7, now)).toBe(true);
  });
  it("rotates through published posts before repeating", () => {
    let s: string[] | undefined;
    const picks: (string | null)[] = [];
    for (let i = 0; i < 4; i++) { const r = nextEvergreen(["p1", "p2", "p3"], s); picks.push(r.id); s = r.reshared; }
    expect(picks).toEqual(["p1", "p2", "p3", "p1"]);
    expect(nextEvergreen([], undefined).id).toBeNull();
  });
});
