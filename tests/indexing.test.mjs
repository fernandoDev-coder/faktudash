import assert from "node:assert/strict";
import test from "node:test";
import { approvedLegalPaths } from "../lib/indexing.ts";

test("legal indexing requires production, a published owner and explicit approval per path", () => {
  const selection = "/legal/privacidad, /legal/cookies, /legal/privacidad, /dashboard, /legal/encargo, /&, /legal/beta";
  for (const flags of [[false, true], [true, false], [false, false]]) {
    assert.deepEqual(approvedLegalPaths(...flags, selection), []);
  }
  assert.deepEqual(approvedLegalPaths(true, true), []);
  assert.deepEqual(approvedLegalPaths(true, true, selection), ["/legal/privacidad", "/legal/cookies"]);
});
