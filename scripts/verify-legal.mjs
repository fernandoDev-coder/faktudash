// Run against an isolated production-like build. Never use real operator or account data.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import next from "next";

assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname, "127.0.0.1");
assert.equal(process.env.PAYMENTS_ENABLED, "false");
assert.equal(process.env.CONTACT_ENABLED, "false");
assert.equal(process.env.LEGAL_OWNER_NAME, "EntidadSinteticaQA");
assert.match(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID, /^G-[A-Z0-9]{10}$/);
const routes = ["aviso-legal", "privacidad", "cookies", "terminos"].map(kind => "/legal/" + kind);
const legacy = {
  LEGAL_TAX_ID: "NonPublicTaxQA", LEGAL_ADDRESS: "NonPublicAddressQA",
  LEGAL_REGISTRY: "NonPublicRegisterQA", LEGAL_OWNER_TYPE: "NonPublicTypeQA",
};
Object.assign(process.env, legacy, {
  LEGAL_NIF_REVIEW: "pending", LEGAL_ADDRESS_REVIEW: "pending",
  LEGAL_PUBLICATION_APPROVED: "true", LEGAL_INDEXABLE_PATHS: routes.join(","),
});
const server = createServer();
server.listen(0, "127.0.0.1");
await once(server, "listening");
const port = server.address().port;
const app = next({ dev: false, hostname: "127.0.0.1", port });
const forbidden = [...Object.values(legacy), process.env.LEGAL_OWNER_NAME, process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID];

try {
  await app.prepare();
  server.on("request", app.getRequestHandler());
  for (const locale of ["es", "en"]) {
    for (const route of [...routes, "/", "/pricing", "/contact"]) {
      const response = await fetch("http://127.0.0.1:" + port + route, {
        headers: { cookie: "faktudash_locale=" + locale }, redirect: "manual",
      });
      assert.equal(response.status, 200, route);
      const html = await response.text();
      for (const value of forbidden) assert.equal(html.includes(value), false, "Unapproved data in " + route);
      const csp = response.headers.get("content-security-policy");
      assert.ok(csp && !/google-analytics|googletagmanager/.test(csp), route);
      if (routes.includes(route)) {
        assert.match(html, /name="robots" content="noindex/);
        assert.ok(html.includes(locale === "es" ? "Borrador" : "Draft"), route);
        assert.ok(html.includes(locale === "es" ? "persona física" : "individual"), route);
        if (route.endsWith("aviso-legal")) assert.ok(html.includes(locale === "es" ? "NIF y el domicilio" : "Tax ID and address"));
        if (route.endsWith("cookies")) assert.ok(html.includes("faktudash-consent-v2"));
      }
    }
    console.log("PASS", locale, "7 responses, no identifying fields or GA, 4 drafts excluded");
  }
  const sitemap = await fetch("http://127.0.0.1:" + port + "/sitemap.xml", {redirect: "manual"});
  assert.equal(sitemap.status, 200);
  const xml = await sitemap.text();
  assert.ok(xml.includes("/pricing") && xml.includes("/contact"));
  assert.doesNotMatch(xml, /\/(legal|admin|dashboard|settings)\//);
} finally {
  server.closeAllConnections();
  server.close();
  await app.close();
}
