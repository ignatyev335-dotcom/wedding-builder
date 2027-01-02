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
    const images = new Set();
    const oversized = [];
    page.on("request", r => {
      if (r.resourceType() !== "image") return;
      const url = new URL(r.url());
      images.add(url.searchParams.get("url") || url.pathname);
      if (/^\/invitations\/(luna\/portrait|bloom\/bouquet|lake\/(left|right)(-wave)?)\.webp$/.test(url.pathname)) {
        oversized.push(url.pathname);
      }
    });
    await page.route("**/*", route => {
      if (["GET","HEAD","OPTIONS"].includes(route.request().method())) return route.continue();
      unexpected.push(route.request().method());
      return route.abort();
    });
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2","no"));
    await page.goto(origin.href, { waitUntil: "domcontentloaded" });
    const header = page.locator(".atelier header");
    assert.equal(await header.locator("nav a").filter({hasText:"Инструменты"}).getAttribute("href"), "/tools");
    const account = header.getByRole("link", {name:"Личный кабинет"});
    assert.equal(await account.getAttribute("href"), "/dashboard");
    assert.equal((await account.innerText()).trim(), "Личный кабинет");
    assert.ok((await account.boundingBox()).height >= 44);
    await page.waitForFunction(() => !document.querySelector("#trial button").disabled);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(!images.has("/invitations/scarf/kerchief.webp"), "last print loaded before the collection was browsed");
    const rail = page.locator("#templates .posters");
    await rail.evaluate(track => track.scrollIntoView({block:"center",behavior:"instant"}));
    await page.waitForFunction(() => {
      const rail = document.getElementById("gallery-cards");
      const frame = rail.getBoundingClientRect();
      return [...rail.querySelectorAll("a")].every(a => {
        const card = a.getBoundingClientRect();
        return card.right <= frame.left || card.left >= frame.right || !!a.querySelector("[data-print]")?.offsetHeight;
      });
    });
    assert.deepEqual(oversized, [], "the gallery requested full-size invitation artwork");
    const first = rail.locator("a").first();
    await first.focus();
    await page.keyboard.press("End");
    await page.waitForFunction(() => {
      const last = document.querySelector("#gallery-cards a:last-child");
      return document.activeElement === last && !!last.querySelector("[data-print]")?.offsetHeight;
    });
    await page.waitForFunction(() => performance.getEntriesByType("resource").some(r => {
      const url = new URL(r.name);
      return (url.searchParams.get("url") || url.pathname) === "/invitations/scarf/kerchief.webp";
    }));
    assert.ok(!images.has("/invitations/sweet/cake.webp"), "jumping to the last print should skip the middle of the rail");
    await page.keyboard.press("Home");
    await page.evaluate(() => scrollTo({top:0,behavior:"instant"}));
    if (viewport.width < 850) {
      const menu = header.getByRole("button", { name: "Меню" });
      await menu.click();
      await page.keyboard.press("Escape");
      await header.locator('[aria-expanded="false"]').waitFor();
      assert.equal(await menu.evaluate(button => button === document.activeElement), true);
    }
    const trial = page.locator("#trial");
    assert.match(await trial.locator(".day").innerText(), /Выберите дату/);
    const closing = page.locator(".last");
    assert.match(await closing.innerText(), /Ваша свадьба/);
    await closing.getByRole("button").click();
    await page.waitForFunction(() => document.activeElement === document.querySelector("#trial input"));
    const names = trial.locator("input:not([type=date])");
    await names.first().fill("Лада");
    assert.match(await closing.innerText(), /Ваша свадьба/);
    await names.last().fill("Глеб");
    assert.equal(await closing.locator("time").count(), 0, "sample date leaked");
    await trial.getByLabel("Дата свадьбы").fill("2031-07-14");
    assert.equal(await page.locator("main .paper").count(), 1);
    assert.equal(await page.locator("#designs").count(), 0);
    assert.match(await page.locator(".scene").textContent(), /ЛадаиГлеб/);
    assert.match(await closing.innerText(), /14 июля 2031/);
    await names.last().fill(" ");
    assert.match(await closing.innerText(), /Ваша свадьба/);
    await names.last().fill("Глеб");

    await names.first().fill("Константин-Владислав");
    await names.last().fill("Екатерина-Александра");
    await page.evaluate(() => document.fonts.ready);
    for (const size of [viewport.width > 600 ? 320 : 1000, viewport.width]) {
      await page.setViewportSize({...viewport, width: size});
      await page.waitForFunction(() => {
        const signatures = document.querySelectorAll(".signatures");
        return signatures.length === 2 && [...signatures].every(label =>
          label.children[1]?.textContent === "и" && label.scrollWidth <= label.clientWidth + 1);
      });
    }
    assert.ok(await names.evaluateAll(inputs => inputs.every(field => field.scrollWidth <= field.clientWidth + 2)));
    await names.first().fill("Лада");
    await names.last().fill("Глеб");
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
    for (const link of await rail.locator("a").all()) {
      await link.scrollIntoViewIfNeeded();
      await link.locator("[data-print] [data-invitation-cover]").waitFor({state:"attached"});
    }
    assert.equal(await rail.locator("[data-print] [data-invitation-cover]").count(), demos.length);
    const art = await rail.locator("img").evaluateAll(images => images.map(img => img.getAttribute("src")));
    assert.ok(art.length > 0);
    for (const src of art) assert.match(src, /^\/invitations\/[a-z-]+\/(pavilion|brooch|bands|camera|lacquer|arm|river|volga|dance)\.webp$/);
    const card = rail.locator('a[href="/demo/mayskaya-siren"]');
    await card.click();
    await page.getByRole("link", { name: "На главную", exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#trial input')?.value === "Лада");
    await page.waitForFunction(() => {
      const current = document.querySelector('#templates .all a[href="/demo/mayskaya-siren"]');
      const box = current?.getBoundingClientRect();
      return box && box.top >= 0 && box.bottom <= innerHeight;
    }, null, { timeout: 5000 });
    assert.equal(new URL(page.url()).search, "");
    assert.equal(await names.last().inputValue(), "Глеб");
    await page.locator("#templates .under").click();
    await page.waitForFunction(() => {
      const title = document.querySelector('#templates h2').getBoundingClientRect();
      return title.top >= 0 && title.bottom < innerHeight;
    }, null, { timeout: 4000 });
    await card.evaluate(link => {
      const row = link.closest(".posters").getBoundingClientRect();
      const bounds = link.getBoundingClientRect();
      if (bounds.left < row.left - 1 || bounds.right > row.right + 1) throw Error("Selected style is outside the collapsed collection");
    });
    await rail.locator("a").first().press("ArrowRight");
    assert.ok(await rail.locator("a").nth(1).evaluate(link => document.activeElement === link));
    await page.keyboard.press("Home");
    assert.ok(await rail.locator("a").first().evaluate(link => document.activeElement === link));
    assert.equal(await page.locator("main #templates, main #how, main #tools, main #faq").count(), 4);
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
    const footer = page.locator("footer");
    assert.equal(await footer.getByRole("link").count(), 6);
    await page.setViewportSize({ ...viewport, width: 820 });
    assert.ok(await footer.evaluate(el => {
      const [privacy,terms] = ["privacy","terms"].map(slug => el.querySelector('a[href="/'+slug+'"]').getBoundingClientRect());
      return privacy.top === terms.top && privacy.right < terms.left && terms.right <= innerWidth;
    }));
    await page.setViewportSize(viewport);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    if (viewport.width === 1440) {
      // A restricted browser must still have a visible way to start.
      await page.setViewportSize({ ...viewport, width: 851 });
      await page.evaluate(() => {
        Object.defineProperty(window.sessionStorage, "setItem", { configurable: true, value() { throw new Error("blocked"); } });
      });
      await trial.getByRole("button").click();
      const direct = trial.getByRole("alert").getByRole("link");
      await direct.waitFor();
      assert.equal(await direct.getAttribute("href"), "/create");
      assert.ok(await direct.evaluate(a => a.getBoundingClientRect().bottom <= a.closest("#fitting").getBoundingClientRect().bottom));
      await page.evaluate(() => { delete window.sessionStorage.setItem; });
      await page.setViewportSize(viewport);
    }
    await (viewport.width === 320 ? trial : closing).getByRole("button").click();
    await page.waitForFunction(() => document.querySelector('input[name="partnerOneName"]')?.value === "Лада");
    assert.equal(await page.locator('input[name="partnerTwoName"]').inputValue(), "Глеб");
    assert.equal(await page.locator('input[name="weddingDate"]').inputValue(), "2031-07-14");
    assert.equal(new URL(page.url()).pathname, "/create");
    assert.equal(new URL(page.url()).searchParams.get("theme"), "in-frame");
    assert.equal(await page.locator('input[name="acceptedTerms"]').isChecked(), false);
    assert.doesNotMatch(decodeURIComponent(page.url()), /Лада|Глеб|2031-07-14/);
    assert.deepEqual(unexpected, [], "preview and transfer must not create invitations");
    await page.goto(origin.href, { waitUntil: "domcontentloaded" });
    await trial.getByRole("button").waitFor();
    await page.waitForFunction(() => !document.querySelector("#trial button").disabled);
    await names.first().fill("Лада");
    await names.last().fill("Глеб");
    await trial.getByLabel("Дата свадьбы").fill("2031-07-14");
    await rail.locator('a[href="/demo/gorko"]').click();
    await page.waitForURL(/\/demo\/gorko$/);
    await page.locator('[data-invitation-ready="true"]').first().waitFor({ state: "attached" });
    assert.doesNotMatch(decodeURIComponent(page.url()), /Лада|Глеб|2031-07-14/);
    await page.getByRole("link", { name: "После свадьбы", exact: true }).click();
    await page.waitForURL(/\/after-wedding$/);
    await page.locator('header a[href^="/create?"]').click();
    await page.waitForFunction(() => document.querySelector('input[name="partnerOneName"]')?.value === "Лада");
    assert.equal(await page.locator('input[name="partnerTwoName"]').inputValue(), "Глеб");
    assert.equal(await page.locator('input[name="weddingDate"]').inputValue(), "2031-07-14");
    assert.equal(await page.locator('input[name="acceptedTerms"]').isChecked(), false);
    assert.equal(new URL(page.url()).search, "?theme=gorko");
    assert.deepEqual(unexpected, [], "selecting a demo must not submit or send form data");
    await page.close();
  }
} finally {
  await browser.close();
}
console.log("PASS landing: fitting, catalogue, RSVP, team, tools and private handoff");
