import { describe, expect, it } from "vitest";
import {
  STATE_COOKIE,
  buildGoogleAuthUrl,
  clearStateCookie,
  googleRedirectUri,
  googleSignInConfig,
  pkceChallenge,
  readCookie,
  readIdToken,
  sameValue,
  stateCookie,
} from "./google";

const CLIENT = "123-abc.apps.googleusercontent.com";

function idToken(claims: Record<string, unknown>): string {
  const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${enc({ alg: "RS256" })}.${enc(claims)}.sig`;
}

const good = {
  iss: "https://accounts.google.com",
  aud: CLIENT,
  sub: "1099",
  email: "Swati@Example.com",
  email_verified: true,
  name: "Swati",
  exp: Math.floor(Date.now() / 1000) + 3600,
};

describe("googleSignInConfig", () => {
  it("is off with nothing set", () => {
    expect(googleSignInConfig({})).toBeNull();
  });
  it("prefers the sign-in pair", () => {
    expect(
      googleSignInConfig({
        GOOGLE_SIGNIN_CLIENT_ID: "a",
        GOOGLE_SIGNIN_CLIENT_SECRET: "b",
        OAUTH_GOOGLE_CLIENT_ID: "c",
        OAUTH_GOOGLE_CLIENT_SECRET: "d",
      }),
    ).toEqual({ clientId: "a", clientSecret: "b" });
  });
  it("falls back to the YouTube / Business client", () => {
    expect(googleSignInConfig({ OAUTH_GOOGLE_CLIENT_ID: "c", OAUTH_GOOGLE_CLIENT_SECRET: "d" })).toEqual({ clientId: "c", clientSecret: "d" });
  });
  it("never mixes an id from one client with another's secret", () => {
    expect(googleSignInConfig({ GOOGLE_SIGNIN_CLIENT_ID: "a", OAUTH_GOOGLE_CLIENT_SECRET: "d" })).toBeNull();
  });
});

describe("authorize URL", () => {
  it("asks for basic profile with PKCE and our callback", () => {
    const url = new URL(buildGoogleAuthUrl(CLIENT, googleRedirectUri("https://sociopostai.com/"), "st", pkceChallenge("v")));
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("redirect_uri")).toBe("https://sociopostai.com/api/auth/google/callback");
    expect(url.searchParams.get("scope")).toBe("openid email profile");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe("st");
  });
});

describe("state cookie", () => {
  it("round-trips and is HttpOnly + Lax", () => {
    const c = stateCookie("abc", true);
    expect(c).toContain("HttpOnly");
    expect(c).toContain("SameSite=Lax");
    expect(c).toContain("Secure");
    expect(readCookie(`x=1; ${c.split(";")[0]}; y=2`, STATE_COOKIE)).toBe("abc");
    expect(clearStateCookie(false)).toContain("Max-Age=0");
    expect(readCookie(undefined, STATE_COOKIE)).toBeNull();
  });
  it("compares values safely", () => {
    expect(sameValue("abc", "abc")).toBe(true);
    expect(sameValue("abc", "abd")).toBe(false);
    expect(sameValue("abc", "abcd")).toBe(false);
  });
});

describe("readIdToken", () => {
  it("reads a valid token and lowercases the email", () => {
    expect(readIdToken(idToken(good), CLIENT)).toEqual({ sub: "1099", email: "swati@example.com", emailVerified: true, name: "Swati" });
  });
  it("rejects another app's token", () => {
    expect(() => readIdToken(idToken({ ...good, aud: "other" }), CLIENT)).toThrow(/audience/);
  });
  it("rejects a foreign issuer", () => {
    expect(() => readIdToken(idToken({ ...good, iss: "https://evil.example" }), CLIENT)).toThrow(/issuer/);
  });
  it("rejects an expired token", () => {
    expect(() => readIdToken(idToken({ ...good, exp: 1 }), CLIENT)).toThrow(/expired/);
  });
  it("reports an unverified email", () => {
    expect(readIdToken(idToken({ ...good, email_verified: false }), CLIENT).emailVerified).toBe(false);
  });
  it("rejects garbage", () => {
    expect(() => readIdToken("nope", CLIENT)).toThrow();
  });
});
