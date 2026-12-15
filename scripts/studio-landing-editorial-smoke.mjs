import assert from "node:assert/strict";
const url = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(url.protocol === "https:" || ["localhost", "127.0.0.1"].includes(url.hostname));
const res = await fetch(url);
assert.equal(res.status, 200);
const html = await res.text();
assert.ok(html.includes('data-landing-edition="editorial"'), "expect the new homepage");
for (const id of ["how","features","templates","folk-collection","after","faq"]) {
  assert.ok(html.includes('id="' + id + '"'), "missing " + id);
}
assert.match(html, /\/demo\/red-window\/after-wedding/);
assert.match(html, /\/dashboard/);
assert.match(html, /Вопросы по вашему сценарию/);
console.log("PASS homepage HTML: editor, guest walkthrough, catalog, dashboard, and after-wedding");

if (process.env.VOWLY_LANDING_BROWSER === "1") {
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname), "interactive smoke uses disposable local server");
  const { createRequire } = await import("node:module");
  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args: ["--no-sandbox"] });
  try {
    for (const [width, height] of [[320,680],[390,844],[768,844],[1440,900]]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
      const errors = [];
      const writes = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route("**/*", route => {
        if (["GET", "HEAD", "OPTIONS"].includes(route.request().method())) return route.continue();
        writes.push(route.request().url());
        return route.abort();
      });
      await page.goto(url.href);
      const hero = page.locator('[data-product-section="hero"]');
      const cta = hero.getByRole("link", { name: "Создать приглашение", exact: true });
      const notice = page.locator(".cookie-banner button");
      await notice.waitFor();
      assert.equal(await cta.evaluate(a => {
        const r = a.getBoundingClientRect();
        return r.bottom <= innerHeight && r.top >= 0 && a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }), true, "CTA visible before consent at " + width);
      await notice.click();
      const sequential = await page.evaluate(() => {
        const y = node => node.getBoundingClientRect();
        const groups = [
          [...document.querySelector('[data-product-section="hero"]').children],
          [...document.querySelector('[data-product-section="stats"]').children],
          [...document.querySelector("#how").children],
          [...document.querySelector("#features").firstElementChild.children],
          [...document.querySelector("#features dl").children],
          [...document.querySelectorAll("#templates article")],
          [...document.querySelector("#after").children],
          [...document.querySelector("#faq").children],
        ];
        return groups.map(nodes => nodes.every((node, i) => i === 0 || y(node).top >= y(nodes[i-1]).bottom - 1));
      });
      assert.deepEqual(sequential, Array(8).fill(true), "every content group is stacked at " + width);
      await hero.locator("img").evaluate(img => img.decode());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "no horizontal clipping at " + width);
      if (process.env.VOWLY_SCREEN_DIR) {
        await page.screenshot({path: process.env.VOWLY_SCREEN_DIR + "/home-" + width + ".png"});
      }
      const features = page.locator("#features");
      await features.getByRole("button", { name: "Ссылка", exact: true }).click();
      assert.equal(await features.locator("#guest-example svg").count(), 1);
      await features.getByRole("button", { name: "Ответы", exact: true }).click();
      await features.getByRole("button", { name: /Да|Приду/ }).click();
      await features.getByLabel("Выбор блюда").selectOption("Ризотто");
      assert.equal(await features.getByRole("status").innerText(), "Придёт · Ризотто");
      await features.getByRole("button", { name: /Нет|Не смогу|Не приду/ }).click();
      assert.equal(await features.getByLabel("Выбор блюда").count(), 0);
      assert.equal(await features.getByRole("status").innerText(), "Не придёт");
      assert.equal(await features.getByRole("link", {name: "Открыть кабинет пары"}).getAttribute("href"), "/dashboard");
      assert.deepEqual(writes, []);
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
  console.log("PASS homepage at 320/390/768/1440, public-only sample, accepting/declining updates the sample dashboard");
}
