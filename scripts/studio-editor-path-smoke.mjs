import assert from "node:assert/strict";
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
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  await page.locator('[data-studio-tab="design"]').click();
  await page.locator('[data-design-tab="date"]').click();
  const timer = page.locator('details[data-mixer="timerStyle"]');
  if (!await timer.evaluate(el => el.open)) await timer.locator("summary").click();
  const saved = page.waitForResponse(r => r.url().endsWith("/content") && r.request().method()==="PATCH");
  await timer.locator('label[data-option="FLIP"]').click();
  assert.ok((await saved).ok());

  await page.locator('[data-preview-toggle]').click();
  await page.locator('[data-vowly-studio][data-full="true"]').waitFor();
  const sections = page.getByLabel("Раздел приглашения", {exact:true});
  assert.equal(await sections.inputValue(),"COUNTDOWN","preview should remember the section just edited");
  const calendar = page.locator('#studio-preview [data-vowly-block="COUNTDOWN"]');
  assert.equal(await calendar.locator("[data-countdown-style]").getAttribute("data-countdown-style"), "FLIP");
  await page.getByRole("button",{name:/^Изменить раздел: .*отсч/i}).click();
  await page.locator('[data-studio-page="content"]').waitFor();
  const title = page.getByLabel("Заголовок",{exact:true}).filter({visible:true}).first();
  await title.waitFor();
  assert.ok(await title.isEditable());

  await page.locator('[data-studio-tab="design"]').click();
  await page.locator('[data-design-tab="templates"]').click();
  const writes = [];
  page.on("request", r => {
    if(r.method()==="PATCH" && r.url().endsWith("/content")) writes.push(r.url());
  });
  const selected = page.locator('[data-editor-theme="garden-plan"]');
  assert.equal(await selected.getAttribute("aria-pressed"),"true");
  await page.getByRole("button",{name:/Сравнить «Фарфор»/}).click();
  const comparison = page.getByRole("dialog",{name:"Сравнить обложки"});
  await comparison.waitFor();
  assert.equal(await comparison.locator("figure").count(),2);
  assert.match(await comparison.textContent(),/План сада/);
  assert.match(await comparison.textContent(),/Фарфор/);
  await page.keyboard.press("Escape");
  await comparison.waitFor({state:"detached"});
  assert.equal(await selected.getAttribute("aria-pressed"),"true");
  assert.deepEqual(writes,[]);
} finally { await browser.close(); }
console.log("PASS preview sticks to the adjusted chapter, returns to its edit field; cancelling comparison never writes");
