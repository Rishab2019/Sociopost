import { DEFAULT_RELAYS, parseSecretKey, publishToRelays, signNote } from "../../../lib/nostr";
import { fail } from "./media";
import { PlatformAdapter, PublishInput, PublishResult } from "./types";

// Nostr: an open network of relays. accessToken = the customer's own secret key
// (nsec), stored encrypted. We sign a text note and send it to several popular relays;
// it counts as posted when at least one relay accepts it. meta.relays can override them.
// Text only: our media links expire after an hour, and Nostr posts are permanent.
export const NostrAdapter: PlatformAdapter = {
  key: "ns",
  async publish(input: PublishInput): Promise<PublishResult> {
    const secret = parseSecretKey(input.accessToken);
    if (!secret) return fail("Nostr key is not valid. Reconnect Nostr with your nsec key.");
    const relays = Array.isArray(input.meta?.relays) && input.meta!.relays.length ? (input.meta!.relays as string[]) : DEFAULT_RELAYS;
    const event = signNote(secret, input.text);
    const { accepted, errors } = await publishToRelays(event, relays);
    if (!accepted.length) return fail(`No Nostr relay accepted the post (${errors.join("; ")})`);
    return { ok: true, externalPostId: event.id };
  },
};
