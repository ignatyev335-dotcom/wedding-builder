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
  await page.getByRole("button", { name: "Только нужные" }).click();
  await page.locator("#trial").getByRole("button", { name: /Создать/ }).click();
  await page.locator("[data-create-ready=true]").waitFor();
  await page.locator("[name=partnerOneName]").fill("Павел");
  await page.locator("[name=partnerTwoName]").fill("Ольга");
  await page.locator("[name=weddingDate]").fill((new Date().getFullYear()+2)+"-06-18");
  await page.locator("[name=acceptedTerms]").check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  const id = new URL(page.url()).pathname.split("/").pop();
  await page.locator("[data-preview-toggle]").tap();
  await page.getByRole("button",{name:"Выбрать раздел для правки",exact:true}).tap();
  await page.locator("[data-edit-chapter=HERO]").tap();
  const quick = page.locator("[data-quick-edit]");
  await quick.locator("[name=partnerOneName]").fill("Михаил");
  await page.locator("#studio-preview [data-vowly-block=HERO] h1").getByText("Михаил",{exact:true}).waitFor();
  await quick.getByRole("button",{name:"Готово"}).tap();
  await page.locator("[data-edit-chapter=WELCOME]").tap();
  const greeting = "До встречи в августе у озера!";
  await quick.getByLabel("Заголовок для общей ссылки").fill(greeting);
  await page.locator("#studio-preview [data-vowly-block=WELCOME]").getByText(greeting,{exact:true}).waitFor();
  await quick.getByRole("button",{name:"Готово"}).tap();
  await page.locator("[data-edit-chapter=TIMELINE]").tap();
  await page.locator("[data-studio-block=TIMELINE][data-open=true]").waitFor();
  await page.locator("[data-quick-edit=TIMELINE]").getByRole("button",{name:"Готово"}).tap();
  await page.locator("[data-preview-toggle]").tap();
  await page.locator("[data-studio-next]").tap();
  await page.getByTestId("cover-photo-input").setInputFiles("public/vowly/landing/cover-2027.webp");
  await page.getByText("Обложка сохранена.", {exact:true}).waitFor();
  const photo = page.locator("[data-cover-crop-frame] img[alt='Ваше фото внутри рамки первого экрана']").first();
  await photo.waitFor();
  assert.ok(await photo.evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
  const panel = page.getByTestId("studio-music");
  const player = panel.locator("audio");
  const dew = panel.locator('[data-track-id="vowly-suite-dew"]');
  const builtIns = panel.locator('[data-track-id^="vowly-suite-"], [data-track-id^="vowly-journal-"]');
  const premature = [];
  const monitor = request => {
    const url = new URL(request.url());
    if (/\.mp3$/i.test(url.pathname) || (url.pathname === "/api/catalog" && url.searchParams.get("scope") !== "music")) {
      premature.push(url.pathname);
    }
  };
  page.on("request", monitor);
  const gate = Promise.withResolvers();
  await page.route("**/api/catalog?scope=music*", async route => {
    await gate.promise;
    await route.continue();
  }, { times: 1 });
  const response = page.waitForResponse(r => r.url().includes("/api/catalog?scope=music"));
  await area("music").tap();
  try {
    await panel.waitFor();
    assert.equal(await builtIns.count(), 20, "Static collection renders before the catalog responds");
    assert.equal(await player.count(), 1);
    assert.equal(await player.getAttribute("src"), null);
    assert.equal(await player.getAttribute("preload"), "none");
  } finally {
    gate.resolve();
  }
  const catalog = await (await response).json();
  assert.deepEqual(Object.keys(catalog), ["tracks"]);
  assert.equal(catalog.tracks.find(track => track.id === "vowly-suite-dew")?.title, "Капли на стекле");
  await page.locator('[data-testid="studio-music"][data-catalog="ready"]').waitFor();
  assert.equal(await builtIns.count(), 20);
  assert.equal(await panel.locator("li").count(), catalog.tracks.length);
  assert.equal(await dew.locator("strong").innerText(), "Капли на стекле");
  page.off("request", monitor);
  assert.deepEqual(premature, [], "No MP3 or full catalog before Play");
  for (const title of ["Всё начинается с нас", "Вальс у озера", "Капли на стекле"]) {
    await panel.getByRole("button",{name:"Послушать: "+title}).tap();
    assert.match(await player.getAttribute("src"), /^\/vowly\/audio\/encore\//);
    await page.waitForFunction(() => {
      const audio = document.querySelector('[data-testid="studio-music"] audio');
      return audio && !audio.paused && audio.currentTime > 0;
    });
    await panel.getByRole("button",{name:"Пауза: "+title}).tap();
    assert.ok(await player.evaluate(audio => audio.paused));
    assert.equal(await player.count(), 1);
  }
  assert.equal(await panel.locator('li[data-selected="true"]').count(), 0, "Listening is not selection");
  await panel.getByRole("button",{name:"Нежные", exact:true}).tap();
  assert.equal(await builtIns.count(), 5);
  await dew.getByRole("button",{name:"Выбрать трек: Капли на стекле"}).tap();
  await dew.locator('button[aria-pressed="true"]').waitFor();
  await panel.getByRole("button",{name:"Камерные", exact:true}).tap();
  assert.equal(await dew.count(), 0);
  await panel.getByRole("button",{name:"Убрать музыку из приглашения"}).waitFor();
  await saved();
  await page.reload();
  await dew.getByRole("button",{name:"Убрать трек: Капли на стекле"}).waitFor();
  assert.equal(await player.getAttribute("src"), null);
  await panel.getByRole("button",{name:"Послушать: выбранная музыка"}).tap();
  assert.equal(await player.getAttribute("src"), "/vowly/audio/encore/suite-dew.mp3");
  await panel.getByRole("button",{name:"Убрать музыку из приглашения"}).tap();
  await panel.getByText("Без музыки",{exact:true}).waitFor();
  await saved();
  await page.getByTestId("music-file").setInputFiles("public/vowly/audio/letter.mp3");
  await panel.getByText("letter.mp3",{exact:true}).waitFor();
  assert.equal(await player.count(), 1, "The uploaded MP3 shares the preview player");
  await saved();
  await page.reload();
  await panel.getByText("letter.mp3",{exact:true}).waitFor();
  await tab("publish").tap();
  await page.getByTestId("publication-submit").tap();
  await page.locator(".publish-result > a").waitFor();
  // Use the owner's browser context: it supports secure cookies on loopback.
  const [status, slug] = await page.evaluate(async path => {
    const response = await fetch(path);
    return [response.status, (await response.json()).slug];
  }, "/api/wedding-sites/"+id);
  assert.equal(status, 200);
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
  await guest.locator('article[data-edition=duet] [data-vowly-block=HERO] img').first().waitFor();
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
  assert.ok((await toggle.boundingBox()).x < 32 && (await toggle.boundingBox()).y < 70);
  await cover.getByRole("heading", { level: 1 }).getByText("Михаил", { exact: true }).waitFor();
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
  await guest.waitForFunction(()=>document.querySelector("[data-cover-audio]").dataset.hidden==="true");
  await guest.evaluate(()=>window.scrollBy(0,-24));
  await guest.waitForFunction(()=>document.querySelector("[data-cover-audio]").dataset.hidden==="false");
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
