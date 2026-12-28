import assert from "node:assert/strict";
import test from "node:test";
import { shouldUpgradeInsecureRequests } from "../lib/csp.ts";

test("CSP retains HTTPS upgrading for every remote host", () => {
  for (const url of ["https://www.faktudash.com", "http://www.faktudash.com", "http://localhost.evil.test", "http://127.0.0.2", "https://localhost"]) {
    assert.equal(shouldUpgradeInsecureRequests(new URL(url)), true);
  }
});

test("HTTP loopback previews load assets without an HTTPS listener", () => {
  for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
    assert.equal(shouldUpgradeInsecureRequests(new URL(`http://${host}:3102`)), false);
  }
});
