import assert from "node:assert/strict";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH,args:["--no-sandbox"]});
const themes = ["letter","in-frame","garden-plan","white-space","sunwoven","afterform","rose-noir","midnight","porcelain",
  "alpine","silk-ribbon","pearl-vows","citrus-villa","velvet-evening","blossom-letter","red-window",
  "lacquer-roses","silver-frost","linen-vow","minimal-whisper"];
const venueMark = '[data-vowly-block="MAP"] > :is(svg, [data-emblem])';
const hours = /(?:^|\D)(?:[01]\d|2[0-3]):[0-5]\d(?:\D|$)/;
async function pageAt(width) {
  const page = await browser.newPage({baseURL:origin.origin, locale:"ru-RU", viewport:{width,height:844}, reducedMotion:"reduce"});
  await page.route("**/*",route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent","accepted"));
  return page;
}
try {
  for (const width of [390,1440]) {
    const page = await pageAt(width);
    for (const slug of themes) {
      assert.equal((await page.goto("/demo/"+slug)).status(), 200);
      const canvas = page.locator('article.wedding-site-preview');
      await canvas.waitFor();
      const hero = canvas.locator('[data-vowly-block="HERO"]');
      const calendar = canvas.locator('[data-vowly-block="WELCOME"] [data-invitation-date]');
      assert.doesNotMatch((await hero.textContent()) ?? "", hours, slug+" cover");
      assert.match((await hero.textContent()) ?? "", /2027/, slug+" keeps the date");
      await calendar.waitFor();
      assert.doesNotMatch((await calendar.textContent()) ?? "", hours, slug+" calendar");
      assert.equal(await calendar.locator("[data-selected-day]").count(), 1);
      const schedule = canvas.locator('[data-vowly-block="TIMELINE"]');
      assert.match((await schedule.textContent()) ?? "", hours, slug+" keeps event times");
    }
    await page.close();
  }
  const owner = await pageAt(1440);
  await owner.goto("/create?theme=in-frame");
  await owner.locator('[data-create-ready="true"]').waitFor();
  await owner.getByLabel("Имя жениха",{exact:true}).fill("Илья");
  await owner.getByLabel("Имя невесты",{exact:true}).fill("София");
  await owner.locator('[name="weddingDate"]').fill("2031-09-14");
  await owner.locator('[name="acceptedTerms"]').check();
  await owner.getByTestId("create-invitation").click();
  await owner.waitForURL(/\/builder\//);
  await owner.locator('[data-vowly-studio="ready"]').waitFor();
  const preview = owner.locator("#studio-preview");
  const frame = preview.getByRole("region", {name:"Прокрутить приглашение"});
  const editor = owner.getByRole("region", {name:"Настройки приглашения"});
  for (const width of [880, 1024, 1440, 1920]) {
    await owner.setViewportSize({width,height:844});
    const area = await editor.boundingBox();
    assert.ok(area.width >= Math.min(760, Math.max(435, width * .40)) - 1, width + " keeps room for editing");
    await preview.getByRole("button",{name:"Компьютер",exact:true}).click();
    assert.ok((await frame.boundingBox()).width <= 920, width + " side preview stays bounded");
    await preview.getByRole("button",{name:"Телефон",exact:true}).click();
    for (const tab of ["design","guests","publish","content"]) {
      await owner.locator('[data-studio-tab="' + tab + '"]').click();
      const panel = owner.locator("[data-studio-page]");
      await panel.waitFor();
      assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), width + " " + tab + " has no horizontal clipping");
    }
  }
  await owner.setViewportSize({width:1440,height:844});
  const map = owner.locator('[data-studio-block="MAP"]');
  await map.getByRole("button",{name:"Место встречи",exact:true}).click();
  assert.equal(await map.locator('[name="ceremonyTime"]').count(),0);
  assert.ok(await preview.locator(venueMark).count() > 0, "venue marker exists without a photo");
  const photoSaved = owner.waitForResponse(r => r.ok() && r.request().method()==="PATCH" && r.url().endsWith("/content") && Boolean(r.request().postDataJSON().venuePhoto));
  await map.getByLabel("Добавить фото площадки").setInputFiles("public/vowly/whisper/venue-demo.webp");
  await photoSaved;
  await map.getByRole("img", {name:"Фото площадки"}).waitFor();
  await preview.locator("[data-venue-photo] img").waitFor();
  assert.equal(await preview.locator(venueMark).count(),0,"venue photo replaces the decorative mark in editor");
  const program = owner.locator('[data-studio-block="TIMELINE"]');
  await program.locator("button[aria-expanded]").click();
  const time = program.locator('input[name="ceremonyTime"]');
  assert.equal(await program.getByLabel("Время", {exact:true}).first().getAttribute("type"), "time");
  assert.match(await program.locator("label").first().innerText(),/^Событие 1/);
  await time.fill("16:35");
  await time.blur();
  await owner.locator('#studio-preview [data-vowly-block="TIMELINE"]').getByText("16:35",{exact:true}).waitFor();
  await owner.locator('[data-studio-tab="design"]').click();
  await owner.getByRole("tab",{name:"Обложка",exact:true}).click();
  await owner.getByTestId("cover-photo-input").setInputFiles("public/vowly/whisper/portrait.webp");
  await owner.getByText("Обложка сохранена.",{exact:true}).waitFor();
  await owner.locator('[data-studio-tab="publish"]').click();
  await owner.getByTestId("publication-submit").click();
  const link = owner.getByRole("link",{name:"Открыть опубликованное приглашение"});
  await link.waitFor();
  const guest = await pageAt(390);
  await guest.goto(await link.getAttribute("href"));
  await guest.locator('article[data-invitation-theme="EDITORIAL"] [data-venue-photo] img').waitFor();
  assert.equal(await guest.locator(venueMark).count(),0,"venue photo replaces the decorative mark for guests");
  const venuePhoto = guest.locator('article [data-venue-photo] img');
  assert.match(await venuePhoto.getAttribute("src"), /^data:image\/jpeg/);
  assert.doesNotMatch((await guest.locator('article [data-vowly-block="HERO"]').textContent()) ?? "",hours);
  assert.doesNotMatch((await guest.locator('article [data-invitation-date]').first().textContent()) ?? "",hours);
  assert.match((await guest.locator('article [data-vowly-block="TIMELINE"]').textContent()) ?? "",/16:35/);
  await owner.locator('[data-studio-tab="design"]').click();
  await owner.getByRole("tab",{name:"Шаблоны",exact:true}).click();
  for (const [name, theme] of [["Minimal Whisper","WHISPER"], ["Villa Toscana","VILLA_TOSCANA"], ["Жар-птица","FIREBIRD"], ["Красное окно","FOLK"]]) {
    const selector = 'article[data-invitation-theme="' + theme + '"] :is([data-venue-photo] img, img[data-venue-photo])';
    await owner.getByRole("button",{name,exact:true}).click();
    await owner.locator("#studio-preview " + selector).waitFor({state:"attached"});
    await owner.locator('[data-save-state="saved"]').waitFor();
    await guest.reload();
    await guest.locator(selector).waitFor({state:"attached"});
    assert.match(await guest.locator(selector).getAttribute("src"), /^data:image\/jpeg/, name);
  }
  assert.equal(await guest.locator(venueMark).count(),0,"venue photo also replaces the Red Window emblem");
  await owner.locator('[data-studio-tab="content"]').click();
  if (await map.getAttribute("data-open") !== "true") await map.getByRole("button",{name:"Место встречи",exact:true}).click();
  const removed = owner.waitForResponse(r => r.ok() && r.request().method()==="PATCH" && r.url().endsWith("/content") && r.request().postDataJSON().venuePhoto===null);
  await map.getByRole("button",{name:"Удалить фото площадки"}).click();
  await removed;
  await guest.reload();
  await guest.locator('[data-invitation-ready="true"]').waitFor();
  assert.equal(await guest.locator('article [data-venue-photo]').count(),0);
  assert.ok(await guest.locator(venueMark).count() > 0,"removing the venue photo restores the emblem");
  console.log("PASS date and no start time outside schedule in 20 templates on desktop and mobile, public venue photo survives template switch and can be removed");
} finally {
  await browser.close();
}
