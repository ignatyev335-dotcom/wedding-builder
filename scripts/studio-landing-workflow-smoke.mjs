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
    page.setDefaultTimeout(45000);
    await page.goto(origin.href, { waitUntil: "domcontentloaded" });
    const primary = page.locator('[data-product-section="hero"] a[href^="/create"]').first();
    await primary.waitFor();
    assert.equal(await primary.evaluate(el => getComputedStyle(el).color), "rgb(255, 255, 255)",
      "Main action must retain white text on red after CSS bundling");
    assert.equal(await page.locator('[data-collection="lake"]').count(), 1);
    await page.locator(".cookie-banner").waitFor();
    const hero = page.locator('[data-product-section="hero"]');
    const next = hero.getByRole("button", { name: "Следующий дизайн" });
    for (const control of [primary, hero.getByRole('button', {name:'Вписать имена'})]) {
      const available = await control.evaluate(el => {
        const r=el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      });
      assert.ok(available, "Cookie notice must not cover creation or fitting at " + viewport.width);
    }
    const heading = await hero.locator("h1").boundingBox();
    assert.ok(heading.x >= 0 && heading.x + heading.width < viewport.width);
    if (viewport.width < 840) assert.ok(Math.abs((heading.x + heading.width / 2) - viewport.width / 2) < 2);
    await page.locator(".cookie-banner").getByRole("button", { name: "Только нужные" }).click();
    assert.equal(await primary.getAttribute("href"), "/create?theme=vspyshka");
    await hero.getByRole("button", {name:"Вписать имена"}).click();
    await hero.getByLabel("Имя жениха", {exact:true}).fill("Лада");
    await hero.getByLabel("Имя невесты", {exact:true}).fill("Глеб");
    await hero.getByLabel("Дата свадьбы", {exact:true}).fill("2031-07-14");
    assert.equal(await hero.getByText("14 июля 2031", {exact:true}).count(), 2);
    await next.click();
    assert.equal(await page.locator('[data-product-section="final"] a').getAttribute("href"), await primary.getAttribute("href"));
    assert.equal(await page.locator('header a[href^="/create"]').first().getAttribute("href"), await primary.getAttribute("href"));
    assert.equal(await primary.getAttribute("href"), "/create?theme=svet&resume=1");
    assert.match(await hero.textContent(), /ЛадаиГлеб/);
    const fitting = page.locator("#send");
    await page.getByRole("button", {name:/Все дизайны/}).click();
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
    const features = page.locator("#features");
    await features.getByRole("button",{name:"Да, буду"}).click();
    await features.getByLabel("Выбор блюда").selectOption("Рыба");
    await features.getByLabel("Нужен трансфер").check();
    await features.getByRole("button",{name:"Программа"}).click();
    await features.getByRole("button",{name:"Ответы"}).click();
    assert.match(await features.getByRole("status").textContent(), /Придёт.*Рыба.*Трансфер/);
    for (const slug of ["palette", "budget", "drinks", "checklist"]) {
      assert.equal(await page.locator('a[href="/tools/' + slug + '"]').count(), 1);
    }
    await cards.first().getByRole("button", {name:"Примерить «Вдвоём»"}).click();
    const cover = hero.locator('[data-invitation-cover="in-frame"]');
    await cover.waitFor();
    assert.match(await cover.textContent(), /ЛадаиГлеб/);
    await primary.click();
    await page.locator('[data-testid="studio-create"][data-create-ready="true"]').waitFor();
    await page.waitForFunction(()=>document.querySelector('input[name="partnerOneName"]')?.value==="Лада");
    assert.equal(await page.locator('input[name="partnerTwoName"]').inputValue(),"Глеб");
    assert.equal(await page.locator('input[name="weddingDate"]').inputValue(),"2031-07-14");
    assert.equal(new URL(page.url()).pathname,"/create");
    assert.equal(new URL(page.url()).searchParams.get("theme"),"in-frame");
    const stationery = page.getByLabel("Ваши имена на приглашении");
    assert.equal(await stationery.locator('[data-invitation-cover="in-frame"]').textContent(), "ЛадаиГлеб");
    assert.equal(await stationery.isVisible(), true);
    assert.equal(await page.locator('input[name="acceptedTerms"]').isChecked(),false);
    assert.doesNotMatch(decodeURIComponent(page.url()), /Лада|Глеб|2031-07-14/);
    assert.deepEqual(unexpected,[],"preview and transfer must not create invitations");
    await page.close();
  }
} finally { await browser.close(); }
console.log("PASS first action usable, fitting carries names and date without creating an invitation");
