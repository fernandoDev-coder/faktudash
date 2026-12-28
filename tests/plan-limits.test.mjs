import assert from "node:assert/strict";
import test from "node:test";
import { canCreateClient, canCreateDocument, canExportInvoices, getPlanLimits } from "../lib/plan-limits.ts";

for (const [plan, cents, clients, documents] of [["starter", 0, 5, 20], ["pro", 999, 50, 100], ["premium", 2999, null, null]]) {
  test(`${plan}: prices, features and quota boundaries`, () => {
    const limits = getPlanLimits(plan);
    assert.equal(limits.monthlyCents, cents);
    assert.equal(limits.clients, clients);
    assert.equal(limits.documentsPerMonth, documents);
    assert.equal(canCreateClient(plan, (clients ?? 5000) - 1), true);
    assert.equal(canCreateClient(plan, clients ?? 5000), clients === null);
    assert.equal(canCreateDocument(plan, (documents ?? 5000) - 2, 2), true);
    assert.equal(canCreateDocument(plan, (documents ?? 5000) - 1, 2), documents === null);
    assert.equal(limits.companyLogo, plan !== "starter");
    assert.equal(canExportInvoices(plan), plan !== "starter");
    assert.equal(limits.duplicateDocuments, plan !== "starter");
    assert.equal(limits.monthlyBulkInvoices, plan === "premium");
  });
}
