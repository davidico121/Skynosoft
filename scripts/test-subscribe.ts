/**
 * Plain assertion script, not a test framework, to keep the dependency
 * footprint at zero. Run with `npm run test:subscribe`.
 */
import assert from "node:assert/strict";
import { validateSubscribePayload } from "../src/lib/subscribe-validation";
import { Q5_PREVIEW_KIT_FORM_ID, isKitFormIdConfigured } from "../src/lib/kit-forms";

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

// --- validateSubscribePayload -------------------------------------------

test("accepts a first name and a role and returns them cleaned", () => {
  const result = validateSubscribePayload({
    email: "alice@example.com",
    consent: true,
    firstName: "  Alice   Jane ",
    role: "agency_owner",
  });
  assert.deepEqual(result, {
    ok: true,
    email: "alice@example.com",
    firstName: "Alice Jane",
    role: "agency_owner",
  });
});

test("treats an empty first name and role as not provided", () => {
  const result = validateSubscribePayload({ email: "alice@example.com", consent: true, firstName: "", role: "" });
  assert.deepEqual(result, { ok: true, email: "alice@example.com" });
});

test("rejects a first name that is only spaces", () => {
  const result = validateSubscribePayload({ email: "alice@example.com", consent: true, firstName: "   " });
  assert.deepEqual(result, { ok: false, reason: "invalid_first_name" });
});

test("rejects a first name over 60 characters", () => {
  const result = validateSubscribePayload({ email: "alice@example.com", consent: true, firstName: "a".repeat(61) });
  assert.deepEqual(result, { ok: false, reason: "invalid_first_name" });
});

test("rejects a role that is not one of the three choices", () => {
  const result = validateSubscribePayload({ email: "alice@example.com", consent: true, role: "wizard" });
  assert.deepEqual(result, { ok: false, reason: "invalid_role" });
});

test("rejects inherited object keys posing as a role", () => {
  const result = validateSubscribePayload({ email: "alice@example.com", consent: true, role: "toString" });
  assert.deepEqual(result, { ok: false, reason: "invalid_role" });
});

test("accepts a well-formed payload", () => {
  const result = validateSubscribePayload({
    email: "alice@example.com",
    consent: true,
    website: "",
  });
  assert.deepEqual(result, { ok: true, email: "alice@example.com" });
});

test("trims the email before validating and returning it", () => {
  const result = validateSubscribePayload({ email: "  alice@example.com  ", consent: true });
  assert.deepEqual(result, { ok: true, email: "alice@example.com" });
});

test("rejects a missing email", () => {
  const result = validateSubscribePayload({ consent: true });
  assert.deepEqual(result, { ok: false, reason: "invalid_email" });
});

test("rejects an email with no @", () => {
  const result = validateSubscribePayload({ email: "not-an-email", consent: true });
  assert.deepEqual(result, { ok: false, reason: "invalid_email" });
});

test("rejects an email with no domain dot", () => {
  const result = validateSubscribePayload({ email: "alice@example", consent: true });
  assert.deepEqual(result, { ok: false, reason: "invalid_email" });
});

test("rejects an email over 254 characters", () => {
  const longEmail = `${"a".repeat(250)}@a.co`;
  assert.ok(longEmail.length > 254);
  const result = validateSubscribePayload({ email: longEmail, consent: true });
  assert.deepEqual(result, { ok: false, reason: "invalid_email" });
});

test("rejects when consent is not strictly true", () => {
  const result = validateSubscribePayload({ email: "alice@example.com", consent: "true" });
  assert.deepEqual(result, { ok: false, reason: "missing_consent" });
});

test("rejects when consent is missing entirely", () => {
  const result = validateSubscribePayload({ email: "alice@example.com" });
  assert.deepEqual(result, { ok: false, reason: "missing_consent" });
});

test("flags a filled-in honeypot before anything else", () => {
  const result = validateSubscribePayload({
    email: "not-even-valid",
    consent: false,
    website: "http://spam.example",
  });
  assert.deepEqual(result, { ok: false, reason: "honeypot" });
});

test("ignores an empty honeypot", () => {
  const result = validateSubscribePayload({
    email: "alice@example.com",
    consent: true,
    website: "   ",
  });
  assert.deepEqual(result, { ok: true, email: "alice@example.com" });
});

test("accepts the q5-preview list key", () => {
  const result = validateSubscribePayload({ email: "alice@example.com", consent: true, list: "q5-preview" });
  assert.deepEqual(result, { ok: true, email: "alice@example.com", list: "q5-preview" });
});

test("treats an empty list as the default form", () => {
  const result = validateSubscribePayload({ email: "alice@example.com", consent: true, list: "" });
  assert.deepEqual(result, { ok: true, email: "alice@example.com" });
});

test("rejects a list key that is not allowed, so a visitor cannot pick any Kit form", () => {
  for (const list of ["12345", "default", "toString", "__proto__", 7, {}]) {
    const result = validateSubscribePayload({ email: "alice@example.com", consent: true, list });
    assert.deepEqual(result, { ok: false, reason: "invalid_list" });
  }
});

test("a form ID only counts as configured when it is a number", () => {
  assert.equal(isKitFormIdConfigured("REPLACE_WITH_Q5_PREVIEW_KIT_FORM_ID"), false);
  assert.equal(isKitFormIdConfigured(""), false);
  assert.equal(isKitFormIdConfigured("8842211"), true);
  // Whatever is committed must be either the placeholder or a real numeric ID, never something in between.
  const committed: string = Q5_PREVIEW_KIT_FORM_ID;
  assert.ok(committed === "REPLACE_WITH_Q5_PREVIEW_KIT_FORM_ID" || isKitFormIdConfigured(committed));
});

// --- subscribeToKit, with fetch mocked so no real network call is made ---

async function testSubscribeToKit() {
  process.env.KIT_API_KEY = "test-key";
  process.env.KIT_FORM_ID = "12345";

  const { subscribeToKit } = await import("../src/lib/kit");
  const calls: { url: string; init: RequestInit }[] = [];

  const originalFetch = global.fetch;
  global.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify({ subscriber: { id: 1 } }), { status: 201 });
  }) as typeof fetch;

  try {
    const result = await subscribeToKit({ email: "alice@example.com" });
    assert.deepEqual(result, { ok: true });
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, "https://api.kit.com/v4/subscribers");
    assert.equal(calls[1].url, "https://api.kit.com/v4/forms/12345/subscribers");
    for (const call of calls) {
      const headers = call.init.headers as Record<string, string>;
      assert.equal(headers["X-Kit-Api-Key"], "test-key");
    }
    console.log("  ok - subscribeToKit calls create-subscriber then add-to-form, with the API key header on both");
    passed += 1;
  } finally {
    global.fetch = originalFetch;
  }

  // A page with its own Kit form passes its form ID, and the default environment form is not used.
  const formCalls: string[] = [];
  global.fetch = (async (url: string | URL | Request) => {
    formCalls.push(String(url));
    return new Response(JSON.stringify({ subscriber: { id: 3 } }), { status: 201 });
  }) as typeof fetch;
  try {
    const result = await subscribeToKit({ email: "alice@example.com", formId: "999000" });
    assert.deepEqual(result, { ok: true });
    assert.equal(formCalls[1], "https://api.kit.com/v4/forms/999000/subscribers");
    assert.ok(!formCalls.some((u) => u.includes("/forms/12345/")));
    console.log("  ok - subscribeToKit adds the subscriber to the form it is given");
    passed += 1;
  } finally {
    global.fetch = originalFetch;
  }

  // First name goes on the subscriber, the role goes to a custom field on a follow up update.
  const roleCalls: { url: string; init: RequestInit }[] = [];
  global.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    roleCalls.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify({ subscriber: { id: 77 } }), { status: 201 });
  }) as typeof fetch;
  try {
    const result = await subscribeToKit({ email: "alice@example.com", firstName: "Alice", role: "Freelancer" });
    assert.deepEqual(result, { ok: true });
    assert.equal(roleCalls.length, 3);
    assert.equal(JSON.parse(String(roleCalls[0].init.body)).first_name, "Alice");
    assert.equal(roleCalls[1].url, "https://api.kit.com/v4/subscribers/77");
    assert.equal(roleCalls[1].init.method, "PUT");
    assert.deepEqual(JSON.parse(String(roleCalls[1].init.body)), { fields: { role: "Freelancer" } });
    assert.equal(roleCalls[2].url, "https://api.kit.com/v4/forms/12345/subscribers");
    console.log("  ok - subscribeToKit saves the first name and the role");
    passed += 1;
  } finally {
    global.fetch = originalFetch;
  }

  // A missing Kit custom field must not lose the subscriber.
  global.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    if (init?.method === "PUT") return new Response(JSON.stringify({ errors: ["no such field"] }), { status: 422 });
    return new Response(JSON.stringify({ subscriber: { id: 5 } }), { status: 201 });
  }) as typeof fetch;
  const originalError = console.error;
  console.error = () => {};
  try {
    const result = await subscribeToKit({ email: "alice@example.com", role: "Agency owner" });
    assert.deepEqual(result, { ok: true });
    console.log("  ok - subscribeToKit still subscribes when the role field is missing in Kit");
    passed += 1;
  } finally {
    console.error = originalError;
    global.fetch = originalFetch;
  }

  global.fetch = (async () =>
    new Response(JSON.stringify({ errors: ["nope"] }), { status: 422 })) as typeof fetch;
  try {
    const result = await subscribeToKit({ email: "alice@example.com" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 422);
    console.log("  ok - subscribeToKit surfaces a Kit error without throwing");
    passed += 1;
  } finally {
    global.fetch = originalFetch;
  }
}

async function main() {
  await testSubscribeToKit();
  console.log(`\n${passed} passed`);
}

main();
