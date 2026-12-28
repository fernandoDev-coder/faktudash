import assert from "node:assert/strict";
import test from "node:test";
import { syncSubscription } from "../lib/stripe-subscription.ts";

process.env.STRIPE_PREMIUM_PRICE_ID = "price_synthetic";
process.env.STRIPE_PRO_PRICE_ID = "price_basic";

const subscription = {
  id: "sub_synthetic", customer: "cus_synthetic", metadata: { owner_id: "owner_synthetic", plan: "premium" },
  status: "active", cancel_at_period_end: false,
  items: { data: [{ current_period_end: 1800000000, price: { id: "price_synthetic" } }] },
};

function fixture(failure, profile = { plan: "starter", is_super_admin: false, has_lifetime_access: false }) {
  const writes = [];
  const admin = { from(table) {
    return {
      async upsert(payload) {
        if (failure === "subscription") return { error: { message: "synthetic failure" } };
        writes.push({ table, payload }); return { error: null };
      },
      select() { return this; },
      eq() { return this; },
      async maybeSingle() { return { data: failure === "missing-profile" ? null : profile,
        error: failure === "profile-read" ? { message: "synthetic failure" } : null }; },
      update(payload) { return { async eq() {
        if (failure === "profile-write") return { error: { message: "synthetic failure" } };
        writes.push({ table, payload }); return { error: null };
      } }; },
    };
  } };
  return { admin, writes };
}

test("subscription synchronization propagates storage failures so Stripe can retry", async () => {
  for (const stage of ["subscription", "profile-read", "missing-profile", "profile-write"]) {
    const { admin, writes } = fixture(stage);
    await assert.rejects(syncSubscription(admin, subscription, null));
    assert.equal(writes.some(write => write.table === "profiles"), false);
  }
});

test("repeated successful synchronization converges on the same subscription and plan", async () => {
  const { admin, writes } = fixture();
  await syncSubscription(admin, subscription, null);
  await syncSubscription(admin, subscription, null);
  assert.deepEqual(writes.slice(0, 2), writes.slice(2));
  assert.equal(writes[1].payload.plan, "premium");
  assert.equal(writes[0].payload.stripe_subscription_id, subscription.id);
});

test("subscription cancellation preserves lifetime and administrator access", async () => {
  for (const profile of [
    { plan: "premium", is_super_admin: false, has_lifetime_access: true },
    { plan: "enterprise", is_super_admin: true, has_lifetime_access: false },
    { plan: "premium", is_super_admin: false, has_lifetime_access: false },
  ]) {
    const { admin, writes } = fixture(null, profile);
    await syncSubscription(admin, { ...subscription, status: "canceled" }, null);
    assert.equal(writes[1].payload.plan, profile.is_super_admin || profile.has_lifetime_access ? profile.plan : "starter");
  }
});

test("billing rejects mismatched customers, unauthorized prices and stale cancellations", async () => {
  const mismatch = fixture(null, { stripe_customer_id: "cus_other" });
  await assert.rejects(syncSubscription(mismatch.admin, subscription, null));
  assert.equal(mismatch.writes.length, 0);
  const { admin, writes } = fixture(null, { stripe_subscription_id: "sub_new" });
  await assert.rejects(syncSubscription(admin, { ...subscription, items: { data: [] } }, null));
  await syncSubscription(admin, { ...subscription, status: "canceled" }, null);
  assert.equal(writes.some(write => write.table === "profiles"), false);
  await syncSubscription(admin, { ...subscription, items: { data: [{ price: { id: "price_basic" } }] } }, null);
  assert.equal(writes.at(-1).payload.plan, "pro");
});
