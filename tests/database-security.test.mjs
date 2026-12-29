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

    await t.test("logo migration requires private storage before enabling the owner policy", async () => {
      const sql = readFileSync(new URL("../supabase/migrations/20261229150000_private_company_logos.sql", import.meta.url), "utf8");
      await db.exec("begin; update storage.buckets set public=true where id='company-logos'");
      try { await assert.rejects(db.exec(sql), /Set company-logos to private/); }
      finally { await db.exec("rollback"); }
      await db.exec(sql);
    });

    await t.test("expense records and Storage paths remain private to the same owner", async () => {
      const file = a + "/" + randomUUID() + ".pdf";
      await actor(a, "aal2");
      await db.query("insert into storage.objects(bucket_id,name) values('expense-documents',$1)", [file]);
      const row = await db.query("insert into public.expense_documents(owner_id,supplier_name,issue_date,file_url) values ($1,'Fixture',current_date,$2) returning id", [a,file]);
      const lookup = () => db.query("select id from public.expense_documents where id=$1", [row.rows[0].id]);
      assert.equal((await lookup()).rows.length, 1);
      await actor(b, "aal2");
      assert.deepEqual((await lookup()).rows, []);
      assert.deepEqual((await db.query("select name from storage.objects where name=$1", [file])).rows, []);
      assert.deepEqual((await db.query("delete from storage.objects where name=$1 returning name", [file])).rows, []);
      await assert.rejects(db.query("insert into storage.objects(bucket_id,name) values('expense-documents',$1)", [file]), /row-level security/);
      await actor(a, "aal2");
      assert.equal((await db.query("select name from storage.objects where name=$1", [file])).rows.length, 1);
      await owner();
    });

    await t.test("shared contact limits reject duplicate submissions and expire", async () => {
      const key = "c".repeat(64);
      const consume = async () => (await db.query("select public.consume_rate_limit($1,1,300) as result", [key])).rows[0].result.allowed;
      await actor(a, "aal2");
      await assert.rejects(consume(), /permission denied/);
      await owner();
      assert.deepEqual(await Promise.all([consume(), consume()]), [true, false]);
      await db.query("update public.request_limits set expires_at=now() where key=$1", [key]);
      assert.equal(await consume(), true);
    });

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

    await t.test("rate N+1, independent actors, denied public calls and TTL", async () => {
      await actor(a, "aal1", "service_role");
      const key = "a".repeat(64);
      const calls = await Promise.all(Array.from({ length: 6 }, () => db.query("select public.consume_rate_limit($1,5,60) as result",[key])));
      assert.equal(calls.filter((x) => x.rows[0].result.allowed).length,5);
      assert.equal(calls[5].rows[0].result.allowed,false);
      assert.ok(calls[5].rows[0].result.retry_after > 0);
      assert.equal((await db.query("select public.consume_rate_limit($1,5,60) as r",["b".repeat(64)])).rows[0].r.allowed,true);
      await owner();
      await db.query("update public.request_limits set expires_at=now()-interval '1 second' where key=$1",[key]);
      await actor(a,"aal1","service_role");
      assert.equal((await db.query("select public.consume_rate_limit($1,5,60) as r",[key])).rows[0].r.allowed,true);
      await actor(a);
      await assert.rejects(db.query("select public.consume_rate_limit($1,5,60)",[key]), /permission denied/);
    });

    await t.test("owner isolation, admin aal1 denied, aal2 admin and no self-escalation", async () => {
      await actor(a);
      assert.deepEqual((await db.query("select id from public.communities")).rows.map((r)=>r.id),[community]);
      await assert.rejects(db.query("update public.profiles set is_super_admin=true where id=$1",[a]),/service role|permission denied/);
      assert.equal((await db.query("select is_super_admin from public.profiles where id=$1",[a])).rows[0].is_super_admin,false);
      await actor(admin);
      assert.equal((await db.query("select public.mfa_required() as r")).rows[0].r,true);
      assert.equal((await db.query("select id from public.profiles")).rows.length,0);
      await actor(admin,"aal2");
      assert.equal((await db.query("select id from public.profiles")).rows.length,0);
      await owner();
      await db.query("insert into auth.mfa_factors(user_id,status) values($1,'verified')",[admin]);
      await actor(admin,"aal2");
      assert.equal((await db.query("select id from public.profiles")).rows.length,3);
      await actor(null,"aal1","anon");
      await assert.rejects(db.query("select public.create_monthly_drafts($1,11,2026,'[]',false)",[randomUUID()]),/permission denied/);
    });

    await t.test("revoked sessions and removed admin factors reject previously elevated claims", async () => {
      await owner();
      await db.query("delete from auth.sessions where user_id=$1",[a]);
      await actor(a,"aal2");
      assert.equal((await db.query("select id from public.communities")).rows.length,0);
      await owner();
      await db.query("insert into auth.sessions(id,user_id) values($1,$2)",[sessions.get(a),a]);
      await db.query("delete from auth.mfa_factors where user_id=$1",[admin]);
      await actor(admin,"aal2");
      assert.equal((await db.query("select public.is_super_admin() as r")).rows[0].r,false);
      assert.equal((await db.query("select id from public.profiles")).rows.length,0);
    });

    await t.test("enabled factor blocks aal1 via RLS and privileged fiscal RPC", async () => {
      await owner();
      await db.query("insert into auth.mfa_factors(user_id,status) values($1,'verified')",[a]);
      await actor(a);
      assert.equal((await db.query("select id from public.communities")).rows.length,0);
      await assert.rejects(db.query("select public.issue_invoice($1)",[randomUUID()]),/MFA required/);
      await assert.rejects(db.query("select public.issue_invoice_internal($1)",[randomUUID()]),/permission denied/);
      // RLS hides the profile from the invoker before the quota trigger can admit this write.
      await assert.rejects(db.query("insert into public.communities(owner_id,name) values($1,'blocked')",[a]),
        { code: "42501", message: "profile unavailable" });
      await assert.rejects(db.query("insert into public.company_settings(owner_id) values($1)",[a]), /row-level security/);
      await actor(a,"aal2");
      assert.equal((await db.query("select id from public.communities")).rows.length,1);
    });

    await t.test("monthly retries return same IDs, duplicates need confirmation, plan and ownership hold", async () => {
      await actor(a,"aal2");
      const op=randomUUID();
      const rows=JSON.stringify([{ community_id:community,amount:120,vat_rate:21,subject:"Maintenance",notes:null }]);
      const sql="select public.create_monthly_drafts($1,11,2026,$2::jsonb,$3) as ids";
      const responses=await Promise.all(Array.from({length:3},()=>db.query(sql,[op,rows,false])));
      assert.deepEqual(responses[0].rows,responses[1].rows);
      assert.deepEqual(responses[1].rows,responses[2].rows);
      assert.equal((await db.query("select total from public.invoices")).rows[0].total,"145.20");
      assert.equal((await db.query("select count(*)::int as n from public.invoice_items")).rows[0].n,1);
      await assert.rejects(db.query(sql,[randomUUID(),rows,false]),/duplicate confirmation/);
      await db.query(sql,[randomUUID(),rows,true]);
      assert.equal((await db.query("select count(*)::int as n from public.invoices")).rows[0].n,2);
      await assert.rejects(db.query(sql,[op,rows,true]),/idempotency key reused/);
      await assert.rejects(db.query(sql,[randomUUID(),JSON.stringify([{community_id:foreign,amount:1,vat_rate:21,subject:"bad"}]),true]),/community not owned/);
      await actor(b);
      await assert.rejects(db.query(sql,[randomUUID(),rows,true]),/Premium required/);
    });

    await t.test("mid-batch failure rolls back drafts, items, audit and operation", async () => {
      await actor(a,"aal2");
      const second=randomUUID();
      await db.query("insert into public.communities(id,owner_id,name) values($1,$2,'second')",[second,a]);
      const op=randomUUID();
      const row={community_id:community,amount:120,vat_rate:21,subject:"Maintenance"};
      const sql="select public.create_monthly_drafts($1,12,2026,$2::jsonb,true) as ids";
      await assert.rejects(db.query(sql,[op,JSON.stringify([row,{...row,community_id:second,amount:-1}])]),/invalid monthly row/);
      assert.equal((await db.query("select count(*)::int as n from public.invoices where month=12")).rows[0].n,0);
      const success=await db.query(sql,[op,JSON.stringify([row,{...row,community_id:second}])]);
      assert.equal(success.rows[0].ids.length,2);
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

    await t.test("Pro 50/100, Premium, logo policy and lossless downgrade", async () => {
      async function changePlan(plan) {
        await owner();
        await db.query("update public.profiles set plan=$1 where id=$2", [plan, b]);
        await actor(b);
      }
      const logo = "insert into storage.objects(bucket_id,name) values('company-logos',auth.uid()::text||'/demo.png')";
      const company = "insert into public.company_settings(owner_id,fiscal_name,logo_url) values(auth.uid(),'Demo','https://example.test/a.png')";
      await actor(b);
      await assert.rejects(db.exec(logo), /row-level security/);
      await assert.rejects(db.exec(company), /logo requires/);
      await changePlan("pro");
      await db.exec(logo);
      assert.equal((await db.query("select name from storage.objects where bucket_id='company-logos'")).rows.length, 1);
      await actor(a, "aal2");
      assert.deepEqual((await db.query("select name from storage.objects where bucket_id='company-logos'")).rows, []);
      await owner();
      assert.equal((await db.query("select public from storage.buckets where id='company-logos'")).rows[0].public, false);
      await actor(b);
      await db.exec(company);
      const clients = (n) => db.query("insert into public.communities(owner_id,name) select auth.uid(),'Extra '||i from generate_series(1,$1::int) i", [n]);
      const docs = (n) => db.query(`insert into public.invoices(owner_id,community_id,invoice_number,invoice_date,month,year,subject)
        select auth.uid(),$1,'P-'||i,current_date,2,2026,'Test' from generate_series(1,$2::int) i`, [foreign, n]);
      // The preceding starter test created 5 clients and 20 documents.
      await clients(45);
      await docs(80);
      await assert.rejects(clients(1), /plan limit/);
      await assert.rejects(docs(1), /plan limit/);
      await changePlan("premium");
      await clients(2);
      await docs(2);
      await changePlan("starter");
      await assert.rejects(clients(1), /plan limit/);
      await assert.rejects(docs(1), /plan limit/);
      await assert.rejects(db.exec("update public.company_settings set logo_url='https://example.test/b.png'"), /logo requires/);
      await db.exec("update public.company_settings set fiscal_name='Existing'");
      // The settings form upserts all fields, including the existing logo after a downgrade.
      const upsert = company + " on conflict (owner_id) do update set fiscal_name=excluded.fiscal_name, logo_url=excluded.logo_url";
      await db.exec(upsert);
      await assert.rejects(db.exec(upsert.replace("a.png", "changed.png")), /logo requires/);
      const { rows } = await db.query(`select (select count(*)::int from public.communities) as clients,
        (select count(*)::int from public.invoices) as docs, logo_url from public.company_settings`);
      assert.deepEqual(rows, [{clients:52, docs:102, logo_url:"https://example.test/a.png"}]);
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
    await t.test("all public tables enforce RLS and no anonymous role can write", async () => {
      await owner();
      const relations = await db.query(`
        select c.relname, c.relrowsecurity,
          has_table_privilege('anon', c.oid, 'insert,update,delete,truncate') as anon_write
        from pg_class c join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='public' and c.relkind in ('r','p')
      `);
      assert.ok(relations.rows.length >= 12);
      for (const table of relations.rows) {
        assert.equal(table.relrowsecurity, true, table.relname);
        assert.equal(table.anon_write, false, table.relname);
      }
    });

    await t.test("restore the migrated synthetic database in an independent instance", async () => {
      await owner();
      const inventory = `select
        (select count(*)::int from auth.users) as identities,
        (select count(*)::int from public.invoices) as invoices,
        (select count(*)::int from public.expense_documents) as expenses,
        (select count(*)::int from public.communities) as clients,
        (select count(*)::int from public.fiscal_records) as fiscal,
        (select count(*)::int from storage.objects) as objects,
        (select count(*)::int from public.billing_events) as events`;
      const expected = (await db.query(inventory)).rows[0];
      assert.ok(expected.invoices > 0 && expected.clients > 0 && expected.events > 0);
      const restored = new PGlite({ extensions: { pgcrypto }, loadDataDir: await db.dumpDataDir() });
      try {
        assert.deepEqual((await restored.query(inventory)).rows[0], expected);
        await restored.query("select set_config('request.jwt.claims',$1,false)", [
          JSON.stringify({ sub: b, role: "authenticated", session_id: sessions.get(b) }),
        ]);
        await restored.exec("set role authenticated");
        assert.deepEqual((await restored.query("select id from public.invoices where owner_id=$1", [a])).rows, []);
        await restored.exec("reset role");
        await restored.exec("insert into public.billing_events(event_id,type,payload) values('evt_restore','test','{}')");
        assert.deepEqual((await db.query(inventory)).rows[0], expected);
      } finally { await restored.close(); }
    });
  } finally { await db.close(); }
});
