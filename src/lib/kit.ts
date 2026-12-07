const KIT_API_BASE = "https://api.kit.com/v4";
const KIT_TIMEOUT_MS = 10_000;

export type SubscribeToKitInput = {
  email: string;
  referrer?: string;
  firstName?: string;
  /** Saved to a Kit custom field so you can segment by it. */
  role?: string;
  /** Kit form to add the subscriber to. Defaults to the KIT_FORM_ID environment variable. */
  formId?: string;
};

/** The Kit custom field that holds the role. Create a custom field named "Role" in Kit; its key is "role". */
const KIT_ROLE_FIELD = process.env.KIT_ROLE_FIELD_KEY || "role";
export type SubscribeToKitResult =
  | { ok: true }
  | { ok: false; status?: number; error: string };

async function kitErrorDetail(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return JSON.stringify(data?.errors ?? data);
  } catch {
    return await res.text();
  }
}

/**
 * Kit v4 has no single "create or add to form" call for a brand-new email:
 * POST /forms/{id}/subscribers requires the subscriber to already exist
 * (confirmed against https://developers.kit.com/api-reference/forms/add-subscriber-to-form-by-email-address
 * on 2026-11-10). So this upserts the subscriber first, then attaches them
 * to the form.
 */
export async function subscribeToKit({
  email,
  referrer,
  firstName,
  role,
  formId: formIdOverride,
}: SubscribeToKitInput): Promise<SubscribeToKitResult> {
  const apiKey = process.env.KIT_API_KEY;
  const formId = formIdOverride ?? process.env.KIT_FORM_ID;

  if (!apiKey || !formId) {
    return {
      ok: false,
      error: "Kit is not configured. Set KIT_API_KEY and KIT_FORM_ID in the environment.",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), KIT_TIMEOUT_MS);
  const headers = { "X-Kit-Api-Key": apiKey, "Content-Type": "application/json" };

  try {
    const createRes = await fetch(`${KIT_API_BASE}/subscribers`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email_address: email, ...(firstName ? { first_name: firstName } : {}) }),
      signal: controller.signal,
    });
    if (!createRes.ok) {
      return {
        ok: false,
        status: createRes.status,
        error: `Kit create-subscriber error (${createRes.status}): ${await kitErrorDetail(createRes)}`,
      };
    }

    // The role goes in a custom field. If that field has not been created in Kit yet,
    // the signup still goes through: losing a label is better than losing a subscriber.
    if (role) {
      try {
        const created = await createRes.json();
        const subscriberId = created?.subscriber?.id;
        if (subscriberId) {
          const fieldRes = await fetch(`${KIT_API_BASE}/subscribers/${subscriberId}`, {
            method: "PUT",
            headers,
            body: JSON.stringify({ fields: { [KIT_ROLE_FIELD]: role } }),
            signal: controller.signal,
          });
          if (!fieldRes.ok) {
            console.error(
              `Kit role field not saved (${fieldRes.status}). Is there a custom field with key "${KIT_ROLE_FIELD}"?`,
              await kitErrorDetail(fieldRes),
            );
          }
        }
      } catch (e) {
        console.error("Kit role field not saved:", (e as Error).message);
      }
    }

    const formRes = await fetch(`${KIT_API_BASE}/forms/${formId}/subscribers`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email_address: email, referrer: referrer ?? null }),
      signal: controller.signal,
    });
    if (!formRes.ok) {
      return {
        ok: false,
        status: formRes.status,
        error: `Kit add-to-form error (${formRes.status}): ${await kitErrorDetail(formRes)}`,
      };
    }

    return { ok: true };
  } catch (e) {
    if ((e as Error).name === "AbortError") {
      return { ok: false, error: "Kit request timed out" };
    }
    return { ok: false, error: `Could not reach Kit: ${(e as Error).message}` };
  } finally {
    clearTimeout(timeout);
  }
}
