/**
 * How long drafts (and the images attached to them) are kept, by plan.
 *
 * Plans listed in KEEP_DRAFTS_PLANS keep drafts until the user deletes them.
 * Every other plan, and a workspace on no plan (Free), keeps a draft for
 * SHORT_DRAFT_DAYS after it was last saved; the hourly maintenance job then
 * deletes it. Move a plan key between the two by editing this set.
 */
export const SHORT_DRAFT_DAYS = 2;

export const KEEP_DRAFTS_PLANS: ReadonlySet<string> = new Set([
  // subscriptions from $19/mo up
  "creator",
  "growth",
  "agency",
  "enterprise", // Business
  // lifetime tiers from LTD Professional up
  "ltd_pro",
  "ltd_agency",
]);

/** Days a draft is kept after its last save, or null when it's kept until deleted. */
export function draftRetentionDays(planKey?: string | null, ltdTierKey?: string | null): number | null {
  if ((planKey && KEEP_DRAFTS_PLANS.has(planKey)) || (ltdTierKey && KEEP_DRAFTS_PLANS.has(ltdTierKey))) return null;
  return SHORT_DRAFT_DAYS;
}
