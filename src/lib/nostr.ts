// Minimal Nostr helpers: key decoding (nsec/npub, NIP-19), event signing (NIP-01)
// and publishing to relays over WebSocket. The private key never leaves the server:
// it is stored encrypted like every other credential and only used to sign.
import { schnorr } from "@noble/curves/secp256k1";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils";
import WebSocket from "ws";

const CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];

function polymod(values: number[]): number {
  let chk = 1;
  for (const v of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >> i) & 1) chk ^= GEN[i];
  }
  return chk;
}
const hrpExpand = (hrp: string) => [...[...hrp].map((c) => c.charCodeAt(0) >> 5), 0, ...[...hrp].map((c) => c.charCodeAt(0) & 31)];

function convertBits(data: number[], from: number, to: number, pad: boolean): number[] | null {
  let acc = 0;
  let bits = 0;
  const out: number[] = [];
  const max = (1 << to) - 1;
  for (const v of data) {
    acc = (acc << from) | v;
    bits += from;
    while (bits >= to) {
      bits -= to;
      out.push((acc >> bits) & max);
    }
  }
  if (pad && bits > 0) out.push((acc << (to - bits)) & max);
  else if (!pad && (bits >= from || ((acc << (to - bits)) & max))) return null;
  return out;
}

export function bech32Encode(hrp: string, bytes: Uint8Array): string {
  const data = convertBits([...bytes], 8, 5, true)!;
  const mod = polymod([...hrpExpand(hrp), ...data, 0, 0, 0, 0, 0, 0]) ^ 1;
  const checksum = Array.from({ length: 6 }, (_, i) => (mod >> (5 * (5 - i))) & 31);
  return `${hrp}1${[...data, ...checksum].map((d) => CHARSET[d]).join("")}`;
}

export function bech32Decode(str: string): { hrp: string; bytes: Uint8Array } | null {
  const s = str.toLowerCase();
  const pos = s.lastIndexOf("1");
  if (pos < 1 || pos + 7 > s.length) return null;
  const hrp = s.slice(0, pos);
  const data: number[] = [];
  for (const c of s.slice(pos + 1)) {
    const d = CHARSET.indexOf(c);
    if (d < 0) return null;
    data.push(d);
  }
  if (polymod([...hrpExpand(hrp), ...data]) !== 1) return null;
  const bytes = convertBits(data.slice(0, -6), 5, 8, false);
  return bytes ? { hrp, bytes: Uint8Array.from(bytes) } : null;
}

/** Accept an nsec1… key or 64 hex characters; returns the 32-byte secret or null. */
export function parseSecretKey(input: string): Uint8Array | null {
  const t = input.trim();
  if (/^[0-9a-f]{64}$/i.test(t)) return hexToBytes(t.toLowerCase());
  const d = bech32Decode(t);
  if (!d || d.hrp !== "nsec" || d.bytes.length !== 32) return null;
  return d.bytes;
}

export function publicKeyHex(secret: Uint8Array): string {
  return bytesToHex(schnorr.getPublicKey(secret));
}

export const npubOf = (pubHex: string) => bech32Encode("npub", hexToBytes(pubHex));

export interface NostrEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: string[][];
  content: string;
  sig: string;
}

/** Build and sign a kind-1 text note. Hashtags become "t" tags so they're searchable. */
export function signNote(secret: Uint8Array, content: string, createdAt = Math.floor(Date.now() / 1000)): NostrEvent {
  const pubkey = publicKeyHex(secret);
  const tags = [...new Set([...content.matchAll(/(^|\s)#([\p{L}\p{N}_]{1,64})/gu)].map((m) => m[2].toLowerCase()))].map((t) => ["t", t]);
  const serialized = JSON.stringify([0, pubkey, createdAt, 1, tags, content]);
  const id = bytesToHex(sha256(new TextEncoder().encode(serialized)));
  const sig = bytesToHex(schnorr.sign(id, secret));
  return { id, pubkey, created_at: createdAt, kind: 1, tags, content, sig };
}

export function verifyEvent(e: NostrEvent): boolean {
  const serialized = JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]);
  const id = bytesToHex(sha256(new TextEncoder().encode(serialized)));
  return id === e.id && schnorr.verify(e.sig, e.id, e.pubkey);
}

export const DEFAULT_RELAYS = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net", "wss://relay.nostr.band"];

/** Send an event to one relay and wait for its OK. Resolves to an error message or null. */
function sendToRelay(url: string, event: NostrEvent, timeoutMs: number): Promise<string | null> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (err: string | null, ws?: WebSocket) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        ws?.close();
      } catch {
        /* already closed */
      }
      resolve(err);
    };
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch (e: any) {
      return resolve(e?.message ?? "connect failed");
    }
    const timer = setTimeout(() => finish("timed out", ws), timeoutMs);
    ws.on("open", () => ws.send(JSON.stringify(["EVENT", event])));
    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg[0] === "OK" && msg[1] === event.id) finish(msg[2] ? null : String(msg[3] || "rejected"), ws);
      } catch {
        /* ignore other frames */
      }
    });
    ws.on("error", (e) => finish(e.message || "connection error", ws));
    ws.on("close", () => finish("closed before confirming", ws));
  });
}

/** Publish to every relay; succeed if at least one accepts it. */
export async function publishToRelays(event: NostrEvent, relays = DEFAULT_RELAYS, timeoutMs = 8000): Promise<{ accepted: string[]; errors: string[] }> {
  const results = await Promise.all(relays.map(async (r) => ({ r, err: await sendToRelay(r, event, timeoutMs) })));
  return {
    accepted: results.filter((x) => !x.err).map((x) => x.r),
    errors: results.filter((x) => x.err).map((x) => `${x.r.replace("wss://", "")}: ${x.err}`),
  };
}
