/**
 * After the counsellor saves her profile, contact details or a policy page, she is
 * taken to a page that says clearly what was saved. The page is told by a short key
 * in the address, never by free text, so nobody can put their own words on her screen.
 */

export const SAVED_MESSAGES = {
  profile: "Your profile is saved. The website now shows these details.",
  photo: "Your new photo is saved. It is now on the website.",
  contact: "Your contact details are saved. Anything you left blank is hidden on the site.",
  "policy-draft": "The page is saved. It shows a “Draft for approval” notice until you turn that off.",
  "policy-published": "The page is saved and published. The “Draft for approval” notice is off.",
  "policy-reset": "The page is back to its original wording.",
} as const;

export type SavedKey = keyof typeof SAVED_MESSAGES;

export const isSavedKey = (value: unknown): value is SavedKey =>
  typeof value === "string" && Object.hasOwn(SAVED_MESSAGES, value);

/** Where to go after a save: the Settings page for her profile, the policy list for a policy page. */
export function savedUrl(key: SavedKey, policySlug?: string): string {
  if (key.startsWith("policy-")) {
    const page = policySlug ? `&page=${encodeURIComponent(policySlug)}` : "";
    return `/admin/policies?saved=${key}${page}`;
  }
  return `/admin/settings?saved=${key}`;
}
