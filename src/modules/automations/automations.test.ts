import { beforeEach, describe, expect, it, vi } from "vitest";

const count = vi.fn();
vi.mock("../../lib/prisma", () => ({ prisma: { socialAccount: { count: (...a: any[]) => count(...a) } } }));
vi.mock("../../lib/safeFetch", async (orig) => {
  const real: any = await orig();
  // Pretend DNS: only feeds.example.com is public.
  return {
    ...real,
    assertPublicDestination: (u: string) =>
      real.assertPublicDestination(u, { resolve: async (h: string) => (h === "feeds.example.com" ? ["93.184.216.34"] : ["10.0.0.9"]) }),
  };
});

import { checkConfig } from "./automations.routes";

describe("automation settings", () => {
  beforeEach(() => count.mockReset());

  it("accepts this workspace's accounts and a public feed", async () => {
    count.mockResolvedValue(2);
    const cfg = await checkConfig("ws1", { accountIds: ["a1", "a2", "a2"], feedUrl: "https://feeds.example.com/rss" });
    expect(cfg.accountIds).toEqual(["a1", "a2"]);
    expect(count).toHaveBeenCalledWith({ where: { id: { in: ["a1", "a2"] }, workspaceId: "ws1" } });
  });

  it("refuses accounts that belong to another workspace", async () => {
    count.mockResolvedValue(1);
    await expect(checkConfig("ws1", { accountIds: ["mine", "someone-elses"] })).rejects.toMatchObject({ status: 400 });
  });

  it("refuses a feed on a private address", async () => {
    count.mockResolvedValue(0);
    await expect(checkConfig("ws1", { feedUrl: "http://169.254.169.254/latest/meta-data/" })).rejects.toMatchObject({ status: 400 });
    await expect(checkConfig("ws1", { feedUrl: "https://intranet.example.com/feed" })).rejects.toMatchObject({ status: 400 });
  });

  it("refuses settings that aren't an object", async () => {
    await expect(checkConfig("ws1", [])).rejects.toMatchObject({ status: 400 });
    await expect(checkConfig("ws1", { accountIds: "a1" })).rejects.toMatchObject({ status: 400 });
  });
});
