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
    await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v1","no"));
    await page.goto(origin.href, { waitUntil: "domcontentloaded" });
    const header = page.locator(".atelier header");
    assert.equal(await header.locator("nav").getByText("Инструменты").getAttribute("href"), "/tools");
    const account = header.getByRole("link", {name:"Личный кабинет"});
    assert.equal(await account.getAttribute("href"), "/dashboard");
    assert.equal((await account.innerText()).trim(), "Личный кабинет");
    assert.ok((await account.boundingBox()).height >= 44);
    const trial = page.locator("#trial");
    const closing = page.locator(".last");
    assert.match(await closing.innerText(), /Ваша свадьба/);
    await closing.getByRole("button").click();
    await page.waitForFunction(() => document.activeElement === document.querySelector("#trial input"));
    const names = trial.locator("input:not([type=date])");
    await names.first().fill("Лада");
    assert.match(await closing.innerText(), /Ваша свадьба/);
    await names.last().fill("Глеб");
    assert.equal(await closing.locator("span").count(), 0, "sample date leaked");
    await trial.getByLabel("Дата свадьбы").fill("2031-07-14");
    assert.equal(await page.locator("main .paper").count(), 1);
    assert.equal(await page.locator("#designs").count(), 0);
    assert.match(await page.locator(".scene").textContent(), /Ладаи Глеб/);
    assert.match(await closing.innerText(), /14 июля 2031/);
    await names.last().fill(" ");
    assert.match(await closing.innerText(), /Ваша свадьба/);
    await names.last().fill("Глеб");

    const rail = page.locator("#templates .posters");
    await page.getByRole("button", {name:"Следующие приглашения"}).click();
    await page.waitForFunction(() => document.querySelector("#templates .posters").scrollLeft > 10);
    await page.getByRole("button", {name:"Предыдущие приглашения"}).click();
    await page.waitForFunction(() => document.querySelector("#templates .posters").scrollLeft < 1);
    await page.locator("#templates .under").click();
    await page.locator("#templates .posters.all").waitFor();
    assert.ok(await rail.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    const demos = await page.locator("#templates a").evaluateAll(links => links.map(a => a.pathname));
    assert.ok(demos.includes("/demo/in-frame") && demos.includes("/demo/more-na-dvoih"));
    assert.equal(new Set(demos).size, demos.length);
    assert.equal(await rail.locator("[data-print] [data-invitation-cover]").count(), demos.length);
    const art = await rail.locator("img").evaluateAll(images => images.map(img => img.getAttribute("src")));
    assert.ok(art.length > 0);
    for (const src of art) assert.match(src, /^\/invitations\/[a-z-]+\/(pavilion|brooch|bands|camera|lacquer|arm|river|volga)\.webp$/);
    await page.getByRole("button", {name:"Да, приду"}).click();
    await page.getByRole("button", {name:"Отправить ответ"}).click();
    assert.match(await page.locator("#how").getByRole("status").textContent(), /Придёт.*Рыба.*Нужен трансфер/);
    await page.getByRole("button", {name:"Для команды"}).click();
    assert.match(await page.locator(".dayplan").textContent(), /Координатор/);
    const tools = new Set();
    for (const tab of await page.locator("#tools button").all()) {
      await tab.click();
      for (const href of await page.locator('#tools a[href^="/tools/"]').evaluateAll(links => links.map(a => a.pathname))) tools.add(href);
    }
    assert.equal(tools.size, 12);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await (viewport.width === 320 ? trial : closing).getByRole("button").click();
    await page.waitForFunction(() => document.querySelector('input[name="partnerOneName"]')?.value === "Лада");
    assert.equal(await page.locator('input[name="partnerTwoName"]').inputValue(), "Глеб");
    assert.equal(await page.locator('input[name="weddingDate"]').inputValue(), "2031-07-14");
    assert.equal(new URL(page.url()).pathname, "/create");
    assert.equal(new URL(page.url()).searchParams.get("theme"), "in-frame");
    assert.equal(await page.locator('input[name="acceptedTerms"]').isChecked(), false);
    assert.doesNotMatch(decodeURIComponent(page.url()), /Лада|Глеб|2031-07-14/);
    assert.deepEqual(unexpected, [], "preview and transfer must not create invitations");
    await page.close();
  }
} finally {
  await browser.close();
}
console.log("PASS landing: fitting, catalogue, RSVP, team, tools and private handoff");
