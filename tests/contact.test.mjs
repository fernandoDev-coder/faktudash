import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseContact, reasons, validAddress } from "../lib/contact.ts";
import { preference, consentDuration } from "../lib/measurement.ts";

const base = { name: "  Ana  ", email: "test+tag@example.test", message: "A question about invoices", reason: "access", website: "", plan: "pro" };

test("contact form accepts only listed reasons, normalises text and restricts plan selection", () => {
  for (const reason of Object.keys(reasons)) {
    const value = parseContact({ ...base, reason });
    assert.equal(value.name, "Ana");
    assert.equal(value.plan, reason === "access" ? "pro" : "");
  }
  assert.equal(parseContact({ ...base, plan: "custom" }).plan, "");
  for (const value of [null, 1, [], false, "text", {}]) assert.equal(parseContact(value), null);
  for (const [field, values] of Object.entries({
    email: ["a@b", "x@example.test\r\nBcc: other@example.test", "a@b.test,c@d.test", "a".repeat(161) + "@example.test"],
    reason: ["__proto__", "other", null], name: [" ", "a\nb", "a".repeat(81)],
    message: ["x".repeat(19) + "  ", "x".repeat(2001), null], website: ["spam", 1],
  })) {
    for (const invalid of values) assert.equal(parseContact({ ...base, [field]: invalid }), null);
  }
  assert.equal(validAddress("info@example.test\n"), false);
});

test("consent fails closed on invalid, expired or inaccessible storage", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  try {
    let choice;
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => choice } });
    for (choice of ["{", "null", "true", "[]", '{"analytics":true}', JSON.stringify({ analytics: true, expires: 1 }),
      JSON.stringify({ analytics: "true", expires: Date.now() + 100 }),
      JSON.stringify({ analytics: true, expires: Date.now() + consentDuration * 2 })]) assert.equal(preference(), null);
    for (const analytics of [true, false]) {
      choice = JSON.stringify({ analytics, expires: Date.now() + 60000 });
      assert.equal(preference().analytics, analytics);
    }
    Object.defineProperty(globalThis, "localStorage", { get() { throw new Error("blocked"); } });
    assert.equal(preference(), null);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});

test("no contact autosave, personal recipient or mail credential in client components", () => {
  const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const form = read("components/contact-form.tsx");
  assert.doesNotMatch(form, /mailto:|AutosaveForm|localStorage|CONTACT_TO_EMAIL|EMAIL_API_KEY/);
  assert.match(read("lib/contact-server.ts"), /import "server-only"/);
  assert.doesNotMatch(read(".env.example"), /NEXT_PUBLIC_.*(?:EMAIL|LEGAL|CONTACT)/);
  assert.doesNotMatch(read("app/page.tsx"), /InvoiceSample|\/demo|\/register/);
});
