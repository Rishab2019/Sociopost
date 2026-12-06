import { PlatformAdapter, PublishResult } from "./types";

// Fallback used when a network has no approved API for this account.
// NEVER reports success — it asks the user to complete the post manually.
export const AssistedAdapter: PlatformAdapter = {
  key: "assisted",
  async publish(): Promise<PublishResult> {
    return {
      ok: false,
      actionRequired: true,
      message: "This network isn't connected for automatic publishing yet. Open the prepared post and publish it manually to finish.",
    };
  },
};
