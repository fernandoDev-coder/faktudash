import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

// Real PostgreSQL SQL/RLS in an ephemeral local WASM database. Auth and Storage
// scaffolding emulate Supabase's roles; this does not replace hosted Auth tests.
test("security migrations execute against PostgreSQL and enforce access/atomicity", async (t) => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create schema storage; create schema extensions;
      create table auth.users(id uuid primary key, email text);
      create table auth.sessions(id uuid primary key, user_id uuid);
      create table auth.mfa_factors(id uuid primary key default gen_random_uuid(), user_id uuid, status text);
      create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
      create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
      create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
      grant usage on schema auth, storage to anon,authenticated,service_role;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
      alter table storage.objects enable row level security;
      grant select,insert,update,delete on storage.objects to anon,authenticated;
      create function storage.foldername(text) returns text[] language sql immutable as $$ select string_to_array($1,'/') $$;
    `);
    await db.exec(readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8"));
    for (const name of readdirSync(new URL("../supabase/migrations/", import.meta.url)).sort()) {
      if (name.endsWith(".sql")) await db.exec(readFileSync(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8"));
    }
    const a = randomUUID(), b = randomUUID(), admin = randomUUID();
    const sessions = new Map([a,b,admin].map((id) => [id, randomUUID()]));
    const community = randomUUID(), foreign = randomUUID();
    await db.query("insert into auth.users(id,email) values($1,'a@example.test'),($2,'b@example.test'),($3,'admin@example.test')", [a,b,admin]);
    for (const [id, session] of sessions) await db.query("insert into auth.sessions(id,user_id) values($1,$2)", [session,id]);
    await db.query("update public.profiles set plan='premium' where id=$1", [a]);
    await db.query("update public.profiles set is_super_admin=true where id=$1", [admin]);
    await db.query("insert into public.communities(id,owner_id,name) values($1,$2,'A'),($3,$4,'B')", [community,a,foreign,b]);
    async function actor(id, aal = "aal1", role = "authenticated") {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({ sub: id, aal, role, session_id: sessions.get(id) })]);
      await db.exec(`set role ${role}`);
    }
    async function owner() {
      await db.exec("reset role");
      await db.exec("select set_config('request.jwt.claims','{}',false)");
    }

    await t.test("document writes preserve owner isolation, exact VAT, locked state and rollback", async () => {
      const row = { community_id: community, document_type: "invoice", invoice_number: "D-1",
        invoice_date: "2026-01-02", month: 1, year: 2026, status: "draft", subject: "Demo",
        amount: 21.5, vat_rate: 21, vat_amount: 4.52, total: 26.02,
        items: [{ description: "Demo", amount: 21.5, vat_rate: 21, vat_amount: 4.52, total: 26.02, sort_order: 0 }] };
      const save = (rows, id = null) => db.query("select public.save_documents($1::jsonb,$2) as ids", [JSON.stringify(rows), id]);
      await actor(null, "aal1", "anon");
      await assert.rejects(save([row]), /permission denied/);
      await actor(a, "aal2");
      await assert.rejects(save([{ ...row, community_id: foreign }]), /customer unavailable/);
      const bad = { ...row, items: [{ ...row.items[0], vat_amount: 4.51 }] };
      await assert.rejects(save([row, bad]), /inconsistent totals/);
      assert.equal((await db.query("select id from public.invoices")).rows.length, 0);
      const [id] = (await save([row])).rows[0].ids;
      await assert.rejects(save([{ ...bad, subject: "Changed" }], id), /inconsistent totals/);
      assert.equal((await db.query("select subject from public.invoices where id=$1",[id])).rows[0].subject,"Demo");
      assert.equal((await db.query("select vat_amount from public.invoice_items")).rows[0].vat_amount,"4.52");
      await actor(b);
      assert.equal((await db.query("select id from public.invoices")).rows.length, 0);
      assert.equal((await db.query("delete from public.communities where id=$1 returning id",[community])).rows.length,0);
      assert.equal((await db.query("update public.invoice_items set amount=5 returning id")).rows.length,0);
      await assert.rejects(save([{ ...row, community_id: foreign }], id), /document unavailable/);
      await assert.rejects(db.query("update public.profiles set plan='premium' where id=$1",[b]), /permission denied/);
      await assert.rejects(db.query("insert into storage.objects(bucket_id,name) values('company-logos',$1)",[a+"/logo.png"]), /row-level security/);
      await assert.rejects(db.query("select public.claim_billing_event('evt_test')"), /permission denied/);
      await actor(a, "aal2");
      assert.deepEqual((await save([{ ...row, subject: "Edited" }], id)).rows[0].ids,[id]);
      await assert.rejects(db.query("update public.invoices set document_type='budget' where id=$1",[id]), /immutable document type/);
      await assert.rejects(db.query("update public.invoices set status='issued' where id=$1",[id]), /issue_invoice/);
      await assert.rejects(db.query("update public.invoice_items set invoice_id=$1",[randomUUID()]), /immutable line parent/);
      await db.query("delete from public.invoices where id=$1",[id]);
    });

    await t.test("authenticated table writes obey plan limits and cannot backdate documents", async () => {
      await actor(b);
      await db.exec("insert into public.communities(owner_id,name) select auth.uid(), 'Client '||i from generate_series(1,4) i");
      await assert.rejects(db.exec("insert into public.communities(owner_id,name) values(auth.uid(),'Extra')"), /plan limit/);
      const insert = `insert into public.invoices(owner_id,community_id,invoice_number,invoice_date,month,year,subject,created_at)
        select auth.uid(),$1,'D-'||i,current_date,1,2026,'Test',now()-interval '2 months' from generate_series(1,20) i`;
      await db.query(insert,[foreign]);
      await assert.rejects(db.query(insert,[foreign]), /plan limit/);
      await assert.rejects(db.exec("update public.invoices set created_at=now()-interval '2 months'"), /immutable creation time/);
    });

    await t.test("fiscal issuance rejects direct tampering, locks lines and permits cancellation", async () => {
      await actor(a, "aal2");
      await db.query("insert into public.company_settings(owner_id,fiscal_name,tax_id,address) values($1,'Demo','00000000T','Demo')",[a]);
      const { rows: [{ id }] } = await db.query(`insert into public.invoices(owner_id,community_id,community_name,community_address,community_tax_id,
        invoice_number,invoice_date,month,year,subject,amount,vat_amount,total)
        values($1,$2,'A','Demo','00000000T','D-2',current_date,1,2026,'Demo',10,1,11) returning id`,[a,community]);
      await db.query("insert into public.invoice_items(owner_id,invoice_id,description,amount,vat_rate,vat_amount,total) values($1,$2,'Demo',10,21,1,11)",[a,id]);
      await assert.rejects(db.query("select public.issue_invoice($1)",[id]), /inconsistent fiscal totals/);
      await db.query("update public.invoice_items set vat_rate=10 where invoice_id=$1",[id]);
      await db.query("select public.issue_invoice($1)",[id]);
      await assert.rejects(db.query("delete from public.invoice_items where invoice_id=$1",[id]), /factura emitida/);
      await db.query("select public.cancel_invoice($1,'Synthetic test cancellation')",[id]);
      assert.equal((await db.query("select status from public.invoices where id=$1",[id])).rows[0].status,"cancelled");
      assert.equal((await db.query("select id from public.fiscal_records where invoice_id=$1",[id])).rows.length,2);
    });

    await t.test("webhook leases reject concurrent processing and accept retry after failure", async () => {
      await owner();
      await db.exec("insert into public.billing_events(event_id,type,payload) values('evt_test','test','{}')");
      await actor(a,"aal1","service_role");
      const first=(await db.query("select public.claim_billing_event('evt_test') as r")).rows[0].r;
      assert.equal(first.status,"acquired");
      assert.equal((await db.query("select public.claim_billing_event('evt_test') as r")).rows[0].r.status,"busy");
      await db.query("select public.finish_billing_event('evt_test',$1,'synthetic failure')",[first.token]);
      const retry=(await db.query("select public.claim_billing_event('evt_test') as r")).rows[0].r;
      assert.equal(retry.status,"acquired");
      await db.query("select public.finish_billing_event('evt_test',$1)",[retry.token]);
      assert.equal((await db.query("select public.claim_billing_event('evt_test') as r")).rows[0].r.status,"done");
    });
  } finally { await db.close(); }
});
