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
  const map = owner.locator('[data-studio-block="MAP"]');
  await map.getByRole("button",{name:"Место встречи",exact:true}).click();
  assert.equal(await map.locator('[name="ceremonyTime"]').count(),0);
  const photoSaved = owner.waitForResponse(r => r.ok() && r.request().method()==="PATCH" && r.url().endsWith("/content") && Boolean(r.request().postDataJSON().venuePhoto));
  await map.getByLabel("Добавить фото площадки").setInputFiles("public/vowly/whisper/venue-demo.webp");
  await photoSaved;
  await map.getByRole("img", {name:"Фото площадки"}).waitFor();
  const program = owner.locator('[data-studio-block="TIMELINE"]');
  await program.locator("button[aria-expanded]").click();
  const time = program.getByLabel("Время церемонии",{exact:true});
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
  const venuePhoto = guest.locator('article [data-venue-photo] img');
  assert.match(await venuePhoto.getAttribute("src"), /^data:image\/jpeg/);
  assert.doesNotMatch((await guest.locator('article [data-vowly-block="HERO"]').textContent()) ?? "",hours);
  assert.doesNotMatch((await guest.locator('article [data-invitation-date]').first().textContent()) ?? "",hours);
  assert.match((await guest.locator('article [data-vowly-block="TIMELINE"]').textContent()) ?? "",/16:35/);
  await owner.locator('[data-studio-tab="design"]').click();
  await owner.getByRole("tab",{name:"Шаблоны",exact:true}).click();
  await owner.getByRole("button",{name:"Красное окно",exact:true}).click();
  await owner.locator('#studio-preview article[data-invitation-theme="FOLK"]').waitFor();
  await owner.locator('[data-save-state="saved"]').waitFor();
  await guest.reload();
  await guest.locator('article[data-invitation-theme="FOLK"] [data-venue-photo] img').waitFor();
  await owner.locator('[data-studio-tab="content"]').click();
  if (await map.getAttribute("data-open") !== "true") await map.getByRole("button",{name:"Место встречи",exact:true}).click();
  const removed = owner.waitForResponse(r => r.ok() && r.request().method()==="PATCH" && r.url().endsWith("/content") && r.request().postDataJSON().venuePhoto===null);
  await map.getByRole("button",{name:"Удалить фото площадки"}).click();
  await removed;
  await guest.reload();
  await guest.locator('[data-invitation-ready="true"]').waitFor();
  assert.equal(await guest.locator('article [data-venue-photo]').count(),0);
  console.log("PASS date and no start time outside schedule in 20 templates on desktop and mobile, public venue photo survives template switch and can be removed");
} finally {
  await browser.close();
}
