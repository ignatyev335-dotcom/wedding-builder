import assert from "node:assert/strict";
import { createLegacyFixture } from "./studio-legacy-fixture.mjs";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport:{width:390,height:844}, locale:"ru-RU", reducedMotion:"reduce" });
  await page.goto(new URL("/create?theme=garden-plan",origin).href);
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.locator('input[name="partnerOneName"]').fill("Лада");
  await page.locator('input[name="partnerTwoName"]').fill("Глеб");
  await page.locator('input[name="weddingDate"]').fill("2031-07-14");
  await page.locator('input[name="acceptedTerms"]').check();
  await createLegacyFixture(page);
  await page.locator('[data-studio-tab="design"]').click();
  await page.locator('[data-design-tab="date"]').click();
  const timer = page.locator('details[data-mixer="timerStyle"]');
  if (!await timer.evaluate(el => el.open)) await timer.locator("summary").click();
  const saved = page.waitForResponse(r => r.url().endsWith("/content") && r.request().method()==="PATCH");
  await timer.locator('label[data-option="FLIP"]').click();
  assert.ok((await saved).ok());

  await page.locator('[data-preview-toggle]').click();
  await page.locator('[data-vowly-studio][data-full="true"]').waitFor();
  assert.equal(await page.getByLabel("Раздел приглашения", {exact:true}).count(),0);
  assert.equal(await page.getByRole("button",{name:/^Изменить раздел:/}).count(),0);
  const calendar = page.locator('#studio-preview [data-vowly-block="COUNTDOWN"]');
  assert.equal(await calendar.locator("[data-countdown-style]").getAttribute("data-countdown-style"), "FLIP");
  await page.waitForFunction(() => {
    const paper = document.querySelector('#studio-preview [role="region"]');
    const countdown = paper?.querySelector('[data-vowly-block="COUNTDOWN"]');
    if (!countdown) return false;
    const rect = countdown.getBoundingClientRect();
    const view = paper.getBoundingClientRect();
    return rect.top < view.bottom && rect.bottom > view.top;
  });
  await page.getByRole("button",{name:"К правкам",exact:true}).click();
  await page.locator('[data-design-tab="date"][aria-selected="true"]').waitFor();
  await page.locator('[data-design-tab="templates"]').click();
  const writes = [];
  page.on("request", r => {
    if(r.method()==="PATCH" && r.url().endsWith("/content")) writes.push(r.url());
  });
  const selected = page.locator('[data-design-panel="templates"] [role="status"]').filter({hasText:"План сада"});
  await selected.waitFor();
  assert.equal(await page.locator('[data-editor-theme]').count(),2);
  await page.getByRole("button",{name:/Сравнить «Красное окно»/}).click();
  const comparison = page.getByRole("dialog",{name:"Сравнить обложки"});
  await comparison.waitFor();
  assert.equal(await comparison.locator("figure").count(),2);
  assert.match(await comparison.textContent(),/План сада/);
  assert.match(await comparison.textContent(),/Красное окно/);
  await page.keyboard.press("Escape");
  await comparison.waitFor({state:"detached"});
  await selected.waitFor();
  assert.deepEqual(writes,[]);
} finally { await browser.close(); }
console.log("PASS plain preview shows the adjusted countdown and returns to Date; comparing an archival design never writes");
