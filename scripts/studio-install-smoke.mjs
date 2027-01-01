import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Only use generated fixtures in an isolated database.
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1");
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [];

async function visitor(device, width) {
  const page = await browser.newPage({ baseURL: origin.origin,
    viewport: { width, height: 640 }, isMobile: !!device, hasTouch: !!device,
    userAgent: device ? devices[device].userAgent : undefined,
    locale: "ru-RU", reducedMotion: "reduce" });
  page.setDefaultTimeout(18000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2", "no"));
  page.on("pageerror", error => errors.push(error.message));
  return page;
}

const tip = page => page.locator('aside[aria-label="Добавить на экран Домой"]');
const publish = page => page.locator('[data-studio-tab="publish"]');

async function edit(page) {
  await page.goto("/create?theme=in-frame");
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.locator('[name="partnerOneName"]').fill("Глеб");
  await page.locator('[name="partnerTwoName"]').fill("Мила");
  await page.locator('[name="weddingDate"]').fill("2035-09-11");
  await page.locator('[name="acceptedTerms"]').check();
  await page.getByTestId("create-invitation").click();
  await page.locator('[data-step="design"]').waitFor();
  await page.locator('[data-design-tab="cover"]').click();
  await page.getByTestId("cover-photo-input").setInputFiles("public/vowly/landing/cover-2027.webp");
  await page.locator("[data-cover-crop-frame]").first().waitFor();
  await page.locator('[data-save-state="saved"]').waitFor();
}

try {
  const apple = await visitor("iPhone 13", 320);
  await apple.goto("/dashboard");
  assert.equal(await tip(apple).count(), 0);
  await edit(apple);
  // The old fixed prompt appeared 5.5 seconds into a crop.
  await apple.waitForTimeout(6000);
  assert.equal(await tip(apple).count(), 0);
  await publish(apple).click();
  await apple.getByTestId("publication-submit").waitFor();
  assert.equal(await tip(apple).count(), 0);
  await apple.goto("/dashboard");
  const instructions = tip(apple);
  await instructions.waitFor();
  assert.ok(await instructions.evaluate(el => ["static", "relative"].includes(getComputedStyle(el).position)));
  await instructions.getByRole("button", { name: /На экран «Домой»/ }).click();
  for (const [title, button] of [
    ["Поделиться", "Далее"], ["На экран «Домой»", "Назад"],
    ["Поделиться", "Далее"], ["На экран «Домой»", "Далее"], ["Добавить", "Понятно"],
  ]) {
    await instructions.getByText(title, { exact: true }).waitFor();
    assert.ok(await instructions.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await instructions.getByRole("button", { name: button, exact: true }).click();
  }
  await instructions.waitFor({ state: "detached" });
  await apple.reload();
  await apple.locator("[data-account-overview]").waitFor();
  assert.ok(await apple.evaluate(() => Number(localStorage.getItem("parazovet:install-after")) > Date.now()));
  assert.equal(await instructions.count(), 0);

  const android = await visitor("Pixel 7", 360);
  await edit(android);
  assert.ok(await android.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    event.prompt = async () => { document.documentElement.dataset.prompted = "true"; };
    return !window.dispatchEvent(event);
  }), "The prompt is captured while editing but not displayed");
  await publish(android).click();
  await android.getByTestId("publication-submit").click();
  await android.getByTestId("publication-print").waitFor();
  await tip(android).getByRole("button", { name: /На главный экран/ }).click();
  await android.locator('[data-prompted="true"]').waitFor({ state: "attached" });
  await tip(android).waitFor({ state: "detached" });

  const desktop = await visitor(null, 1440);
  await desktop.context().addCookies(await apple.context().cookies());
  await desktop.goto("/dashboard");
  await desktop.locator("[data-account-overview]").waitFor();
  assert.equal(await tip(desktop).count(), 0);
  await apple.addInitScript(() => {
    localStorage.removeItem("parazovet:install-after");
    Object.defineProperty(navigator, "standalone", { value: true });
  });
  await apple.reload();
  await apple.locator("[data-account-overview]").waitFor();
  await apple.waitForTimeout(500);
  assert.equal(await instructions.count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS: unobstructed crop, dashboard instructions, dismissal, Android prompt, desktop and standalone");
} finally {
  await browser.close();
}
