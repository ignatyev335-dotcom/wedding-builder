import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Only run against a disposable local database");
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"], executablePath: process.env.VOWLY_CHROMIUM_PATH });
const errors = [];
try {
  const page = await browser.newPage({ baseURL:origin.origin, viewport:{width:375,height:812}, isMobile:true, hasTouch:true });
  page.on("pageerror", e => errors.push(e.message));
  const tab = name => page.locator("[data-studio-tab="+name+"]");
  const area = name => page.locator("[data-design-tab="+name+"]");
  const saved = () => page.locator("[data-save-state=saved]").waitFor();
  await page.goto("/");
  await page.locator(".cookie-banner button").click();
  await page.locator('[data-product-section=hero] a[href="/create"]').click();
  await page.locator("[data-create-ready=true]").waitFor();
  await page.locator("[name=partnerOneName]").fill("Павел");
  await page.locator("[name=partnerTwoName]").fill("Ольга");
  await page.locator("[name=weddingDate]").fill((new Date().getFullYear()+2)+"-06-18");
  await page.locator("[name=acceptedTerms]").check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  const id = new URL(page.url()).pathname.split("/").pop();
  await page.locator("[data-pick-section]").tap();
  await page.locator("[data-edit-chapter=HERO]").tap();
  const quick = page.locator("[data-quick-edit]");
  await quick.locator("[name=partnerOneName]").fill("Михаил");
  await page.locator("#studio-preview [data-photo-names]").getByText("Михаил",{exact:true}).waitFor();
  await quick.getByRole("button",{name:"Готово"}).tap();
  await page.locator("[data-edit-chapter=WELCOME]").tap();
  const greeting = "До встречи в августе у озера!";
  await quick.getByLabel("Обращение к гостям").fill(greeting);
  await page.locator("#studio-preview [data-vowly-block=WELCOME]").getByText(greeting,{exact:true}).waitFor();
  await quick.getByRole("button",{name:"Готово"}).tap();
  await page.locator("[data-edit-chapter=TIMELINE]").tap();
  await page.locator("[data-studio-block=TIMELINE][data-open=true]").waitFor();
  await page.locator("[data-quick-edit=TIMELINE]").getByRole("button",{name:"Готово"}).tap();
  await page.locator("[data-preview-toggle]").tap();
  const file = page.waitForEvent("filechooser");
  await page.getByRole("button",{name:"Добавить фото",exact:true}).tap();
  await (await file).setFiles("public/vowly/landing/cover-2027.webp");
  await page.getByText("Обложка сохранена.", {exact:true}).waitFor();
  await page.locator("[data-cover-crop-frame] [data-photo-names]").getByText("Михаил",{exact:true}).waitFor();
  await area("music").tap();
  const panel = page.getByTestId("studio-music");
  await panel.locator("li audio").first().waitFor({state:"attached"});
  assert.equal(await panel.locator("li").count(),2);
  for (const title of ["Всё начинается с нас", "Вальс у озера"]) {
    await panel.getByRole("button",{name:"Послушать: "+title}).tap();
    await page.waitForFunction(()=>[...document.querySelectorAll("li audio")].some(a=>!a.paused && a.currentTime > 0));
    await panel.getByRole("button",{name:"Пауза: "+title}).tap();
  }
  await panel.locator("button[aria-pressed=false]").first().tap();
  await panel.locator("button[aria-pressed=true]").waitFor();
  await saved();
  await page.reload();
  await panel.locator("button[aria-pressed=true]").waitFor();
  await page.getByTestId("music-file").setInputFiles("public/vowly/audio/letter.mp3");
  await panel.getByText("letter.mp3",{exact:true}).waitFor();
  await saved();
  await page.reload();
  await panel.getByText("letter.mp3",{exact:true}).waitFor();
  await tab("publish").tap();
  await page.getByTestId("publication-submit").tap();
  await page.locator(".publish-result > a").waitFor();
  const res = await page.request.get("/api/wedding-sites/"+id);
  assert.ok(res.ok());
  const {slug} = await res.json();
  assert.ok(slug);
  const guest = await browser.newPage({baseURL:origin.origin,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  guest.on("pageerror", e=>errors.push(e.message));
  await guest.addInitScript(() => {
    let touched = false;
    document.addEventListener("click", event => { if (event.isTrusted) touched = true; }, true);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!touched) {
        this.setAttribute("data-blocked", "true");
        return Promise.reject(new DOMException("Tap required", "NotAllowedError"));
      }
      return play.call(this);
    };
  });
  await guest.goto("/wedding/"+encodeURIComponent(slug));
  await guest.locator("[data-invitation-ready=true]").waitFor();
  await guest.locator('article[data-chapter-finish="JOURNAL"] [data-photo-names]').getByText("Михаил",{exact:true}).waitFor();
  await guest.locator('[data-vowly-block="WELCOME"]').getByText(greeting,{exact:true}).waitFor();
  assert.equal(await guest.locator("[data-quick-edit]").count(),0);
  assert.equal(await guest.locator("[data-edit-chapter]").count(),0);
  const toggle = guest.locator("[data-cover-audio] button");
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute("title"),"letter.mp3");
  await guest.locator("[data-cover-audio] audio[data-blocked]").waitFor({state:"attached"});
  assert.equal(await toggle.getAttribute("aria-label"), "Включить музыку");
  assert.equal(await guest.locator(".public-language-switch").count(), 0);
  const cover = guest.locator('[data-vowly-block="HERO"]');
  assert.ok((await toggle.boundingBox()).y + (await toggle.boundingBox()).height <= (await cover.boundingBox()).y + 1);
  await cover.tap();
  await guest.waitForFunction(()=>document.querySelector("[data-cover-audio] audio")?.currentTime > 0);
  await toggle.tap();
  await guest.waitForFunction(()=>document.querySelector("[data-cover-audio] audio")?.paused);
  await cover.tap();
  assert.ok(await guest.locator("main audio").evaluate(el=>el.paused), "The cover never overrides pause");
  await guest.reload();
  await toggle.waitFor();
  await cover.tap();
  assert.ok(await guest.locator("main audio").evaluate(el=>el.paused), "Remember silence on this device");
  await toggle.tap();
  await guest.waitForFunction(()=>document.querySelector("main audio")?.currentTime > 0);
  await guest.evaluate(()=>window.scrollTo(0, innerHeight * 1.5));
  await guest.waitForFunction(()=>scrollY > innerHeight);
  assert.ok(Math.abs((await toggle.boundingBox()).y) < 1, "The pause control stays within reach");
  await toggle.tap();
  const desktop = await browser.newPage({viewport:{width:1440,height:900}});
  await desktop.goto(guest.url());
  await desktop.waitForFunction(()=>document.querySelector("[data-cover-audio] audio")?.currentTime > 0);
  await desktop.getByRole("button",{name:"Поставить музыку на паузу"}).click();
  assert.ok(await desktop.locator("main audio").evaluate(el=>el.paused));
  assert.deepEqual(errors,[]);
  console.log("PASS mobile creation, tap-to-edit, photo, library, MP3, persistence, publication, autoplay and gesture fallback, sticky pause and remembered silence");
} finally {
  await browser.close();
}
