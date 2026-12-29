import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

test("favicon contains square PNG frames including sizes suitable for search results", () => {
  const ico = readFileSync(new URL("../app/favicon.ico", import.meta.url));
  assert.equal(ico.readUInt32LE(0), 65536);
  const sizes = [];
  for (let i = 0; i < ico.readUInt16LE(4); i++) {
    const entry = 6 + 16 * i;
    const size = ico[entry] || 256;
    assert.equal(size, ico[entry + 1] || 256);
    const start = ico.readUInt32LE(entry + 12);
    const end = start + ico.readUInt32LE(entry + 8);
    assert.ok(end <= ico.length);
    assert.equal(ico.toString("hex", start, start + 8), "89504e470d0a1a0a");
    assert.equal(ico.readUInt32BE(start + 16), size);
    assert.equal(ico.readUInt32BE(start + 20), size);
    sizes.push(size);
  }
  assert.ok(sizes.some(size => size >= 96));
});
