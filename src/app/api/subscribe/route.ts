import { NextResponse, type NextRequest } from "next/server";
import { subscribeToKit } from "@/lib/kit";
import { SUBSCRIBE_LISTS, isKitFormIdConfigured } from "@/lib/kit-forms";
import { isRateLimited } from "@/lib/rate-limit";
import { SUBSCRIBER_ROLES, validateSubscribePayload, type SubscribePayload } from "@/lib/subscribe-validation";

const RATE_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };
const GENERIC_ERROR = { ok: false, message: "Something went wrong. Please try again." } as const;

function clientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  if (isRateLimited(ip, RATE_LIMIT)) {
    return NextResponse.json(GENERIC_ERROR, { status: 429 });
  }

  let payload: SubscribePayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  const result = validateSubscribePayload(payload);
  if (!result.ok) {
    // A tripped honeypot gets a quiet 200 so bots learn nothing from the
    // response; every other validation failure is a real 400 for a real form.
    if (result.reason === "honeypot") {
      return NextResponse.json({ ok: true });
    }
    const messages = {
      missing_consent: "Please check the consent box to subscribe.",
      invalid_first_name: "Please enter your first name.",
      invalid_role: "Please choose which describes you best.",
      invalid_list: "Invalid request.",
      invalid_email: "Please enter a valid email address.",
    } as const;
    const message = messages[result.reason as keyof typeof messages] ?? messages.invalid_email;
    return NextResponse.json({ ok: false, message }, { status: 400 });
  }

  // A page with its own Kit form names it by key. Never fall back to the default form for it,
  // and never create a subscriber while the form ID is still a placeholder.
  let formId: string | undefined;
  if (result.list) {
    formId = SUBSCRIBE_LISTS[result.list];
    if (!isKitFormIdConfigured(formId)) {
      console.error(`Kit form ID for "${result.list}" is not set. Edit src/lib/kit-forms.ts.`);
      return NextResponse.json(GENERIC_ERROR, { status: 503 });
    }
  }

  const referrer = request.headers.get("referer") ?? undefined;
  const kitResult = await subscribeToKit({
    email: result.email,
    referrer,
    firstName: result.firstName,
    role: result.role ? SUBSCRIBER_ROLES[result.role] : undefined,
    formId,
  });

  if (!kitResult.ok) {
    console.error("Kit subscribe error:", kitResult.status, kitResult.error);
    return NextResponse.json(GENERIC_ERROR, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
