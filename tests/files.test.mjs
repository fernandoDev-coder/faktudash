import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { cleanLogoUrl } from "../lib/validators.ts";
import { accountFiles, clearAccountFiles, ownedFile, companyLogoSource, companyLogoKey } from "../lib/account-files.ts";
import { decodeImage, validateReceipt } from "../lib/validated-upload.ts";

const source = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("logo decoder verifies format, strips metadata and rejects incomplete or oversized files", async () => {
  for (const format of ["png", "jpeg", "webp"]) {
    const input = await sharp({ create: { width: 18, height: 12, channels: 3, background: "#345678" } })
      .withMetadata().toFormat(format).toBuffer();
    const file = new File([input], "example", { type: "image/" + format });
    const output = await decodeImage(file, 2000000, true);
    const meta = await sharp(output).metadata();
    assert.equal(meta.format, format);
    assert.equal(meta.exif, undefined);
    assert.equal(await validateReceipt(file, 5000000), format !== "webp");
    assert.equal(await validateReceipt(file, 4), false);
    await assert.rejects(decodeImage(file, 4, true));
    await assert.rejects(decodeImage(new File([input.slice(0, 15)], "cut", {type:file.type}), 2000000, true));
    await assert.rejects(decodeImage(new File([input], "other", {type:"image/gif"}), 2000000, true));
  }
});

test("expense PDF envelope check, private on-demand downloads and bounded page size", async () => {
  const pdf = bytes => new File([bytes], "receipt.pdf", {type:"application/pdf"});
  assert.equal(await validateReceipt(pdf("%PDF-1.7\nsynthetic\nstartxref\n9\n%%EOF\n"), 1024), true);
  assert.equal(await validateReceipt(pdf("plain text"), 1024), false);
  assert.equal(await validateReceipt(pdf("%PDF-1.7\npartial"), 1024), false);
  const route = source("app/(private)/expenses/[id]/download/route.ts");
  assert.match(route, /await requireUser\(\)/);
  assert.match(route, /\.eq\("owner_id", user.id\).eq\("id", id\)/);
  assert.match(route, /!ownedFile\(user.id, row.file_url\)/);
  assert.match(route, /60, \{ download: true \}/);
  assert.match(route, /private, no-store/);
  const page = source("app/(private)/expenses/page.tsx");
  assert.doesNotMatch(page, /createSignedUrl/);
  assert.match(page, /query.range\(start, start \+ pageSize\)/);
});

test("account closure checks both buckets, bounded pages and exact owner before clearing files", async () => {
  const owner = randomUUID();
  const files = Array.from({length:101}, () => ({name:randomUUID()+".png"}));
  const removed = [];
  const admin = {storage: {from(bucket) {
    return {
      async list(prefix, options) {
        assert.equal(prefix, owner);
        const entries = bucket === "company-logos" ? files : [{name:randomUUID()+".pdf"}];
        return { data: entries.slice(options.offset, options.offset + options.limit) };
      },
      async remove(keys) { removed.push(...keys); return {error:null}; },
    };
  }}};
  const batches = await accountFiles(admin, owner);
  assert.deepEqual(batches.map(row => row.keys.length), [100,1,1]);
  assert.equal(removed.length, 0);
  await clearAccountFiles(batches);
  assert.equal(removed.length, 102);
  assert.ok(removed.every(path => ownedFile(owner,path)));
  assert.equal(ownedFile(randomUUID(),removed[0]),false);
  files.push({name:"folder/unknown.png"});
  await assert.rejects(accountFiles(admin, owner), /Unexpected inventory/);
  assert.equal(removed.length,102);
  await assert.rejects(clearAccountFiles([{storage:{remove:async()=>({error:true})},keys:[]}]), /incomplete/);
});

test("account closure requires a fresh confirmation and billing gate before any remote mutation", () => {
  const action = source("app/actions/account.ts").split("export async function deleteAccountAction")[1];
  assert.match(action, /await enforceActionLimit\("login", user.id/);
  assert.match(action, /await reauthenticatePassword\(user, password\)/);
  assert.match(action, /profileError \|\| !profile/);
  assert.ok(action.indexOf("isBetaMode() || !arePaymentsEnabled()") > 0);
  assert.ok(action.indexOf("isBetaMode()") < action.indexOf("getStripe()"));
  assert.match(action, /profile.stripe_customer_id !== customer/);
  assert.match(action, /await clearAccountFiles\(files\)[^]+await accountFiles\(admin, user.id\)[^]+deleteUser\(user.id\)/);
  assert.doesNotMatch(action, /Redirect\([^)]*\.message/);
});

test("private logo delivery handles legacy objects without exposing a public bucket URL", () => {
  const owner = randomUUID();
  const key = owner + "/logo.png";
  assert.ok(cleanLogoUrl("http://example.invalid/logo.png").error);
  assert.ok(cleanLogoUrl("https://example.invalid/logo.png").value);
  const before = process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://storage.example.invalid";
  try {
    const old = "https://storage.example.invalid/storage/v1/object/public/company-logos/" + key;
    assert.equal(companyLogoKey(owner, old), key);
    assert.equal(companyLogoSource(owner, old), "/settings/company/logo");
    assert.equal(companyLogoSource(owner, key), "/settings/company/logo");
    assert.equal(companyLogoSource(randomUUID(), old), null);
    assert.equal(companyLogoSource(randomUUID(), key), null);
    assert.equal(companyLogoSource(owner, "https://example.invalid/logo.png"), "https://example.invalid/logo.png");
    assert.equal(companyLogoSource(owner, "https://storage.example.invalid/storage/v1/object/public/company-logos/other/file.png"), null);
    assert.doesNotMatch(source("app/actions/company.ts"), /getPublicUrl/);
    const route = source("app/(private)/settings/company/logo/route.ts");
    assert.match(route, /await requireUser\(\)/);
    assert.match(route, /getPlanLimits\(profile\).companyLogo/);
    assert.match(route, /private, no-store/);
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = before;
  }
});
