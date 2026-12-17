import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
const demoOnly = process.argv.includes("--demo-only");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  (demoOnly || process.env.VOWLY_DISPOSABLE_DB === "1"), "Use --demo-only or a disposable local database");
const base = "/demo/minimal-whisper";
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, {recursive:true});
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH,args:["--no-sandbox"]});
const errors = [];
async function newPage(width, height) {
  const page = await browser.newPage({baseURL:origin.origin, locale:"ru-RU", viewport:{width,height}, reducedMotion:"reduce", serviceWorkers:"block"});
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin.origin) return route.abort();
    if (demoOnly && (request.method() !== "GET" || ![base, base+"/photo", base+"/frame"].includes(url.pathname)
      && !/^\/(?:_next\/static|vowly|fonts)\//.test(url.pathname))) return route.abort();
    return route.continue();
  });
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent","accepted"));
  page.on("pageerror",error => errors.push(error.message));
  return page;
}
const invitation = page => page.locator('article[data-invitation-theme="WHISPER"]');
const shape = (page, mode) => invitation(page).locator('[data-whisper-cover="' + mode + '"]');

try {
  for (const [width,height] of [[320,740],[390,844],[768,940],[1440,940]]) {
    const page = await newPage(width,height);
    for (const [suffix, mode] of [["","stationery"], ["/photo","photo"], ["/frame","frame"]]) {
      assert.equal((await page.goto(base+suffix)).status(), 200);
      const cover = shape(page,mode);
      await cover.waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal((await cover.locator("h1").textContent()).trim(),"Анна&Максим");
      assert.equal(await cover.locator("time").getAttribute("datetime"),"2027-09-14");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),true, suffix+" overflow at "+width);
      if (width <= 650) {
        assert.equal(await page.locator(".public-language-switch").count(), 0);
        await invitation(page).locator('nav[aria-label="Разделы приглашения"]').waitFor();
      }
      const geometry = await cover.evaluate(node => {
        const heading = node.querySelector("h1").getBoundingClientRect();
        const image = node.querySelector("picture")?.getBoundingClientRect();
        return image ? { imgR: image.right, imgL:image.left, imgB: image.bottom, textL: heading.left, textR: heading.right, textT: heading.top } : null;
      });
      assert.equal(await cover.locator("h1").evaluate(n => n.scrollWidth <= n.clientWidth + 1), true, "Names fit");
      if (geometry) assert.ok(geometry.imgL > 0 && geometry.imgR < width, "Inset portrait");
      if (geometry) assert.ok(geometry.imgR <= geometry.textL + 1 || geometry.imgL >= geometry.textR - 1 || geometry.imgB <= geometry.textT+1,
        "People and real text use separate zones: " + JSON.stringify({mode,width,geometry}));
      await invitation(page).locator('[data-vowly-block="TIMELINE"]').getByText("Церемония", {exact:true}).waitFor();
      assert.equal(await invitation(page).locator('[data-vowly-block="GALLERY"] img').count(),3);
      assert.deepEqual(await invitation(page).locator('[data-vowly-block="TIMELINE"] [data-whisper-icon]')
        .evaluateAll(icons => icons.map(icon => icon.dataset.whisperIcon)), ["arrival","rings","camera","dinner","dance","spark"]);
      const venue = invitation(page).locator('[data-vowly-block="MAP"]');
      const venueIcon = venue.locator('[data-whisper-icon="map"]');
      if (mode === "stationery") {
        await venueIcon.waitFor();
        assert.equal(await venue.locator('[data-venue-photo]').count(),0);
      } else {
        await venue.locator('[data-venue-photo] img').waitFor();
        assert.equal(await venueIcon.count(),0,"A venue photo replaces the decorative pin");
      }
      for (const selector of ['[data-vowly-block="DRESS_CODE"] [data-whisper-icon="dress"]',
        '[data-vowly-block="WISHLIST"] [data-whisper-icon="gift"]', '[data-whisper-calendar]']) {
        await invitation(page).locator(selector).waitFor();
      }
      assert.equal(await invitation(page).locator('[data-whisper-calendar] [data-selected-day="2027-09-14"]').count(), 1);
      assert.equal(await invitation(page).locator('[data-calendar-style="DATE"]').count(),0);
      if (shots) await page.screenshot({path:shots+"/whisper-"+mode+"-"+width+".png",fullPage:width === 390 && mode === "stationery"});
      if (!suffix && width === 390) {
        const faq = invitation(page).getByText("Будет ли трансфер?",{exact:true});
        await faq.click();
        assert.equal(await faq.evaluate(n=>n.closest("details").open),true);
        await cover.getByRole("link",{name:"Будем рады видеть вас"}).click();
        const rsvp = invitation(page).locator('[data-vowly-block="RSVP"]');
        assert.equal(new URL(page.url()).hash,"#" + await rsvp.getAttribute("id"));
        await rsvp.getByRole("button",{name:/ответ/i}).click();
        await rsvp.locator(".rsvp-form").waitFor();
      }
    }
    await page.close();
  }
  if (demoOnly) {
    assert.deepEqual(errors, []);
    console.log("PASS Minimal Whisper: demo covers, chapters, FAQ and RSVP without writes");
  } else {
    await verifyPublishing();
  }
} finally {
  await browser.close();
}

async function verifyPublishing() {
  const owner = await newPage(390,844);
  await owner.goto("/create?theme=minimal-whisper");
  await owner.locator('[data-create-ready="true"]').waitFor();
  await owner.getByLabel("Имя жениха",{exact:true}).fill("Илья");
  await owner.getByLabel("Имя невесты",{exact:true}).fill("София");
  await owner.locator('[name="weddingDate"]').fill("2031-09-14");
  await owner.locator('[name="acceptedTerms"]').check();
  await owner.getByTestId("create-invitation").click();
  await owner.waitForURL(/\/builder\//);
  await owner.locator('[data-vowly-studio="ready"]').waitFor();
  await owner.locator('[data-preview-toggle]').click();
  const device = owner.getByRole("group", { name: "Устройство предпросмотра" });
  await device.getByRole("button", {name:"Компьютер", exact:true}).click();
  await owner.locator('#studio-preview[data-preview-device="desktop"]').waitFor();
  await owner.waitForFunction(() => {
    const article = document.querySelector('#studio-preview article');
    return article && article.offsetWidth >= 900 && article.getBoundingClientRect().width <= innerWidth+1;
  });
  await device.getByRole("button", {name:"Телефон", exact:true}).click();
  await owner.locator('#studio-preview[data-preview-device="mobile"]').waitFor();
  await owner.getByRole("button",{name:"К правкам",exact:true}).click();
  await owner.locator('[data-studio-tab="publish"]').click();
  await owner.getByTestId("publication-submit").click();
  const publishedLink = owner.getByRole("link",{name:"Открыть опубликованное приглашение"});
  await publishedLink.waitFor();
  const href = await publishedLink.getAttribute("href");
  const guest = await newPage(390,844);
  assert.equal((await guest.goto(href)).status(),200);
  await shape(guest,"stationery").waitFor();
  assert.equal(await invitation(guest).locator("h1").textContent(),"Илья&София");
  assert.doesNotMatch(await invitation(guest).innerText(),/Борки|Максим/);
  assert.equal(await invitation(guest).locator('[data-vowly-block="MAP"] img').count(),0);
  await owner.locator('[data-studio-tab="design"]').click();
  await owner.getByRole("tab",{name:"Обложка",exact:true}).click();
  await owner.getByTestId("cover-photo-input").setInputFiles("public/vowly/whisper/portrait.webp");
  await owner.getByText("Обложка сохранена.",{exact:true}).waitFor();
  await owner.getByRole("button",{name:"Фото в арке",exact:true}).click();
  await owner.locator('[data-save-state="saved"]').waitFor();
  await guest.reload();
  await shape(guest,"frame").waitFor();
  await owner.locator('[data-studio-tab="content"]').click();
  const map = owner.locator('[data-studio-block="MAP"]');
  if (await map.getAttribute("data-open") !== "true") await map.getByRole("button",{name:"Место встречи",exact:true}).click();
  const photoSaved = owner.waitForResponse(r => r.ok() && r.request().method() === "PATCH" && r.url().endsWith("/content") && Boolean(r.request().postDataJSON().venuePhoto));
  await map.getByLabel("Добавить фото площадки").setInputFiles("public/vowly/whisper/venue-demo.webp");
  await map.locator('img[alt="Фото площадки"]').waitFor();
  await photoSaved;
  await owner.locator('[data-save-state="saved"]').waitFor();
  await guest.reload();
  await invitation(guest).locator('[data-vowly-block="MAP"] img').waitFor();
  const url = await invitation(guest).locator('[data-vowly-block="MAP"] img').getAttribute("src");
  assert.ok(url?.startsWith("data:image/"),"The published place uses the uploaded photo");
  assert.equal(await invitation(guest).locator('[data-vowly-block="MAP"] [data-whisper-icon="map"]').count(),0);
  await owner.setViewportSize({width:1440,height:940});
  const proof = owner.locator('#studio-preview');
  await device.getByRole("button",{name:"Компьютер",exact:true}).waitFor();
  await device.getByRole("button",{name:"Телефон",exact:true}).click();
  const phoneWidth = (await proof.getByRole("region").boundingBox()).width;
  await device.getByRole("button",{name:"Компьютер",exact:true}).click();
  await owner.waitForFunction(phone => document.querySelector('#studio-preview [role="region"]').getBoundingClientRect().width > phone + 100, phoneWidth);
  await owner.locator('[data-preview-toggle]').click();
  await owner.getByRole("button",{name:"К правкам",exact:true}).waitFor();
  assert.equal(await device.getByRole("button",{name:"Компьютер",exact:true}).getAttribute("aria-pressed"),"true");
  await device.getByRole("button",{name:"Телефон",exact:true}).click();
  assert.equal(await proof.getAttribute("data-preview-device"),"mobile");
  assert.deepEqual(errors,[]);
  console.log("PASS Minimal Whisper: all three covers at 320/390/768/1440, working RSVP/FAQ, no-photo publish, persisted portrait frame and live venue upload");
}
