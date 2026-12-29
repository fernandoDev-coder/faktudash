// Run against a local production build. Install playwright in FAKTUDASH_BROWSER_TOOLS.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";

const { chromium } = await import(pathToFileURL(path.join(process.env.FAKTUDASH_BROWSER_TOOLS, "node_modules/playwright/index.mjs")));
const base = process.env.UI_BASE_URL || "http://127.0.0.1:3100";
assert.match(base, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const out = process.env.UI_OUTPUT_DIR || "docs/private/ui-evidence";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
const results = [];
try {
  for (const locale of ["es", "en"]) {
    for (const theme of ["light", "dark"]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme, reducedMotion: "reduce" });
      await context.addCookies([{ name: "faktudash_locale", value: locale, url: base }]);
      // Dark mode follows an explicit saved choice, even when the OS is dark.
      if (theme === "dark") await context.addInitScript(() => localStorage.setItem("faktudash-theme", "dark"));
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.name));
      for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        for (const route of ["/", "/pricing", "/demo", "/contact", "/support", "/legal/cookies", "/register", "/not-a-real-route"]) {
          const response = await page.goto(base + route);
          await page.waitForLoadState("networkidle");
          assert.equal(response.status(), route === "/not-a-real-route" ? 404 : 200, `${route} status`);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
          assert.equal(overflow, false, `${locale}/${theme}/${width}/${route} overflow`);
          assert.equal(await page.locator("html").getAttribute("lang"), locale);
          assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
          if (route === "/demo") {
            const exit = page.getByRole("link", { name: locale === "es" ? "Salir de la demo" : "Exit demo" });
            assert.equal(await exit.getAttribute("href"), "/");
            assert.ok(await exit.evaluate((el) => {
              const box = el.getBoundingClientRect();
              const parent = el.parentElement.getBoundingClientRect();
              return box.width > 0 && box.height >= 40 && box.left >= parent.left && box.right <= parent.right
                && box.top >= parent.top && box.bottom <= parent.bottom && el.scrollWidth <= el.clientWidth;
            }), `Exit link bounds at ${width}`);
          }
          if (width === 390 && ["/", "/demo", "/contact"].includes(route)) {
            await page.screenshot({ path: `${out}/${locale}-${theme}-${route.slice(1) || "home"}.png`, fullPage: true });
          }
          results.push({ locale, theme, width, route, status: response.status(), overflow });
        }
      }
      assert.deepEqual(errors, [], `${locale}/${theme} runtime errors`);
      await context.close();
    }
  }
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(base + "/");
  await page.locator(".hero-action").click();
  await page.waitForURL(base + "/contact?reason=access");
  await page.goto(base + "/demo");
  await page.waitForURL(base + "/demo");
  const amount = page.locator('[name="draft_item_amount"]');
  const vat = page.locator('[name="draft_item_vat"]');
  const totals = page.locator("dl[aria-live]");
  assert.match(await totals.innerText(), /145,20/);
  await amount.first().fill("100,50");
  await vat.first().fill("10");
  assert.match(await totals.innerText(), /110,55/);
  await page.getByRole("button", { name: "Añadir concepto" }).click();
  const second = page.locator('[name="draft_item_description"]').nth(1);
  await page.waitForFunction(() => document.activeElement === document.querySelectorAll('[name="draft_item_description"]')[1]);
  await second.fill("Visita técnica " + "Á".repeat(150));
  await amount.nth(1).fill("10");
  assert.match(await totals.innerText(), /122,65/);
  await vat.nth(1).fill("101");
  assert.equal(await vat.nth(1).evaluate((el) => el.checkValidity()), false);
  assert.match(await totals.innerText(), /—/);
  await page.getByRole("button", { name: /Quitar.*2/ }).click();
  assert.match(await totals.innerText(), /110,55/);
  await page.getByRole("button", { name: "Restablecer ejemplo" }).click();
  assert.match(await totals.innerText(), /145,20/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
  await page.getByRole("link", { name: "Facturación mensual", exact: true }).click();
  await page.waitForURL(base + "/demo#monthly-demo");
  await page.getByRole("button", { name: "Simular borradores" }).click();
  await page.getByRole("heading", { name: /2 borradores simulados/ }).waitFor();
  assert.match(await page.locator("#monthly-demo").innerText(), /363,00/);
  await page.locator('[name="amount_alameda"]').fill("100");
  assert.equal(await page.getByRole("heading", { name: /borradores simulados/ }).count(), 0);
  await page.getByRole("button", { name: "Simular borradores" }).click();
  assert.match(await page.locator("#monthly-demo").innerText(), /338,80/);
  await page.getByRole("button", { name: "Reiniciar demo" }).click();
  assert.equal(await page.getByRole("heading", { name: /borradores simulados/ }).count(), 0);
  await page.getByRole("link", { name: "Salir de la demo" }).click();
  await page.waitForURL(base + "/");
  await page.goto(base + "/contact?secret=must-not-share");
  await page.getByRole("button", { name: "Configurar cookies" }).click();
  await page.locator(".consent[open]").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Configurar cookies");
  if (await page.locator("input[name=name]").count()) {
    await page.route("**/api/contact", route => route.fulfill({ json: { accepted: true } }));
    await page.fill("input[name=name]", "   ");
    await page.fill("input[name=email]", "fictional@example.test");
    await page.fill("textarea", "A fictional message with enough characters.");
    await page.getByRole("button", { name: "Enviar mensaje" }).click();
    assert.match(await page.locator("form p[role=status]").innerText(), /Revisa/);
    await page.fill("input[name=name]", "Fictional user");
    await page.fill("textarea", "line\n".repeat(60));
    await page.waitForTimeout(600);
    const tall = await page.locator("textarea").evaluate(el => el.clientHeight);
    assert.ok(tall <= 384 && tall > 250);
    await page.fill("textarea", "A fictional message with enough characters.");
    assert.ok(await page.locator("textarea").evaluate(el => el.clientHeight) < tall);
    await page.locator("textarea").press("Alt+h");
    assert.match(page.url(), /contact/);
    await page.getByRole("button", { name: "Enviar mensaje" }).click();
    await page.getByText(/ha aceptado tu mensaje/).waitFor();
  } else {
    await page.getByText(/formulario no está disponible/).waitFor();
  }
  assert.equal(await page.evaluate(() => localStorage.getItem("faktudash-contact-es")), null);
  await page.locator("h1").click();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), "BUTTON");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog[open], [role="dialog"]'))), true);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await dialog.count(), 0);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text) => { window.__copied = text; } } });
  });
  await page.getByRole("button", { name: "Herramientas rápidas", exact: true }).click();
  await page.getByRole("button", { name: /Compartir/, exact: false }).last().click();
  const shared = await page.evaluate(() => window.__copied);
  assert.ok(shared && !shared.includes("secret="));
  assert.equal(new URL(shared).pathname, "/contact");
  await page.evaluate(() => Object.defineProperty(navigator, "share", { configurable: true, value: async () => { throw new DOMException("cancelled", "AbortError"); } }));
  await page.getByRole("button", { name: "Herramientas rápidas", exact: true }).click();
  await page.getByRole("button", { name: /Compartir/ }).last().click();
  assert.match(await page.locator(".tool-notice").innerText(), /cancelado/);
  await page.evaluate(() => Object.defineProperty(navigator, "share", { configurable: true, value: async () => { throw new Error("synthetic failure"); } }));
  await page.getByRole("button", { name: "Herramientas rápidas", exact: true }).click();
  await page.getByRole("button", { name: /Compartir/ }).last().click();
  assert.match(await page.locator(".tool-notice").innerText(), /No se pudo/);
  results.push({ interactions: "demo reset/totals, contact availability, privacy preferences, palette keyboard, shortcuts, share success/cancel/error" });
  await writeFile(`${out}/ui-results.json`, JSON.stringify(results, null, 2));
  console.log(`UI: ${results.length - 1} page checks and interaction checks passed.`);
} finally {
  await browser.close();
}
