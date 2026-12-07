/**
 * Kit forms for sign up pages that need their own form. A page names its list by key
 * and the server looks the form ID up here, so a visitor can never choose which Kit form
 * a signup goes to. Pages with no key use the default form from KIT_FORM_ID.
 */

/**
 * PLACEHOLDER: the ID of the new Kit form for The Skyletter (Q5 Playbook preview).
 * Replace this one string with the numeric form ID once it is created in Kit.
 * Until then the Q5 preview page cannot sign anyone up, and says so in the server log.
 */
export const Q5_PREVIEW_KIT_FORM_ID = "REPLACE_WITH_Q5_PREVIEW_KIT_FORM_ID";

export const SUBSCRIBE_LISTS = {
  "q5-preview": Q5_PREVIEW_KIT_FORM_ID,
} as const;
export type SubscribeList = keyof typeof SUBSCRIBE_LISTS;

/** Kit form IDs are numbers. Anything else is still a placeholder. */
export function isKitFormIdConfigured(id: string): boolean {
  return /^\d+$/.test(id);
}
