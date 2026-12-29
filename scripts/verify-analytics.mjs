// Test a local build only. No browser request leaves loopback, including the Google tag.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import path from "node:path";
import { pathToFileURL } from "node:url";
import next from "next";
import { canonical, consentKey, recordDecision } from "../lib/measurement.ts";
import { measurementId } from "../lib/analytics-config.ts";

const id = measurementId();
assert.equal(process.env.LEGAL_OWNER_NAME,"EntidadSinteticaQA","Use the synthetic publisher only");
assert.ok(id, "Supply the production-only measurement ID to the isolated local build and this test");
assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname, "127.0.0.1");
assert.equal(process.env.PAYMENTS_ENABLED, "false");
assert.equal(process.env.CONTACT_ENABLED, "false");

const runtime = path.join(process.env.FAKTUDASH_BROWSER_TOOLS, "node_modules/playwright/index.mjs");
const engines = await import(pathToFileURL(runtime));
const server = createServer();
server.listen(0, "127.0.0.1");
await once(server, "listening");
const port = server.address().port;
const app = next({ dev: false, hostname: "127.0.0.1", port });
const loopback = "http://127.0.0.1:" + port;
const preview = "https://preview.invalid";
const leak = "synthetic-private-marker";

async function check(browser) {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
  const external = [];
  const failures = [];
  const events = [];
  await ctx.exposeBinding("recordTag", (_source, command) => events.push(command));
  await ctx.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if ([canonical, preview].includes(url.origin) && req.method() === "GET") {
      const headers = {};
      for (const [k,v] of Object.entries(req.headers())) {
        if (k === "rsc" || k === "accept" || k.startsWith("next-")) headers[k] = v;
      }
      const res = await fetch(loopback + url.pathname + url.search, { headers, redirect: "manual" });
      const reply = Object.fromEntries(res.headers);
      for (const key of ["connection", "transfer-encoding", "content-length", "content-encoding", "set-cookie"]) delete reply[key];
      if (reply.location?.startsWith(loopback + "/")) reply.location = url.origin + reply.location.slice(loopback.length);
      return route.fulfill({ status: res.status, headers: reply, body: Buffer.from(await res.arrayBuffer()) });
    }
    external.push({ target: url.href, referrer: req.headers().referer, payload: req.postData() });
    if (url.href === "https://www.googletagmanager.com/gtag/js?id=" + id) {
      return route.fulfill({ contentType: "application/javascript", body: `
        document.cookie = "_ga=fixture; Path=/; Secure; SameSite=Lax";
        const record = args => window.recordTag(Array.from(args));
        window.dataLayer.forEach(record);
        window.dataLayer.push = record;` });
    }
    return route.abort();
  });
  const page = await ctx.newPage();
  const pending = new Set();
  let lastActivity = Date.now();
  page.on("request",request=>{ pending.add(request); lastActivity = Date.now(); });
  const finished = request=>{ pending.delete(request); lastActivity = Date.now(); };
  page.on("requestfinished",finished);
  page.on("requestfailed",finished);
  page.on("pageerror", err => failures.push([new URL(page.url()).pathname, err.name]));
  const dialog = page.locator("dialog.consent[open]");
  const frames = page.locator('iframe[title="Analytics"]');
  const views = () => events.filter(e => e[0] === "event" && e[1] === "page_view");
  const cookies = async () => (await ctx.cookies()).filter(c => c.name.startsWith("_ga"));
  // Wait for late Next prefetches before replacing a document. WebKit reports
  // aborted first-party requests as page errors if a prefetch is interrupted.
  const settle = async () => {
    await page.waitForLoadState("networkidle");
    const destination = new URL(page.url()).pathname;
    if (browser.browserType().name() !== "webkit" && !destination.startsWith("/legal/")) return;
    const started = Date.now();
    while (pending.size || Date.now() - Math.max(started, lastActivity) < 1400) {
      assert.ok(Date.now() - started < 20000, "First-party requests did not settle on " + destination);
      await page.waitForTimeout(100);
    }
  };
  const go = async route => {
    // Private documents can commit a streamed redirect before their load event.
    const requiresLogin = ["/dashboard","/clients","/invoices","/settings/company","/admin/users"].includes(route);
    await page.goto(canonical + route, {waitUntil: requiresLogin ? "commit" : "load"});
    if (requiresLogin) await page.waitForURL(url => url.origin === canonical && url.pathname === "/login");
    await settle();
  };
  const button = name => page.getByRole("button", {name, exact:true}).first();
  const settings = async () => {
    await button("Configurar cookies").click();
    await dialog.waitFor();
  };
  const waitForCount = async n => {
    for (let i=0; i<80 && views().length<n; i++) await page.waitForTimeout(50);
    assert.equal(views().length,n,"One manual page_view per eligible visit");
  };
  const quiet = async n => {
    await page.waitForTimeout(200);
    assert.equal(external.length,n,"Unexpected outbound request at "+new URL(page.url()).pathname);
    assert.equal(await frames.count(),0);
  };
  try {
    for (const path of ["aviso-legal", "privacidad", "cookies", "terminos"]) {
      await go("/legal/" + path);
      const main = await page.locator("main").innerText();
      assert.ok(main.includes("persona física"), path);
      if (path === "aviso-legal" || path === "privacidad") assert.ok(main.includes("EntidadSinteticaQA"));
      if (path === "privacidad") assert.ok(main.includes("dos meses"));
      const html = await page.content();
      for (const marker of [process.env.LEGAL_TAX_ID, process.env.LEGAL_ADDRESS, process.env.LEGAL_REGISTRY]) {
        if (marker) assert.equal(html.includes(marker), false, "Private marker in " + path);
      }
      await quiet(0);
    }
    await page.evaluate(saved=>{
      localStorage.setItem("faktudash-consent-v1", JSON.stringify(saved));
    },recordDecision(true));
    await go("/?q=" + leak + "#" + leak);
    await dialog.waitFor({timeout:8000});
    await quiet(0);
    assert.equal((await cookies()).length,0);
    assert.equal(await page.locator('link[rel="preconnect"][href*="google"],link[rel="dns-prefetch"][href*="google"],script[src*="googletagmanager"]').count(),0);
    await button("Cerrar").click();
    await quiet(0);
    await go("/pricing");
    await dialog.waitFor();
    await button("Configurar preferencias").click();
    assert.equal(await dialog.locator('input:not(:disabled)').isChecked(),false);
    await button("Guardar preferencias").click();
    await quiet(0);
    await settings();
    await button("Rechazar todas").click();
    await go("/pricing");
    await go("/contact?name=" + leak);
    await quiet(0);
    assert.equal((await cookies()).length,0);
    const second = await ctx.newPage();
    await second.goto(canonical+"/legal/cookies");
    await go("/?email=" + leak);
    await settings();
    await button("Aceptar todas").click();
    await waitForCount(1);
    assert.equal(external.length,1);
    assert.equal(await frames.count(),1);
    const config = events.find(command => command[0] === "config");
    assert.equal(config[1],id);
    assert.equal(config[2].send_page_view,false);
    assert.equal(config[2].allow_google_signals,false);
    assert.equal(config[2].allow_ad_personalization_signals,false);
    assert.equal(events[0][2].analytics_storage,"denied");
    assert.equal(events[0][2].ad_storage,"denied");
    assert.equal(events[0][2].ad_user_data,"denied");
    assert.equal(events[0][2].ad_personalization,"denied");
    assert.equal(events[1][2].analytics_storage,"granted");
    assert.equal(views()[0][2].page_location,canonical + "/");
    await page.evaluate(() => window.dispatchEvent(new Event("faktudash:sync")));
    await page.locator('main a[href="/pricing"]').first().click();
    await page.waitForURL(canonical+"/pricing");
    await waitForCount(2);
    await settle();
    assert.equal(views()[1][2].page_location,canonical+"/pricing");
    await page.evaluate(value => history.pushState({}, "", "/pricing?name=" + value + "#section"), leak);
    await page.waitForTimeout(300);
    assert.equal(external.length,1,"Do not re-import gtag on SPA navigation");
    assert.equal(events.filter(e=>e[0]==="config").length,1);
    assert.equal(views().length,2);
    assert.equal(await frames.count(),1);
    await page.evaluate(()=>history.pushState({}, "", "/dashboard"));
    await frames.waitFor({state:"detached"});
    await quiet(1);
    for(const path of ["/dashboard","/admin","/admin/users","/clients","/invoices","/settings/company","/login","/legal/cookies"]) {
      await go(path);
      await quiet(1);
    }
    assert.equal(views().length,2);
    await page.evaluate(()=>history.pushState({}, "", "/register"));
    await quiet(1);
    // Closed beta redirects /register to a public page. Only its final clean path is eligible.
    await go("/register");
    const redirected = new URL(page.url()).pathname === "/contact";
    const offset = redirected ? 1 : 0;
    if (redirected) {
      await waitForCount(3);
      assert.equal(views()[2][2].page_location,canonical + "/contact");
      assert.equal(external.length,2);
    } else {
      assert.equal(new URL(page.url()).pathname,"/register");
      await quiet(1);
    }
    await go("/contact?reason=" + leak);
    await waitForCount(3 + offset);
    await page.reload({waitUntil:"networkidle"});
    await waitForCount(4 + offset);
    assert.equal(external.length,3 + offset);
    assert.equal(await frames.count(),1);
    assert.ok((await cookies()).length);
    // Withdrawal in a separate tab must also destroy the tag in this one.
    await second.getByRole("button",{name:"Configurar cookies",exact:true}).first().click();
    await second.getByRole("button",{name:"Rechazar todas",exact:true}).click();
    await frames.waitFor({state:"detached"});
    await second.close();
    await quiet(3 + offset);
    assert.equal((await cookies()).length,0);
    await go("/");
    await quiet(3 + offset);
    await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({analytics:true,expires:1})),consentKey);
    await go("/");
    await dialog.waitFor();
    await quiet(3 + offset);
    await page.goto(preview+"/");
    await settle();
    await page.evaluate(([key,decision])=>localStorage.setItem(key,JSON.stringify(decision)),[consentKey,recordDecision(true)]);
    await page.reload({waitUntil:"networkidle"});
    await quiet(3 + offset);
    assert.equal(await dialog.count(),0);
    assert.ok(views().every(e=>[canonical+"/",canonical+"/pricing",canonical+"/contact"].includes(e[2].page_location)));
    assert.ok(external.every(r=>!r.referrer && !r.payload));
    for (const marker of [leak, "EntidadSinteticaQA", process.env.LEGAL_TAX_ID, process.env.LEGAL_ADDRESS]) {
      assert.equal(JSON.stringify([events,external]).includes(marker),false);
    }
    assert.deepEqual(failures,[]);
    console.log("PASS",browser.browserType().name(),{before:0,rejected:0,private:0,afterWithdrawal:0,spaScripts:1,views:views().length});
  } finally { await ctx.close(); }
}

try {
  await app.prepare();
  server.on("request",app.getRequestHandler());
  for(const name of ["webkit","chromium","firefox"]) {
    const browser = await engines[name].launch();
    try { await check(browser); } finally { await browser.close(); }
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  server.closeAllConnections();
  server.close();
  await app.close();
}
