import { describe, expect, it } from "vitest";
import { bech32Decode, bech32Encode, npubOf, parseSecretKey, publicKeyHex, signNote, verifyEvent } from "./nostr";

// NIP-19 test vector: this private key and its npub are from the spec.
const HEX = "67dea2ed018072d675f5415ecfaed7d2597555e202d85b3d65ea4e58d2d92ffa";
const NSEC = "nsec1vl029mgpspedva04g90vltkh6fvh240zqtv9k0t9af8935ke9laqsnlfe5";
const NPUB = "npub10elfcs4fr0l0r8af98jlmgdh9c8tcxjvz9qkw038js35mp4dma8qzvjptg";
const PUB = "7e7e9c42a91bfef19fa929e5fda1b72e0ebc1a4c1141673e2794234d86addf4e";

describe("Nostr keys", () => {
  it("reads an nsec or hex secret and derives the npub", () => {
    expect(parseSecretKey(NSEC)).toEqual(parseSecretKey(HEX));
    expect(publicKeyHex(parseSecretKey(NSEC)!)).toBe(PUB);
    expect(npubOf(PUB)).toBe(NPUB);
  });
  it("rejects anything that isn't a secret key", () => {
    expect(parseSecretKey(NPUB)).toBeNull();
    expect(parseSecretKey("nsec1notakey")).toBeNull();
    expect(parseSecretKey("hello")).toBeNull();
  });
  it("round-trips bech32", () => {
    const d = bech32Decode(bech32Encode("npub", Uint8Array.from(Buffer.from(PUB, "hex"))))!;
    expect(Buffer.from(d.bytes).toString("hex")).toBe(PUB);
  });
});

describe("Nostr notes", () => {
  it("signs a valid kind-1 note with hashtag tags", () => {
    const e = signNote(parseSecretKey(HEX)!, "Launch day #SocioPost #launch", 1_700_000_000);
    expect(e.kind).toBe(1);
    expect(e.pubkey).toBe(PUB);
    expect(e.tags).toEqual([["t", "sociopost"], ["t", "launch"]]);
    expect(verifyEvent(e)).toBe(true);
    expect(verifyEvent({ ...e, content: "changed" })).toBe(false);
  });
});
