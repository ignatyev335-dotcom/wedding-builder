import assert from "node:assert/strict";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args: ["--no-sandbox"] });
const guestEndpoint = /\/api\/wedding-sites\/[^/]+\/guests$/;
const isGuestList = request => request.method() === "GET" && guestEndpoint.test(request.url());
const isGuestCreate = request => request.method() === "POST" && guestEndpoint.test(request.url());

async function holdGuestRequest(page, matches = isGuestList) {
  const gate = Promise.withResolvers();
  // React development mode can abort and repeat a mount request. Hold
  // all matching attempts until the simulated network recovers.
  const hold = async route => {
    if (!matches(route.request())) return route.fallback();
    const status = await gate.promise;
    if (status === 503) return route.fulfill({ status, body: "Temporary outage" });
    await route.continue();
  };
  await page.route(guestEndpoint, hold);
  return async status => {
    await page.unroute(guestEndpoint, hold);
    gate.resolve(status);
  };
}

try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, locale: "ru-RU", reducedMotion: "reduce" });
    try {
      await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin
        ? route.continue() : route.abort());
      await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
      await page.goto(new URL("/create?theme=in-frame", origin).href);
      await page.locator('[data-create-ready="true"]').waitFor();
      await page.getByLabel("Имя жениха", { exact: true }).fill("Илья");
      await page.getByLabel("Имя невесты", { exact: true }).fill("Мила");
      await page.locator('[name="weddingDate"]').fill("2032-02-29");
      await page.locator('[name="acceptedTerms"]').check();
      await page.getByTestId("create-invitation").click();
      await page.waitForURL(/\/builder\//);
      const builder = new URL(page.url()).origin + new URL(page.url()).pathname;
      const studioTab = id => page.locator('[data-studio-tab="' + id + '"]');
      const section = id => page.locator('[data-guest-nav] [aria-controls="guest-' + id + '"]');
      const selected = id => section(id).getAttribute("aria-current");
      const addGuest = () => page.getByRole("button", { name: "Добавить гостя", exact: true });
      const request = () => page.waitForRequest(isGuestList);
      const loaded = () => page.waitForResponse(response => isGuestList(response.request()) && response.ok());

      const releaseEmpty = await holdGuestRequest(page);
      try {
        await Promise.all([request(), studioTab("guests").click()]);
        assert.equal(await selected("add"), "page", "Empty project opens directly on Add, even during refresh");
        assert.equal(await page.locator("#guest-list").isVisible(), false, "List never flashes");
        assert.equal(await addGuest().isEnabled(), false, "Don't submit a new guest during the initial refresh");
        await section("list").click();
        const refreshed = loaded();
        await releaseEmpty();
        await refreshed;
        await page.locator('#guest-list [aria-busy="false"]').waitFor();
        assert.equal(await selected("list"), "page", "Background refresh cannot override the chosen section");
      } finally { await releaseEmpty(); }

      await section("rsvp").click();
      assert.equal(new URL(page.url()).searchParams.get("section"), "rsvp", "Explicit section is reloadable");
      await page.reload();
      assert.equal(await selected("rsvp"), "page");
      await studioTab("content").click();
      await studioTab("guests").click();
      assert.equal(await selected("rsvp"), "page", "Returning to Guests remembers the last explicit section");

      const failList = await holdGuestRequest(page);
      try {
        await Promise.all([request(), page.goto(builder + "?tab=guests&section=list")]);
        assert.equal(await selected("list"), "page", "An empty project honors a List deep link");
        await failList(503);
        await page.getByRole("alert").filter({ hasText: /список гостей/i }).waitFor();
        assert.equal(await page.getByText("Список пока пуст", { exact: true }).isVisible(), false,
          "A failed refresh must not masquerade as an authoritative empty list");
        const refreshed = loaded();
        await page.locator("#guest-list").getByRole("button", { name: "Повторить загрузку" }).click();
        await refreshed;
        await page.getByText("Список пока пуст", { exact: true }).waitFor();
        assert.equal(await selected("list"), "page");
      } finally { await failList(); }

      await page.goto(builder + "?tab=guests&section=add");
      assert.equal(await selected("add"), "page");
      await page.getByRole("textbox", { name: "Имя гостя", exact: true }).fill("Тестовый гость");
      await addGuest().click();
      await page.locator("#guest-list").getByText("Тестовый гость", { exact: true }).waitFor();
      assert.equal(await selected("list"), "page", "Adding guests returns to their list");
      assert.equal(new URL(page.url()).searchParams.get("section"), "list");

      const releasePopulated = await holdGuestRequest(page);
      try {
        await Promise.all([request(), page.goto(builder + "?tab=guests")]);
        assert.equal(await selected("add"), "page", "A populated project opens directly on Add");
        assert.equal(await page.locator("#guest-list").isVisible(), false, "Populated list never flashes either");
        assert.deepEqual(await page.locator("[data-guest-nav] button").evaluateAll(buttons =>
          buttons.map(button => button.getAttribute("aria-controls"))),
          ["guest-add", "guest-list", "guest-rsvp", "guest-day"]);
        assert.ok(await section("add").evaluate(button =>
          button.getBoundingClientRect().left < document.querySelector('[aria-controls="guest-list"]').getBoundingClientRect().left));
        const refreshed = loaded();
        await releasePopulated();
        await refreshed;
        assert.equal(await selected("add"), "page", "Fetching existing guests does not switch away from Add");
        await section("list").click();
        await page.locator("#guest-list").getByText("Тестовый гость", { exact: true }).waitFor();
      } finally { await releasePopulated(); }

      await page.goto(builder + "?tab=guests&section=day");
      assert.equal(await selected("day"), "page", "The wedding day deep link selects its own section");
      assert.equal(await page.locator("#guest-day").isVisible(), true);

      await section("add").click();
      await page.getByRole("textbox", { name: "Имя гостя", exact: true }).fill("Гость с задержкой");
      const releaseCreate = await holdGuestRequest(page, isGuestCreate);
      try {
        await Promise.all([page.waitForRequest(isGuestCreate), addGuest().click()]);
        await section("rsvp").click();
        const confirmed = page.waitForResponse(response => isGuestCreate(response.request()) && response.ok());
        await releaseCreate();
        await confirmed;
        await page.getByRole("status").filter({ hasText: "Добавлено приглашений: 1." }).waitFor();
        assert.equal(await selected("rsvp"), "page", "A completed add does not undo a more recent tab choice");
        assert.equal(new URL(page.url()).searchParams.get("section"), "rsvp");
      } finally { await releaseCreate(); }
      console.log("PASS Guests entry, delayed/error refresh and explicit routes at " + width + "px");
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
