import assert from "node:assert/strict";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "https:" || ["localhost", "127.0.0.1"].includes(origin.hostname));
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  for (const viewport of [{width:320,height:680},{width:390,height:844},{width:1440,height:900}]) {
    const page = await browser.newPage({ viewport, locale:"ru-RU", reducedMotion:"reduce" });
    const unexpected = [];
    await page.route("**/*", route => {
      if (["GET","HEAD","OPTIONS"].includes(route.request().method())) return route.continue();
      unexpected.push(route.request().method());
      return route.abort();
    });
    await page.goto(origin.href);
    const primary = page.locator('[data-product-section="hero"] a[href^="/create"]').first();
    await primary.waitFor();
    assert.equal(await page.locator('[data-collection="lake"]').count(), 1);
    await page.locator(".cookie-banner").waitFor();
    const available = await primary.evaluate(el => {
      const r=el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    assert.ok(available, "first-visit cookie notice must leave the main call to action usable");
    await page.locator(".cookie-banner").getByRole("button", { name: "Только нужные" }).click();
    const fitting = page.locator("#how");
    const themes = ["in-frame","more-na-dvoih","oranzhereya","vspyshka","svet","eshche-kadr","na-povtore","sladko","barhatny-sezon","siniy-chas","golubaya-gortenziya"];
    const cards = page.locator("#templates [data-style]");
    assert.deepEqual(await cards.evaluateAll(items => items.map(item => item.dataset.style)), themes);
    assert.deepEqual(await cards.locator("strong").allTextContents(), ["Вдвоём","Море на двоих","Оранжерея","Вспышка","Свет","Ещё кадр","На повторе","Сладко!","Бархатный сезон","Синий час","Голубая гортензия"]);
    assert.ok(await cards.evaluateAll(items => {
      const grid = items[0].parentElement.getBoundingClientRect();
      return items.every((item,i) => {
        const rect = item.getBoundingClientRect();
        const next = items[i+1]?.getBoundingClientRect();
        return Math.abs(rect.right-grid.right)<1 || (next && Math.abs(next.top-rect.top)<1);
      });
    }), "No empty column at the end of a catalog row");
    assert.equal(await page.locator("#after a").getAttribute("href"), "/demo/in-frame/after-wedding");
    await fitting.locator("[data-cinema-film]").click();
    await fitting.locator("[data-film-shot=open]").waitFor();
    await fitting.locator("[data-cinema-film]").click();
    await fitting.locator("[data-film-shot=closed]").waitFor();
    await fitting.getByRole("button", {name: "Примерить обложку"}).click();
    await fitting.getByLabel("Первое имя", {exact:true}).fill("Лада");
    await fitting.getByLabel("Второе имя", {exact:true}).fill("Глеб");
    await fitting.getByLabel("Дата свадьбы", {exact:true}).fill("2031-07-14");
    assert.equal(await fitting.getByText(/Шрифт имён|Палитра ·/).count(),0);
    const cover = fitting.locator('[data-invitation-cover="in-frame"]');
    await cover.waitFor();
    assert.match(await cover.textContent(), /ЛадаиГлеб/);
    await fitting.getByRole("link",{name:"Продолжить с этим шаблоном",exact:true}).click();
    await page.locator('[data-testid="studio-create"][data-create-ready="true"]').waitFor();
    await page.waitForFunction(()=>document.querySelector('input[name="partnerOneName"]')?.value==="Лада");
    assert.equal(await page.locator('input[name="partnerTwoName"]').inputValue(),"Глеб");
    assert.equal(await page.locator('input[name="weddingDate"]').inputValue(),"2031-07-14");
    assert.equal(new URL(page.url()).pathname,"/create");
    assert.equal(new URL(page.url()).searchParams.get("theme"),"in-frame");
    const stationery = page.getByLabel("Ваши имена на приглашении");
    assert.equal(await stationery.locator('[data-invitation-cover="in-frame"]').textContent(), "ЛадаиГлеб");
    assert.equal(await stationery.isVisible(), viewport.width === 1440);
    assert.equal(await page.locator('input[name="acceptedTerms"]').isChecked(),false);
    assert.doesNotMatch(decodeURIComponent(page.url()), /Лада|Глеб|2031-07-14/);
    assert.deepEqual(unexpected,[],"preview and transfer must not create invitations");
    await page.close();
  }
} finally { await browser.close(); }
console.log("PASS first action usable, fitting carries names and date without creating an invitation");
