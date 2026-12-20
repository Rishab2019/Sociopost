import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { comingSoonMessage, platformStatus } from "./platformStatus";

function clear() {
  for (const k of Object.keys(process.env)) if (k.startsWith("OAUTH_") || k === "META_ENABLED") delete process.env[k];
}

describe("platformStatus", () => {
  beforeEach(clear);
  afterEach(clear);

  it("shows networks connected with the customer's own key as ready", () => {
    expect(platformStatus("bs")).toEqual({ connect: "manual", ready: true, comingSoon: false, soonReason: null });
    expect(platformStatus("tw").ready).toBe(true);
  });

  it("shows Meta's networks as coming soon, waiting on Meta, even with keys", () => {
    process.env.OAUTH_META_CLIENT_ID = "id";
    process.env.OAUTH_META_CLIENT_SECRET = "secret";
    for (const k of ["fb", "ig", "th"]) {
      expect(platformStatus(k)).toEqual({ connect: "oauth", ready: false, comingSoon: true, soonReason: "meta_review" });
    }
    expect(comingSoonMessage("fb", "Facebook")).toBe("Facebook is coming soon. It switches on once Meta approves SocioPost.");
    process.env.META_ENABLED = "true";
    expect(platformStatus("fb").ready).toBe(true);
  });

  it("shows a sign-in network without keys as coming soon, and ready once they're set", () => {
    expect(platformStatus("pi")).toEqual({ connect: "oauth", ready: false, comingSoon: true, soonReason: "keys" });
    process.env.OAUTH_PI_CLIENT_ID = "pi-id";
    process.env.OAUTH_PI_CLIENT_SECRET = "pi-secret";
    expect(platformStatus("pi")).toEqual({ connect: "oauth", ready: true, comingSoon: false, soonReason: null });
  });

  it("leaves networks with no posting API out of coming soon", () => {
    expect(platformStatus("gb")).toEqual({ connect: "assisted", ready: false, comingSoon: false, soonReason: null });
  });

  it("shows Snapchat and Blogger as coming soon until their keys are set", () => {
    expect(platformStatus("sn")).toEqual({ connect: "oauth", ready: false, comingSoon: true, soonReason: "keys" });
    expect(platformStatus("bg").comingSoon).toBe(true);
    process.env.OAUTH_SN_CLIENT_ID = "snap-id";
    process.env.OAUTH_SN_CLIENT_SECRET = "snap-secret";
    expect(platformStatus("sn").ready).toBe(true);
  });

  it("lets the new token and webhook networks connect today", () => {
    for (const k of ["mk", "sl", "mx", "mm", "mt", "gh", "dv", "hn", "wf"]) expect(platformStatus(k).ready).toBe(true);
  });
});
