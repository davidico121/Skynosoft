"use client";

import { useState, type FormEvent } from "react";
import { BUTTON, FOCUS } from "@/components/ui/page-kit";

type Status = "idle" | "submitting" | "success" | "error";

const ROLE_OPTIONS = [
  { value: "ecom_founder", label: "Ecommerce founder" },
  { value: "freelancer", label: "Freelancer" },
  { value: "agency_owner", label: "Agency owner" },
];

const FIELD = `w-full rounded-full border border-border-hairline bg-white px-4 py-2 font-body text-base outline-none focus-visible:border-primary ${FOCUS}`;

export function NewsletterSignupForm({
  /** Redirect here on success instead of showing the inline success message. */
  thankYouUrl,
  /** Also ask for a first name and what the person does. */
  collectProfile = false,
  /** Which Kit form to sign people up to (a key from kit-forms.ts). Omit for the default list. */
  list,
  /** Small print shown under the button. */
  note,
  /** Shown after a successful signup, when there is no thank you page. */
  successMessage = "You’re subscribed. Check your inbox.",
  buttonLabel = "Subscribe",
  buttonBusyLabel = "Subscribing…",
  // TODO: replace with the real consent copy for this list.
  consentLabel = "I agree to receive marketing emails and can unsubscribe at any time.",
  className = "",
}: {
  thankYouUrl?: string;
  collectProfile?: boolean;
  list?: "q5-preview";
  note?: string;
  successMessage?: string;
  buttonLabel?: string;
  buttonBusyLabel?: string;
  consentLabel?: string;
  className?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const consent = data.get("consent") === "on";
    if (!consent) return;

    setStatus("submitting");
    setMessage(null);

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") || ""),
          ...(collectProfile
            ? { firstName: String(data.get("firstName") || ""), role: String(data.get("role") || "") }
            : {}),
          ...(list ? { list } : {}),
          consent,
          website: String(data.get("website") || ""),
        }),
      });
      const result = await res.json();

      if (result.ok) {
        if (thankYouUrl) {
          window.location.href = thankYouUrl;
          return;
        }
        setStatus("success");
        setMessage(successMessage);
        form.reset();
      } else {
        setStatus("error");
        setMessage(result.message || "Something went wrong. Please try again.");
      }
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
    }
  }

  if (status === "success" && !thankYouUrl) {
    return <p className={`font-body text-base text-foreground-muted ${className}`}>{message}</p>;
  }

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col gap-3 ${className}`}>
      {collectProfile ? (
        <>
          <label className="flex flex-col gap-1.5 font-body text-sm font-semibold">
            First name
            <input
              type="text"
              name="firstName"
              required
              maxLength={60}
              autoComplete="given-name"
              placeholder="Your first name"
              className={`${FIELD} font-normal`}
            />
          </label>
          <label className="flex flex-col gap-1.5 font-body text-sm font-semibold">
            Email
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="you@email.com"
              className={`${FIELD} font-normal`}
            />
          </label>
          <label className="flex flex-col gap-1.5 font-body text-sm font-semibold">
            I am a
            <select name="role" required defaultValue="" className={`${FIELD} font-normal`}>
              <option value="" disabled>
                Choose one
              </option>
              {ROLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            name="email"
            required
            placeholder="you@email.com"
            className={`flex-1 rounded-full border border-border-hairline bg-white px-4 py-2 font-body text-base outline-none focus-visible:border-primary ${FOCUS}`}
          />
          <button type="submit" disabled={status === "submitting"} className={BUTTON}>
            {status === "submitting" ? buttonBusyLabel : buttonLabel}
          </button>
        </div>
      )}

      {/* Honeypot: visually hidden (not type="hidden" or display:none, which
          some bots skip) rather than removed from the tab order entirely. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="pointer-events-none absolute left-[-9999px] h-0 w-0 opacity-0"
      />

      <label className="flex items-start gap-2 font-body text-sm text-foreground-muted">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>{consentLabel}</span>
      </label>

      {status === "error" && message && (
        <p className="font-body text-sm text-red-600" role="alert">
          {message}
        </p>
      )}

      {collectProfile && (
        <button type="submit" disabled={status === "submitting"} className={`mt-1 px-5 py-3 ${BUTTON}`}>
          {status === "submitting" ? buttonBusyLabel : buttonLabel}
        </button>
      )}

      {collectProfile && note && (
        <p className="font-body text-sm text-foreground-muted text-pretty">{note}</p>
      )}
    </form>
  );
}
