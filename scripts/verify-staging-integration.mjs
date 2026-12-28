// Manual, isolated integration smoke test. Never import from application code.
// Run inside a reviewed FaktuDash staging Preview build only. No credentials in output.
import { randomBytes, randomUUID, createHmac } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const env = process.env;
const stageRef = "qeozuhmhqsncetwgohcv";
const prodRef = "btbvvedftqzeyxydtnaf";
const target = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? "https://invalid.invalid");
if (env.VERCEL_ENV !== "preview" || env.APP_ENV !== "test" ||
    env.SUPABASE_TEST_PROJECT_REF !== stageRef ||
    env.SUPABASE_PRODUCTION_PROJECT_REF !== prodRef ||
    target.href !== "https://" + stageRef + ".supabase.co/" ||
    !/^faktudash-staging-[a-z0-9-]+\.vercel\.app$/.test(env.VERCEL_URL ?? "") ||
    env.BETA_MODE !== "true" || env.PAYMENTS_ENABLED !== "false" ||
    env.STRIPE_LIVE_ENABLED !== "false" ||
    !env.SUPABASE_SERVICE_ROLE_KEY || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  console.error("STAGING_SMOKE: refused; isolated preview or disabled-billing configuration missing");
  process.exit(1);
}

const options = { auth: { autoRefreshToken: false, persistSession: false } };
const admin = createClient(target.href, env.SUPABASE_SERVICE_ROLE_KEY, options);
const accounts = [];
let step = "initialization";
let failed = false;
function ok(condition) { if (!condition) throw new Error("stage check failed"); }
function freshPassword() { return "Staging!" + randomBytes(24).toString("base64url"); }

// Standard RFC 6238 test authenticator; only accepts a secret obtained from
// enrollment of an account created by this run, never an existing account.
function enrollmentCode(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of secret.replace(/=+$/, "").toUpperCase()) {
    const value = alphabet.indexOf(char);
    ok(value >= 0);
    bits += value.toString(2).padStart(5, "0");
  }
  const bytes = Buffer.from((bits.match(/.{8}/g) ?? []).map(byte => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac("sha1", bytes).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, "0");
}

try {
  step = "create synthetic accounts";
  for (let i = 0; i < 2; i++) {
    const email = "faktudash-smoke-" + randomUUID() + "@example.com";
    const password = freshPassword();
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    ok(!error && data.user?.id);
    const account = { id: data.user.id, email, password };
    accounts.push(account);
    const result = await admin.from("profiles").update({ plan: "pro" })
      .eq("id", account.id).select("id").single();
    ok(!result.error && result.data?.id === account.id);
  }

  step = "RLS, profile permissions and Storage integration suite";
  const [a, b] = accounts;
  // Only report the TAP aggregate, never raw errors, credentials or response bodies.
  const test = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "tests/security-rls.integration.test.mjs"], {
    cwd: process.cwd(), timeout: 90000, encoding: "utf8", maxBuffer: 1024 * 1024,
    env: { ...env, SECURITY_TEST_ISOLATED: "true",
      SECURITY_TEST_EXPECTED_HOST: target.hostname,
      SECURITY_TEST_USER_A_EMAIL: a.email, SECURITY_TEST_USER_A_PASSWORD: a.password,
      SECURITY_TEST_USER_B_EMAIL: b.email, SECURITY_TEST_USER_B_PASSWORD: b.password }
  });
  const result = test.stdout ?? "";
  const counts = ["tests", "pass", "fail", "skipped"].map(name => {
    const value = new RegExp("^# " + name + " (\\d+)\\s*$", "m").exec(result)?.[1];
    return name + "=" + (value ?? "unavailable");
  });
  const failedCases = [...result.matchAll(/^not ok (\d+) - /gm)].map(match => match[1]);
  console.log("STAGING_SMOKE: TAP " + counts.join(" ") + " failed case numbers=" + (failedCases.join(",") || "none"));
  ok(test.status === 0 && /^# pass 3\s*$/m.test(result) &&
    /^# fail 0\s*$/m.test(result) && /^# skipped 0\s*$/m.test(result));
  console.log("STAGING_SMOKE: 3 external RLS/Storage integrations PASS");

  step = "MFA enrollment and session verification";
  const userA = createClient(target.href, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, options);
  const aLogin = await userA.auth.signInWithPassword({ email: a.email, password: a.password });
  ok(!aLogin.error && aLogin.data.user?.id === a.id);
  const enrollment = await userA.auth.mfa.enroll({ factorType: "totp", friendlyName: "Staging smoke test" });
  ok(!enrollment.error && enrollment.data?.id && enrollment.data?.totp?.secret);
  const verify = await userA.auth.mfa.challengeAndVerify({
    factorId: enrollment.data.id, code: enrollmentCode(enrollment.data.totp.secret)
  });
  ok(!verify.error);
  const level = await userA.auth.mfa.getAuthenticatorAssuranceLevel();
  ok(!level.error && level.data?.currentLevel === "aal2");
  const signOutA = await userA.auth.signOut();
  ok(!signOutA.error);
  console.log("STAGING_SMOKE: real MFA enrollment and sign-out PASS");

  step = "recovery token and password update";
  const userB = createClient(target.href, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, options);
  const recovery = await admin.auth.admin.generateLink({ type: "recovery", email: b.email });
  ok(!recovery.error && recovery.data?.properties?.hashed_token);
  const verified = await userB.auth.verifyOtp({
    token_hash: recovery.data.properties.hashed_token, type: "recovery"
  });
  ok(!verified.error && verified.data.user?.id === b.id);
  const password = freshPassword();
  const change = await userB.auth.updateUser({ password });
  ok(!change.error);
  ok(!(await userB.auth.signOut()).error);
  const login = await userB.auth.signInWithPassword({ email: b.email, password });
  ok(!login.error && login.data.user?.id === b.id);
  ok(!(await userB.auth.signOut()).error);
  console.log("STAGING_SMOKE: recovery token, password change and new login PASS (no email sent)");
} catch {
  failed = true;
  console.error("STAGING_SMOKE: FAIL at " + step);
} finally {
  // Users and folders belong solely to this execution; no shared fixture cleanup.
  for (const account of accounts.reverse()) {
    try {
      const bucket = admin.storage.from("company-logos");
      const { data, error } = await bucket.list(account.id);
      if (error) failed = true;
      if (data?.length) {
        const paths = data.filter(file => file.id).map(file => account.id + "/" + file.name);
        if (paths.length && (await bucket.remove(paths)).error) failed = true;
      }
    } catch { failed = true; }
    try {
      if ((await admin.auth.admin.deleteUser(account.id)).error) failed = true;
    } catch { failed = true; }
  }
  console.log("STAGING_SMOKE: synthetic account cleanup attempted");
}
if (failed) process.exitCode = 1;
else console.log("STAGING_SMOKE: ALL CHECKS PASS");
