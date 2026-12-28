import assert from "node:assert/strict";
import test from "node:test";
import { csvCell } from "../lib/csv.ts";

test("CSV prefixes formula introducers, leading controls and whitespace variants", () => {
  for (const value of ["=1+1", "+1", "-1", "@SUM(A1)", "\tvalue", "\r=1", "\n=1", "  =1", "＝1", "＋1", "－1", "＠SUM(A1)"]) {
    assert.ok(csvCell(value).startsWith('"\''));
  }
});

test("CSV escapes separators and quotes without changing ordinary amounts or Unicode", () => {
  assert.equal(csvCell('Comunidad, "Álamo"'), '"Comunidad, ""Álamo"""');
  assert.equal(csvCell("145.20"), '"145.20"');
  assert.equal(csvCell("Cliente 🧾"), '"Cliente 🧾"');
});
