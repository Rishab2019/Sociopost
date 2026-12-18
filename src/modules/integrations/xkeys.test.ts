import { afterEach, describe, expect, it, vi } from "vitest";
import { oauth1Header, parseXKeys, xAuth } from "./adapters/xkeys";
import { TwitterAdapter } from "./adapters/twitter";
import { verifyManual } from "./verify";

// X's own worked example of an OAuth 1.0a signature ("Creating a signature").
const keys = {
  apiKey: "xvz1evFS4wEEPTGEFPHBog",
  apiSecret: "kAcSOqF21Fu85e7zjz7ZN2U4ZRhfV3WpwPAoE3Z7kBw",
  accessToken: "370773112-GmHxMAgYyLbNEtIKZeRNFsMKPR9EyMZeS9weJAEb",
  accessSecret: "LswwdoUaIvS8ltyTt5jkRh4J50vUPVVHtR2YPi5kE",
};
const stored = JSON.stringify(keys);
afterEach(() => vi.unstubAllGlobals());

describe("X with the customer's own keys", () => {
  it("signs requests exactly like X's documented example", () => {
    const h = oauth1Header(
      "POST",
      "https://api.twitter.com/1.1/statuses/update.json?include_entities=true",
      keys,
      { status: "Hello Ladies + Gentlemen, a signed OAuth request!" },
      { nonce: "kYjzVBB8Y0ZFabxSWbWovY3uYSQ2pTgmZeNu2VS4cg", timestamp: "1318622958" },
    );
    expect(h).toContain(`oauth_signature="${encodeURIComponent("hCtSmYh+iHYCEqBWrE7C7hYmtUk=")}"`);
  });

  it("reads stored keys and falls back to a sign-in token", () => {
    expect(parseXKeys(stored)?.apiKey).toBe(keys.apiKey);
    expect(parseXKeys(JSON.stringify({ ...keys, accessSecret: "" }))).toBeNull();
    expect(xAuth("plain-oauth2-token", "POST", "https://api.x.com/2/tweets")).toBe("Bearer plain-oauth2-token");
    expect(xAuth(stored, "POST", "https://api.x.com/2/tweets")).toMatch(/^OAuth oauth_consumer_key=/);
  });

  it("posts with OAuth 1.0a when the account holds own keys", async () => {
    const seen: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: any) => {
      seen.push(init.headers.Authorization);
      return new Response(JSON.stringify({ data: { id: "123" } }), { status: 201 });
    }));
    const r = await TwitterAdapter.publish({ accessToken: stored, text: "hello" } as any);
    expect(r).toEqual({ ok: true, externalPostId: "123" });
    expect(seen[0]).toMatch(/^OAuth /);
  });

  it("checks the keys with X and saves the real handle", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: { id: "42", username: "acme", name: "Acme" } }), { status: 200 })));
    await expect(verifyManual("tw", { accessToken: stored })).resolves.toEqual({ externalId: "42", handle: "@acme", displayName: "Acme" });
  });

  it("refuses keys X rejects, and incomplete keys", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));
    await expect(verifyManual("tw", { accessToken: stored })).rejects.toThrow(/didn't accept/);
    await expect(verifyManual("tw", { accessToken: "{}" })).rejects.toThrow(/all four/);
  });
});
