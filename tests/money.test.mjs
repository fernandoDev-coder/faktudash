import assert from "node:assert/strict";
import test from "node:test";
import { calculateTotals, parseDecimal, sumMoney, validDate, validPeriod } from "../lib/format.ts";

test("VAT rounds half a cent up per line with no floating-point drift", () => {
  assert.deepEqual(calculateTotals(21.50, 21), { vatAmount: 4.52, total: 26.02 });
  assert.equal(sumMoney([0.1, 0.2]), 0.3);
  assert.equal(sumMoney([0.05, 0.05].map(base => calculateTotals(base, 10).vatAmount)), 0.02);
  assert.equal(calculateTotals(1_000_000_000, 100).total, 2_000_000_000);
  assert.equal(calculateTotals(1, 0).vatAmount, 0);
});

test("strict amounts, VAT and calendar bounds", () => {
  for (const bad of [null, true, [], "", "1e2", "0x10", "1.005", "-1", "1,2.3", Infinity, 1_000_000_001]) {
    assert.equal(parseDecimal(bad), null);
  }
  assert.equal(parseDecimal(" 21,50 "), 21.5);
  assert.equal(parseDecimal("100.01", 100), null);
  assert.equal(validDate("2026-02-29"), false);
  assert.equal(validDate("2024-02-29"), true);
  assert.equal(validPeriod(1.5, 2026), false);
  assert.equal(validPeriod(12, 2026), true);
});
