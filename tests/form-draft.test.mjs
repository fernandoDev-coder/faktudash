import assert from "node:assert/strict";
import test from "node:test";
import { readDraft } from "../lib/form-draft.ts";

test("draft recovery refuses malformed and future-shaped payloads", () => {
  for (const raw of ["{", "null", "4", '"text"', '{"version":99,"entries":[]}', "true"]) {
    assert.equal(readDraft(raw), null);
  }
});

test("draft recovery retains valid fields in mixed data and rejects duplicate identities", () => {
  const entries = [["name", "Comunidad Álamo 🧾", 0], null, ["name", "duplicate", 0],
    ["amount", "120,50", 1], ["bad", 8, 0], ["bad", "x", -1], ["bad", "x", 0.1]];
  assert.deepEqual(readDraft(JSON.stringify(entries)), [entries[0], entries[3]]);
});

test("draft recovery bounds collection sizes and repeated field indices", () => {
  assert.equal(readDraft(JSON.stringify(Array(2001).fill(["a", "b", 0]))), null);
  assert.deepEqual(readDraft('[["name","ok",999],["name","bad",1000]]'), [["name", "ok", 999]]);
});
