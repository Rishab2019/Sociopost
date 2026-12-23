import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildAuthorizeUrl, getProviderConfig, hasKeys, isConfigured, isPlaceholder, pausedReason, PROVIDERS, redirectUri, tokenRequest } from "./providers";

function clearOAuthEnv() {
  for (const k of Object.keys(process.env)) if (k.startsWith("OAUTH_")) delete process.env[k];
}

describe("oauth providers", () => {
  beforeEach(() => {
    clearOAuthEnv();
    process.env.APP_URL = "https://sociopostai.com/";
  });
  afterEach(() => {
    clearOAuthEnv();
    vi.unstubAllGlobals();
  });

  it("covers every sign-in network", () => {
    expect(Object.keys(PROVIDERS).sort()).toEqual(["bg", "fb", "ig", "li", "pi", "rd", "sn", "th", "tk", "tu", "tw", "vk", "yt"]);
  });

  it("is not configured until both keys are set (VK needs only the id)", () => {
    expect(isConfigured("tw")).toBe(false);
    process.env.OAUTH_TW_CLIENT_ID = "id";
    expect(isConfigured("tw")).toBe(false);
    process.env.OAUTH_TW_CLIENT_SECRET = "secret";
    expect(isConfigured("tw")).toBe(true);
    process.env.OAUTH_VK_CLIENT_ID = "123";
    expect(isConfigured("vk")).toBe(true);
  });

  it("lets Facebook and Instagram share one Meta app, and YouTube reads the shared Google app", () => {
    process.env.OAUTH_META_CLIENT_ID = "meta-id";
    process.env.OAUTH_META_CLIENT_SECRET = "meta-secret";
    process.env.OAUTH_GOOGLE_CLIENT_ID = "g-id";
    process.env.OAUTH_GOOGLE_CLIENT_SECRET = "g-secret";
    expect(getProviderConfig("fb")?.clientId).toBe("meta-id");
    expect(getProviderConfig("ig")?.clientId).toBe("meta-id");
    expect(getProviderConfig("yt")?.clientId).toBe("g-id");
    expect(getProviderConfig("yt")?.clientSecret).toBe("g-secret");
    process.env.OAUTH_IG_CLIENT_ID = "ig-own";
    expect(getProviderConfig("ig")?.clientId).toBe("ig-own"); // specific wins
  });

  it("treats placeholder values left in the host's settings as not set", () => {
    for (const v of ["paste-value-here", "PASTE_VALUE_HERE", "<your client id>", "changeme", "xxx", "TODO", "  ", "your-client-secret"]) expect(isPlaceholder(v)).toBe(true);
    for (const v of ["2101588960558224", "86abcdEF-secret_value9", "a1b2c3"]) expect(isPlaceholder(v)).toBe(false);
    process.env.OAUTH_TU_CLIENT_ID = "paste-value-here";
    process.env.OAUTH_TU_CLIENT_SECRET = "paste-value-here";
    expect(isConfigured("tu")).toBe(false);
    process.env.OAUTH_TU_CLIENT_ID = "real-consumer-key";
    expect(isConfigured("tu")).toBe(false); // secret still a placeholder
    process.env.OAUTH_TU_CLIENT_SECRET = "real-consumer-secret";
    expect(isConfigured("tu")).toBe(true);
  });

  it("holds Facebook, Instagram and Threads back until META_ENABLED=true, even with keys set", () => {
    const prev = process.env.META_ENABLED;
    try {
      delete process.env.META_ENABLED;
      process.env.OAUTH_META_CLIENT_ID = "meta-id";
      process.env.OAUTH_META_CLIENT_SECRET = "meta-secret";
      process.env.OAUTH_TH_CLIENT_ID = "th-id";
      process.env.OAUTH_TH_CLIENT_SECRET = "th-secret";
      for (const k of ["fb", "ig", "th"]) {
        expect(hasKeys(k)).toBe(true);
        expect(pausedReason(k)).toBe("meta_review");
        expect(isConfigured(k)).toBe(false);
      }
      expect(pausedReason("li")).toBeNull();
      process.env.META_ENABLED = "true";
      for (const k of ["fb", "ig", "th"]) expect(isConfigured(k)).toBe(true);
    } finally {
      if (prev === undefined) delete process.env.META_ENABLED;
      else process.env.META_ENABLED = prev;
    }
  });

  it("lets YouTube reuse the Sign in with Google client", () => {
    process.env.GOOGLE_SIGNIN_CLIENT_ID = "signin-id";
    process.env.GOOGLE_SIGNIN_CLIENT_SECRET = "signin-secret";
    try {
      expect(isConfigured("yt")).toBe(true);
      expect(getProviderConfig("yt")?.clientId).toBe("signin-id");
      process.env.OAUTH_GOOGLE_CLIENT_ID = "g-id";
      process.env.OAUTH_GOOGLE_CLIENT_SECRET = "g-secret";
      expect(getProviderConfig("yt")?.clientId).toBe("g-id"); // a YouTube-specific app wins
    } finally {
      delete process.env.GOOGLE_SIGNIN_CLIENT_ID;
      delete process.env.GOOGLE_SIGNIN_CLIENT_SECRET;
    }
  });

  it("builds the callback on the app's own address", () => {
    expect(redirectUri("li")).toBe("https://sociopostai.com/api/oauth/li/callback");
  });

  it("sends PKCE for X and TikTok's client_key", () => {
    process.env.OAUTH_TW_CLIENT_ID = "tw";
    process.env.OAUTH_TW_CLIENT_SECRET = "s";
    const tw = new URL(buildAuthorizeUrl("tw", getProviderConfig("tw")!, "st", "challenge"));
    expect(tw.searchParams.get("code_challenge")).toBe("challenge");
    expect(tw.searchParams.get("code_challenge_method")).toBe("S256");
    expect(tw.searchParams.get("scope")).toContain("tweet.write");

    process.env.OAUTH_TK_CLIENT_ID = "tk";
    process.env.OAUTH_TK_CLIENT_SECRET = "s";
    const tk = new URL(buildAuthorizeUrl("tk", getProviderConfig("tk")!, "st"));
    expect(tk.searchParams.get("client_key")).toBe("tk");
    expect(tk.searchParams.get("client_id")).toBeNull();
  });

  it("asks Google for an offline token so posting keeps working", () => {
    process.env.OAUTH_GOOGLE_CLIENT_ID = "g";
    process.env.OAUTH_GOOGLE_CLIENT_SECRET = "s";
    const u = new URL(buildAuthorizeUrl("yt", getProviderConfig("yt")!, "st"));
    expect(u.searchParams.get("access_type")).toBe("offline");
  });

  it("puts client credentials in a Basic header or the body, as each network expects", async () => {
    const calls: any[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: any) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ access_token: "a" }), { status: 200 });
    }));
    process.env.OAUTH_PI_CLIENT_ID = "pid";
    process.env.OAUTH_PI_CLIENT_SECRET = "psec";
    await tokenRequest(getProviderConfig("pi")!, { grant_type: "authorization_code", code: "c" });
    expect(calls[0].init.headers.Authorization).toBe(`Basic ${Buffer.from("pid:psec").toString("base64")}`);
    expect(String(calls[0].init.body)).not.toContain("client_secret");

    process.env.OAUTH_LI_CLIENT_ID = "lid";
    process.env.OAUTH_LI_CLIENT_SECRET = "lsec";
    await tokenRequest(getProviderConfig("li")!, { grant_type: "authorization_code", code: "c" });
    expect(calls[1].init.headers.Authorization).toBeUndefined();
    expect(String(calls[1].init.body)).toContain("client_secret=lsec");
  });

  it("throws the network's reason when the exchange fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "invalid_grant", error_description: "bad code" }), { status: 400 })));
    process.env.OAUTH_LI_CLIENT_ID = "lid";
    process.env.OAUTH_LI_CLIENT_SECRET = "lsec";
    await expect(tokenRequest(getProviderConfig("li")!, { code: "x" })).rejects.toThrow(/bad code|invalid_grant/);
  });
});

describe("network sign-in addresses follow each network's current docs", () => {
  it("uses a supported Meta Graph version, threads.com and id.vk.ru", () => {
    expect(PROVIDERS.fb.authUrl).toBe("https://www.facebook.com/v26.0/dialog/oauth");
    expect(PROVIDERS.ig.tokenUrl).toBe("https://graph.facebook.com/v26.0/oauth/access_token");
    expect(PROVIDERS.th.authUrl).toBe("https://threads.com/oauth/authorize");
    expect(PROVIDERS.th.tokenUrl).toBe("https://graph.threads.com/oauth/access_token");
    expect(PROVIDERS.vk.authUrl).toBe("https://id.vk.ru/authorize");
    expect(PROVIDERS.vk.tokenUrl).toBe("https://id.vk.ru/oauth2/auth");
  });
});
