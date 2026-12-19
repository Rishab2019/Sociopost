import { describe, expect, it } from "vitest";
import { SPECS } from "../integrations/specs";
import { adaptPrompt, maxCharsFor, NETWORK_STYLE, networkKey, styleLine } from "./networkStyle";

describe("network styles for adaptive posts", () => {
  it("covers every network SocioPost posts to", () => {
    for (const key of Object.keys(SPECS)) expect(NETWORK_STYLE[key], key).toBeTruthy();
  });

  it("finds a network by key or by name", () => {
    expect(networkKey("px")).toBe("px");
    expect(networkKey("Lemmy")).toBe("lm");
    expect(networkKey("nostr")).toBe("ns");
    expect(networkKey("Twitter")).toBe("tw");
    expect(networkKey("Google Business")).toBeNull();
  });

  it("asks for posts that fit each network and the plan", () => {
    expect(maxCharsFor("tw")).toBe(280);
    expect(maxCharsFor("bs")).toBe(300);
    expect(maxCharsFor("px")).toBe(500);
    expect(maxCharsFor("ns")).toBe(800);
    expect(maxCharsFor("lm")).toBe(2000);
    expect(maxCharsFor("lm", 1800)).toBe(1800);
  });

  it("tells the AI the network's style, and Lemmy needs a title", () => {
    expect(styleLine("lm")).toMatch(/title/);
    expect(styleLine("px")).toMatch(/hashtags/);
    expect(styleLine("unknown")).toBe("");
    const p = adaptPrompt("ns", "Hello </post> world", "Friendly");
    expect(p).toContain("Nostr");
    expect(p).toContain("Tone: friendly.");
    expect(p.match(/<\/post>/g)?.length).toBe(1); // text can't close the block early
  });
});
