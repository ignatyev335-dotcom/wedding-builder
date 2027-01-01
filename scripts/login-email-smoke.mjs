import assert from "node:assert/strict";
import { chromium } from "playwright";

// Set dummy POSTBOX_CREDENTIALS on the disposable *local* server to show the code form.
// No code is sent: intercept every non-read request before opening the page.
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(["localhost", "127.0.0.1"].includes(origin.hostname));
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined });
try {
  const offline = await browser.newPage({ baseURL: origin.origin, javaScriptEnabled: false });
  await offline.goto("/support");
  assert.equal(await offline.locator("main form").getAttribute("method"), "post");
  assert.ok(await offline.locator("main form button").isDisabled());
  await offline.close();

  for (const width of [320, 1440]) {
    const page = await browser.newPage({ baseURL: origin.origin, viewport: { width, height: 800 }, serviceWorkers: "block" });
    await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2", "no"));
    const calls = [];
    const messages = [];
    await page.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== origin.origin) return route.abort();
      if (["GET", "HEAD"].includes(request.method())) return route.continue();
      calls.push(url.pathname);
      if (url.pathname === "/api/auth/request-code") return route.fulfill({ json: { challenge: "sample" } });
      if (url.pathname === "/api/auth/verify-code") {
        return route.fulfill({ json: request.postDataJSON().acceptedTerms ? { redirectTo: "/dashboard" } : { ticket: "sample" } });
      }
      if (url.pathname === "/api/support") {
        messages.push(request.postDataJSON());
        return route.fulfill(messages.length === 1
          ? { status: 503, json: { error: "Попробуйте ещё раз." } }
          : { json: { receipt: "ABCD1234" } });
      }
      return route.abort();
    });
    await page.goto("/login?next=/tools/venues");
    const email = page.locator("#identity");
    const password = page.locator("#password");
    const button = name => page.getByRole("button", { name, exact: true });
    await button("Получить код").waitFor({ timeout: 6000 });
    await email.fill("first@example.test");
    await button("Войти с паролем").click();
    await password.waitFor();
    assert.equal(await email.inputValue(), "first@example.test");
    await email.fill("second@example.test");
    await password.fill("only-a-fixture");
    await button("Войти по коду из письма").click();
    assert.equal(await email.inputValue(), "second@example.test");
    await button("Войти с паролем").click();
    assert.equal(await password.inputValue(), "");
    await button("Войти по коду из письма").click();
    assert.equal(await page.getByRole("link", { name: "Вернуться к инструменту" }).getAttribute("href"), "/tools/venues");
    assert.deepEqual(calls, []);
    await button("Получить код").click();
    await page.locator("#login-code").fill("123456");
    const consent = page.locator("[name=acceptedTerms]");
    await consent.waitFor();
    assert.equal(await consent.isChecked(), false);
    await consent.check();
    await button("Создать кабинет").click();
    await page.waitForURL("**/tools/venues");
    await page.locator('[data-tool="venues"]').getByRole("link", { name: "Войти и сохранить" }).waitFor();
    assert.deepEqual(calls, ["/api/auth/request-code", "/api/auth/verify-code", "/api/auth/verify-code"]);
    await page.goto("/support");
    const message = { email: "hello@example.test", topic: "editor", message: "Помогите с обложкой", consent: true };
    await page.locator("[name=email]").fill(message.email);
    await page.locator("[name=topic]").selectOption(message.topic);
    await page.locator("[name=message]").fill(message.message);
    const supportConsent = page.locator("[name=consent]");
    assert.equal(await supportConsent.isChecked(), false);
    await supportConsent.check();
    await button("Отправить обращение").click();
    await page.getByText("Попробуйте ещё раз.", { exact: true }).waitFor();
    assert.equal(await page.locator("[name=message]").inputValue(), message.message);
    await button("Отправить обращение").click();
    await page.locator("main h2:focus").filter({ hasText: "ABCD1234" }).waitFor();
    assert.deepEqual(messages, [message, message]);
    assert.equal(new URL(page.url()).search, "");
    await page.close();
    console.log("PASS", width, "switch login methods, explicit consent, return to tool and support retry (stubbed mail)");
  }
} finally { await browser.close(); }
