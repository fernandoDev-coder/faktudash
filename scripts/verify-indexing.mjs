// Smoke test the built Next app on an ephemeral loopback port, without real accounts or external services.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import next from "next";

const publicBuild = process.argv.includes("--public-build");
const origin = "https://www.faktudash.com";
const commercial = ["/", "/pricing", "/contact", "/support"];
const legal = ["/legal/aviso-legal", "/legal/cookies", "/legal/privacidad", "/legal/terminos", "/legal/beta", "/legal/encargo"];
Object.assign(process.env, {
  NODE_ENV: "production", APP_ENV: publicBuild ? "production" : "test",
  VERCEL_ENV: publicBuild ? "production" : "development",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1", NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-only",
  NEXT_PUBLIC_SITE_URL: origin, BETA_MODE: "true", CONTACT_ENABLED: "false",
  LEGAL_PUBLICATION_APPROVED: "false", LEGAL_INDEXABLE_PATHS: "", VERIFIED_CONTACT_CHANNELS: "",
  PAYMENTS_ENABLED: "false", STRIPE_LIVE_ENABLED: "false",
});

const server = createServer();
server.listen(0, "127.0.0.1");
await once(server, "listening");
const port = server.address().port;
const app = next({ dev: false, hostname: "127.0.0.1", port });

async function read(path, status = 200) {
  const response = await fetch("http://127.0.0.1:" + port + path, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, status, path);
  return response;
}

function checkLinks(html, path) {
  const links = [];
  for (const [, raw] of html.matchAll(/\b(?:href|src|action)="([^"]+)"/g)) {
    const url = new URL(raw.replaceAll("&amp;", "&"), origin + path);
    if (url.origin !== origin) continue;
    assert.doesNotMatch(url.pathname, /^\/(?:&|%26)/i, path);
    links.push(url.pathname + url.search);
  }
  return links;
}

try {
  await app.prepare();
  server.on("request", app.getRequestHandler());
  const sitemap = await (await read("/sitemap.xml")).text();
  const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]).sort();
  assert.deepEqual(urls, publicBuild ? commercial.map(path => origin + path).sort() : []);
  const robots = await (await read("/robots.txt")).text();
  if (publicBuild) {
    assert.match(robots, /^Allow: \/$/m);
    assert.ok(robots.includes("Sitemap: " + origin + "/sitemap.xml"));
    for (const [, rule] of robots.matchAll(/^Disallow: (\S+)/gm)) {
      for (const path of [...commercial, "/icon.svg", "/favicon.ico"]) assert.ok(!path.startsWith(rule), path);
    }
  } else assert.match(robots, /^Disallow: \/$/m);

  await read("/&", 404);
  for (const [path, type] of [["/favicon.ico", /^image\/(?:x-icon|vnd\.microsoft\.icon)/], ["/icon.svg", /^image\/svg\+xml/], ["/opengraph-image", /^image\/png/]]) {
    const image = await read(path);
    assert.match(image.headers.get("content-type"), type);
    assert.ok((await image.arrayBuffer()).byteLength > 0);
  }

  for (const path of [...commercial, ...legal, "/contact?reason=access&plan=pro"]) {
    const response = await read(path);
    const html = await response.text();
    const canonical = path.split("?")[0];
    const index = publicBuild && commercial.includes(canonical);
    assert.ok(/<title>[^<]+<\/title>/.test(html), path);
    assert.ok(/<meta name="description" content="[^"]+"/.test(html), path);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
    const canonicalLinks = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    assert.deepEqual(canonicalLinks.map(m => new URL(m[1]).href), [origin + canonical]);
    assert.equal(new URL(html.match(/<meta property="og:url" content="([^"]+)"/)?.[1]).href, origin + canonical);
    const directives = Array.from(html.matchAll(/name="robots" content="([^"]+)"/g), m => m[1]);
    assert.deepEqual(directives, [index ? "index, follow" : publicBuild ? "noindex, follow" : "noindex, nofollow"], path);
    // Even the production-like fixture is served on localhost, which stays excluded.
    assert.match(response.headers.get("x-robots-tag"), /noindex/);
    const links = checkLinks(html, path);
    if (path === "/") {
      const href = html.match(/<link rel="icon" href="([^"]+)"/)?.[1];
      assert.ok(href?.startsWith("/"), "missing local icon");
      assert.equal(new URL(href, origin).pathname, "/favicon.ico");
      const icon = await read(href);
      assert.match(icon.headers.get("content-type"), /^image\//);
    }
    if (commercial.includes(path)) {
      assert.ok(links.includes("/pricing") && links.includes("/contact"), path);
    }
    if (path === "/" || path === "/pricing") {
      for (const plan of ["starter", "pro", "premium"]) assert.ok(links.includes("/contact?reason=access&plan=" + plan));
    }
  }

  for (const path of ["/dashboard", "/clients", "/invoices", "/settings/account", "/admin/users"]) {
    const response = await read(path);
    const html = await response.text();
    assert.ok(/name="robots" content="noindex/.test(html), path);
    assert.ok(/(?:NEXT_REDIRECT;replace;|url=)\/login/.test(html), path);
  }
  for (const path of ["/settings/company/logo", "/expenses/00000000-0000-4000-8000-000000000001/download"]) {
    const response = await read(path, 307);
    assert.equal(new URL(response.headers.get("location"), origin).pathname, "/login");
  }
  console.log("Indexing checks passed", publicBuild ? "(production-like build on loopback)" : "(non-public build)");
} finally {
  server.closeAllConnections();
  server.close();
  await app.close();
}
