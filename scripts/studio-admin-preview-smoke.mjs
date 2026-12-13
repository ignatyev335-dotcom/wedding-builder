import assert from "node:assert/strict";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname)
  && process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable loopback database");
const email = process.env.VOWLY_QA_ADMIN_EMAIL;
const password = process.env.VOWLY_QA_ADMIN_PASSWORD;
assert.ok(email?.endsWith("@example.test") && password, "Configure synthetic admin credentials on the test server");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  const anonymous = await browser.newContext({ baseURL: origin.origin });
  const denied = await anonymous.request.get("/constructor?adminPreview=1", { maxRedirects: 0 });
  assert.equal(denied.status(), 307);
  assert.equal(denied.headers().location, "/create");
  await anonymous.close();

  const admin = await browser.newContext({ baseURL: origin.origin, viewport: { width: 1440, height: 900 } });
  const page = await admin.newPage();
  await page.goto("/create");
  assert.equal(await page.evaluate(async credentials => (await fetch("/api/admin/login", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(credentials),
  })).status, { email, password }), 200);
  const writes = [];
  page.on("request", r => {
    if (new URL(r.url()).pathname.startsWith("/api/wedding-sites") && r.method() !== "GET") writes.push(r.method());
  });
  await page.evaluate(() => {
    const iframe = document.createElement("iframe");
    iframe.id = "test-studio-preview";
    iframe.src = "/constructor?adminPreview=1";
    iframe.style = "width:100%;height:900px";
    document.body.prepend(iframe);
  });
  const frame = page.frameLocator("#test-studio-preview");
  await frame.locator('[data-vowly-studio="ready"]').waitFor();
  await page.locator("#test-studio-preview").evaluate(iframe => iframe.contentWindow.postMessage({
    type: "VOWLY_PRODUCT_APPLY_CONFIG",
    config: { constructor: { previewButtonText: "Проверить вид", publishButtonText: "Готово к отправке" } },
  }, window.location.origin));
  await frame.getByRole("button", { name: "Проверить вид", exact: true }).waitFor();
  const publish = frame.getByRole("button", { name: "Готово к отправке", exact: true });
  assert.ok(await publish.isDisabled());
  await frame.locator('[data-studio-tab="design"]').click();
  await frame.locator('[data-studio-page="design"]').waitFor();
  assert.ok(page.frames().some(f => new URL(f.url()).pathname === "/constructor"));
  assert.deepEqual(writes, []);
  await admin.close();
} finally { await browser.close(); }
console.log("PASS admin safely previews the same studio and edits supported labels; no live project writes");
