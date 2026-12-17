// Reject a save that would exceed either cap, with a 402 the client turns into
// the upgrade flow. `incomingBytes` is the asset about to be kept.
export function checkLibraryRoom(
  q: { lifetime: boolean; limit: number; remaining: number; bytesLimit: number; bytesUsed: number },
  incomingBytes = 0,
): string | null {
  if (q.limit === 0) return "Your plan doesn't include a media library — upgrade to keep images.";
  const full = q.remaining < 1 || (q.bytesLimit > 0 && q.bytesUsed + incomingBytes > q.bytesLimit);
  if (!full) return null;
  return q.lifetime
    ? "You've used all the image space in your lifetime deal. Delete an image to make room, or get more space with an add-on or a monthly or yearly plan."
    : "You've used all the image space in your plan. Delete an image to make room, or move to a higher plan for more space.";
}
