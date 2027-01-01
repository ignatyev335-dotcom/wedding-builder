import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Only synthetic invitations on a disposable local instance.
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [];

async function exercise(width, slug) {
  const touch = width < 880;
  const page = await browser.newPage({ baseURL: origin.origin, locale: "ru-RU", reducedMotion: "reduce",
    viewport: { width, height: width === 320 ? 568 : 844 }, isMobile: touch, hasTouch: touch });
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2", "no"));
  const press = button => touch ? button.tap() : button.click();
  const button = name => page.getByRole("button", { name, exact: true });
  const canvas = page.locator("#studio-preview");
  const chapter = name => canvas.locator('[data-vowly-block="' + name + '"]');
  const studio = page.locator("[data-vowly-studio=ready]");
  const close = button("К правкам");
  await page.goto("/create?theme=" + slug);
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.getByLabel("Имя жениха", { exact: true }).fill("Глеб");
  await page.getByLabel("Имя невесты", { exact: true }).fill("Мила");
  await page.locator('[name="weddingDate"]').fill((new Date().getFullYear() + 2) + "-07-15");
  await page.locator('[name="acceptedTerms"]').check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await studio.waitFor();
  await press(page.locator('[data-studio-tab="details"]'));
  await page.evaluate(() => document.fonts.ready);
  const writes = [];
  // Step analytics do not mutate public or draft content.
  page.on("request", r => {
    if (r.method() !== "GET" && r.url().includes("/api/wedding-sites/") && !r.url().endsWith("/visit")) writes.push(r);
  });

  await press(button("После свадьбы"));
  const auto = page.getByRole("switch", { name: "Включить после свадьбы" });
  await auto.waitFor();
  assert.equal(await auto.getAttribute("aria-checked"), "false");
  assert.equal(await page.getByRole("switch").count(), 1, "Only automatic switching is a persistent setting");
  const open = button("Посмотреть превью");
  assert.ok((await open.boundingBox()).height >= 44);
  assert.equal(await canvas.isVisible(), !touch);
  if (!touch) assert.ok(await chapter("POST_WEDDING").isVisible(), "Desktop shows the thank-you page while editing it");
  await open.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  if (!touch) assert.ok(await page.evaluate(() => document.scrollingElement.scrollHeight === innerHeight),
    "The desktop editor must scroll inside its panels, not the document");
  const position = await open.boundingBox();
  await press(open);
  await close.waitFor({ timeout: 3000 });
  assert.equal(await studio.getAttribute("data-full"), "true");
  assert.ok(await chapter("POST_WEDDING").isVisible());
  assert.equal(await chapter("RSVP").count() + await chapter("COUNTDOWN").count(), 0);
  assert.match(await chapter("POST_WEDDING").innerText(), /Спасибо/i);
  await chapter("POST_WEDDING").scrollIntoViewIfNeeded();
  await press(close);
  await page.waitForFunction(() => document.activeElement?.textContent.includes("Посмотреть превью"));
  assert.ok(Math.abs((await open.boundingBox()).y - position.y) <= 2, "Back restores the editor scroll position");
  assert.equal(await auto.getAttribute("aria-checked"), "false");
  await press(page.locator("[data-preview-toggle]"));
  await close.waitFor();
  assert.ok(await chapter("POST_WEDDING").isVisible(), "The toolbar also previews the active section");
  if (touch) await press(close);
  else await page.keyboard.press("Escape");
  await press(button("К деталям"));
  await chapter("WELCOME").waitFor({ state: "attached" });
  assert.equal(await chapter("POST_WEDDING").count(), 0);
  assert.equal(writes.length, 0, "Opening, reading and closing the preview must not save or publish anything");


  const welcome = page.locator('[data-studio-block="WELCOME"]');
  const toggle = welcome.locator("button[aria-expanded]").first();
  if (await toggle.getAttribute("aria-expanded") !== "true") await press(toggle);
  if (touch) {
    await press(welcome.locator("[data-block-preview=WELCOME]"));
    await close.waitFor();
  }
  await page.waitForFunction(() => {
    const area = document.querySelector('#studio-preview [role="region"]');
    const chapter = area.querySelector('[data-vowly-block="WELCOME"]').getBoundingClientRect();
    const top = document.querySelector("[data-studio-topbar]")?.getBoundingClientRect().bottom ?? 0;
    return Math.abs(chapter.top - Math.max(top, area.getBoundingClientRect().top)) < 4;
  }, null, { timeout: 3000 });
  if (touch) await press(close);
  await press(button("После свадьбы"));
  const saved = page.waitForResponse(r => r.url().endsWith("/content") && r.request().method() === "PATCH");
  await press(auto);
  assert.ok((await saved).ok());
  assert.equal(writes.length, 1);
  const payload = writes[0].postDataJSON();
  assert.equal(payload.postWeddingAutoEnabled, true);
  assert.equal("postWeddingMode" in payload, false);
  await page.reload();
  await auto.waitFor();
  assert.equal(await auto.getAttribute("aria-checked"), "true");
  await press(button("К деталям"));
  assert.equal(await chapter("POST_WEDDING").count(), 0, "A future wedding remains in invitation mode");
  assert.equal(await chapter("RSVP").count(), 1);
  await page.close();
  console.log("PASS", width, slug, "after-wedding preview, return, isolated auto-switch and chapter navigation");
}

try {
  for (const [width, slug] of [[390, "in-frame"], [320, "do-luny-i-obratno"], [1440, "in-frame"], [1440, "do-luny-i-obratno"]])
    await exercise(width, slug);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
