/**
 * Kit forms for sign up pages that need their own form. A page names its list by key
 * and the server looks the form ID up here, so a visitor can never choose which Kit form
 * a signup goes to. Pages with no key use the default form from KIT_FORM_ID.
 */

/**
 * The Kit form for The Skyletter, "Join the Skyletter (Q5 Playbook Preview)". Used by the
 * sign up page at /resources/q5-playbook-preview. Kit sends people to
 * /resources/q5-playbook-preview.pdf after they confirm, so keep that file at that path.
 */
export const Q5_PREVIEW_KIT_FORM_ID = "10297339";

export const SUBSCRIBE_LISTS = {
  "q5-preview": Q5_PREVIEW_KIT_FORM_ID,
} as const;
export type SubscribeList = keyof typeof SUBSCRIBE_LISTS;

/** Kit form IDs are numbers. Anything else is still a placeholder. */
export function isKitFormIdConfigured(id: string): boolean {
  return /^\d+$/.test(id);
}
