import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";

const origin = new URL(process.env.STUDIO_INTEGRATION_ORIGIN || "http://127.0.0.1:3000").origin;
const admin = process.env.ADMIN_EMAIL;
if (process.env.VOWLY_DISPOSABLE_DB !== "1" || !["127.0.0.1", "localhost"].includes(new URL(origin).hostname) ||
    !admin?.endsWith("@example.test") || !process.env.ADMIN_PASSWORD || process.env.VOWLY_PREMIUM_MODE !== "preview") {
  throw new Error("Use a disposable local preview server with a temporary @example.test administrator.");
}
const browser = await chromium.launch({ channel: "chrome" });
const identity = "account-" + randomUUID() + "@example.test";
const password = randomUUID();
async function open(width) {
  const page = await browser.newPage({ baseURL: origin, viewport: { width, height: 844 } });
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  await page.route("**/*", route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
  page.setDefaultTimeout(45000);
  return page;
}
const post = (page, url, data) => page.request.post(url, { data, maxRedirects: 0 });
// Use browser navigation and requests for session checks: Chromium handles
// secure cookies on loopback, while the separate HTTP test client may not.
function browserStatus(page, url, data) {
  return page.evaluate(async ({ path, body }) => {
    const response = await fetch(path, body ? {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    } : {});
    return response.status;
  }, { path: url, body: data });
}
const auth = "/api/auth/password";
async function signIn(page, register) {
  await page.locator("input[name=identity]").fill(identity.toUpperCase());
  await page.locator("input[name=password]").fill(password);
  if (register) await page.locator("input[name=acceptedTerms]").check();
  const response = page.waitForResponse(r => r.url().endsWith(auth));
  await page.locator("button.login-submit").click();
  assert.equal((await response).status(), register ? 201 : 200);
}
try {
  const mobile = await open(390);
  const credentials = { identity, password, mode: "register", acceptedTerms: true };
  for (const [change, status] of [[{ identity: admin },409],[{ acceptedTerms: false },400],[{ role: "ADMIN" },400]]) {
    assert.equal((await post(mobile, auth, { ...credentials, ...change })).status(), status);
  }
  const created = await post(mobile, "/api/wedding-sites", {
    partnerOneName: "Ирина", partnerTwoName: "Лев", weddingDate: "2030-07-14", ceremonyTime: "15:00",
    theme: "WHISPER", templateStyle: "WHISPER", modules: ["RSVP", "MAP"], personalLinks: true, acceptedTerms: true,
  });
  assert.equal(created.status(), 201);
  const { id, slug } = await created.json();
  const path = "/api/wedding-sites/" + id;
  const editor = "/builder/" + id + "?tab=publish";
  await mobile.goto(editor);
  await mobile.getByText("Бесплатный предпросмотр", { exact: true }).waitFor();
  await mobile.getByRole("button", { name: "Выбрать шаблон", exact: true }).click();
  await mobile.locator("[data-design-tab=templates]").waitFor();
  await mobile.goto(editor);
  await mobile.getByText("Сохранить в кабинете").click();
  await signIn(mobile, true);
  await mobile.waitForURL(origin + editor);
  await mobile.locator("[data-vowly-studio=ready]").waitFor();
  assert.equal(await browserStatus(mobile, path), 200);
  await mobile.goto("/admin/dashboard");
  await mobile.waitForURL(origin + "/admin");
  assert.equal(await browserStatus(mobile, "/api/auth/logout", {}), 200);
  assert.notEqual(await browserStatus(mobile, path), 200);
  console.log("PASS private preview, registration, project transfer, return to editor and logout");

  const desktop = await open(1440);
  assert.equal((await post(desktop, auth, credentials)).status(), 409);
  assert.equal((await desktop.request.get("/wedding/" + slug)).status(), 404);
  await desktop.goto("/login");
  await signIn(desktop, false);
  await desktop.waitForURL(origin + "/dashboard");
  await desktop.locator("[data-account-overview='" + id + "']").waitFor();
  for (const step of ["content", "cover", "cover", "guests"]) {
    assert.equal(await browserStatus(desktop, path + "/visit", { step }), 204);
  }
  assert.equal(await browserStatus(desktop, path + "/visit", { step: "unknown" }), 400);
  console.log("PASS duplicate prevention, private guest link, second device, tracked steps");

  const staff = await open(1440);
  await staff.goto("/admin");
  await staff.locator("input[name=email]").fill(admin);
  await staff.locator("input[name=password]").fill(process.env.ADMIN_PASSWORD);
  await staff.locator("button[type=submit]").click();
  await staff.waitForURL(origin + "/admin/dashboard");
  await staff.goto("/admin/dashboard?section=insights");
  await staff.locator("#creation-stages").waitFor();
  await staff.getByText("Какие разделы открывали", { exact: true }).click();
  const table = staff.getByRole("table", { name: "Открытия разделов" });
  await table.waitFor();
  const count = async () => Number((await table.getByRole("row", { name: /Фото обложки/ }).locator("td").first().innerText()).replace(/\s/g,""));
  const value = await count();
  assert.ok(value > 0);
  assert.equal(await browserStatus(desktop, path + "/visit", { step: "cover" }), 204);
  await staff.reload();
  await staff.getByText("Какие разделы открывали", { exact: true }).click();
  assert.equal(await count(), value);
  console.log("PASS administrator sign-in, real analytics, repeat visit counted once");
} finally {
  await browser.close();
}
