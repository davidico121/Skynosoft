const MAX_EMAIL_LENGTH = 254;
const MAX_FIRST_NAME_LENGTH = 60;

/** Who the subscriber is. Keys are what the form sends, labels are what gets saved in Kit. */
export const SUBSCRIBER_ROLES = {
  ecom_founder: "Ecommerce founder",
  freelancer: "Freelancer",
  agency_owner: "Agency owner",
} as const;
export type SubscriberRole = keyof typeof SUBSCRIBER_ROLES;
// Deliberately simple: good enough to reject garbage without rejecting real
// addresses. Kit's own API is the real validator of deliverability.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SubscribePayload = {
  email?: unknown;
  consent?: unknown;
  /** Optional. Only the lead magnet form collects it. */
  firstName?: unknown;
  /** Optional. One of the keys of SUBSCRIBER_ROLES. */
  role?: unknown;
  /** Honeypot: real users never see or fill this field. */
  website?: unknown;
};

export type ValidationResult =
  | { ok: true; email: string; firstName?: string; role?: SubscriberRole }
  | { ok: false; reason: "invalid_email" | "missing_consent" | "honeypot" | "invalid_first_name" | "invalid_role" };

export function validateSubscribePayload(payload: SubscribePayload): ValidationResult {
  if (typeof payload.website === "string" && payload.website.trim() !== "") {
    return { ok: false, reason: "honeypot" };
  }

  if (payload.consent !== true) {
    return { ok: false, reason: "missing_consent" };
  }

  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return { ok: false, reason: "invalid_email" };
  }

  const result: { ok: true; email: string; firstName?: string; role?: SubscriberRole } = { ok: true, email };

  if (payload.firstName !== undefined && payload.firstName !== "") {
    const firstName = typeof payload.firstName === "string" ? payload.firstName.trim().replace(/\s+/g, " ") : "";
    if (!firstName || firstName.length > MAX_FIRST_NAME_LENGTH) {
      return { ok: false, reason: "invalid_first_name" };
    }
    result.firstName = firstName;
  }

  if (payload.role !== undefined && payload.role !== "") {
    if (typeof payload.role !== "string" || !Object.hasOwn(SUBSCRIBER_ROLES, payload.role)) {
      return { ok: false, reason: "invalid_role" };
    }
    result.role = payload.role as SubscriberRole;
  }

  return result;
}
