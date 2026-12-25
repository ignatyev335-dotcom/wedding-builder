import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3109");
assert.ok(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname));
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined });

try {
  for (const [slug, width, reducedMotion] of [
    ["svadebnaya-vecherinka", 390, "no-preference"],
    ["svadebnaya-vecherinka", 1440, "reduce"],
    ["mayskaya-siren", 390, "no-preference"],
    ["golubaya-gortenziya", 389, "no-preference"],
    ["siniy-chas", 393, "no-preference"],
    ["barhatny-sezon", 390, "no-preference"],
    ["svet", 1440, "no-preference"],
    ["in-frame", 390, "reduce"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 840 }, reducedMotion });
    await page.goto(new URL("/demo/" + slug, origin).href, { waitUntil: "domcontentloaded" });
    await page.locator('[data-invitation-ready="true"] article[data-edition]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (slug === "svadebnaya-vecherinka") {
      const stage = page.locator('article[data-edition="party"]');
      const issues = await stage.evaluate(root => {
        const errors = [];
        const names = root.querySelector('[data-vowly-block="HERO"] h1');
        if (names.innerText.replace(/\s/g,"") !== names.textContent.replace(/\s/g,"")) errors.push("cover changes name casing");
        // Inspect the frame before ResizeObserver can refit the text after rotation.
        const initialWidth = root.style.width;
        for (const size of [844,320]) {
          root.style.width = size + "px";
          if (names.scrollWidth > names.clientWidth + 1) errors.push("cover names overflow on resize to " + size);
        }
        root.style.width = initialWidth;
        for (const section of root.querySelectorAll('[data-vowly-block]')) {
          if (section.offsetWidth < root.clientWidth - 1) errors.push(section.dataset.vowlyBlock + " shares a row");
        }
        const top = node => node.getBoundingClientRect().top;
        const timer = root.querySelector('[role="timer"]');
        const table = root.querySelector("table");
        if (top(timer) < top(table) + table.offsetHeight) errors.push("timer beside calendar");
        const labels = [...timer.querySelectorAll("span")];
        for (const label of labels) {
          const digits = label.parentElement.querySelector("strong");
          const middle = el => el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2;
          if (Math.abs(middle(digits) - middle(label)) > 1 || Math.abs(top(label) - top(labels[0])) > 1 ||
              label.scrollWidth > label.clientWidth + 1 || label.offsetHeight > 1.4 * parseFloat(getComputedStyle(label).fontSize))
            errors.push("timer label: " + label.textContent);
        }
        const gallery = root.querySelector('[data-vowly-block="GALLERY"] [data-layer="picture"]');
        const strip = gallery.querySelector('[data-composition="pair"]');
        const slot = getComputedStyle(gallery,"::before");
        if (!strip || !slot.backgroundImage.includes("instant.webp") ||
            Math.abs(top(strip) - top(gallery) - parseFloat(slot.height) * .88) > 2)
          errors.push("photo strip detached from camera slot");
        const rows = root.querySelectorAll('[data-vowly-block="TIMELINE"] li');
        const icon = rows[0].querySelector("span:has(img)");
        const anchor = icon.nextSibling;
        icon.remove();
        const times = Array.from(rows, row => row.querySelector("time").getBoundingClientRect().left);
        rows[0].insertBefore(icon,anchor);
        if (Math.max(...times) - Math.min(...times) > 1) errors.push("mixed timeline icons shift the time column");
        const dress = root.querySelector('[data-vowly-block="DRESS_CODE"]');
        const colors = dress.querySelectorAll('[data-layer="picture"] > span');
        const titleTop = top(dress.querySelector("h2"));
        if (!colors.length || [...colors].some(el => el.getBoundingClientRect().bottom > titleTop))
          errors.push("palette missing or overlaps dress heading");
        const looks = dress.querySelectorAll("img");
        if (looks.length < 2 || [...looks].some(img => !getComputedStyle(img.parentElement,"::after").backgroundImage.includes("clip.webp")))
          errors.push("missing individual clips");
        return errors;
      });
      assert.deepEqual(issues, [], slug + " " + width + ": " + issues.join(", "));
    }
    const timeline = page.locator('[data-vowly-block="TIMELINE"]');
    assert.ok(await timeline.evaluate(el => el.getBoundingClientRect().top > innerHeight));
    await timeline.evaluate(el => {
      window.entrances = [];
      el.addEventListener("animationstart", event => {
        if (event.target === el) window.entrances.push(event.animationName);
      });
    });
    const enter = () => timeline.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "start" }));
    // At a slow scroll the old animation finished before the title was visible.
    await timeline.evaluate(el => window.scrollBy({
      top: el.getBoundingClientRect().top - innerHeight + 40, behavior: "instant",
    }));
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.entrances.length), 0);
    await page.evaluate(() => window.scrollBy({ top: 110, behavior: "instant" }));
    if (reducedMotion === "no-preference") {
      await page.waitForFunction(() => window.entrances.length > 0, null, { timeout: 3000 });
      await timeline.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(150);
    await enter();
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => window.entrances.length), reducedMotion === "reduce" ? 0 : 1);
    assert.equal(await timeline.evaluate(el => getComputedStyle(el).opacity), "1");
    const faq = page.locator('[data-vowly-block="FAQ"] summary').first();
    const isOpen = () => faq.evaluate(el => el.parentElement.open);
    const initial = await isOpen();
    await faq.focus();
    await faq.press("Enter");
    assert.equal(await isOpen(), !initial);
    await faq.press("Enter");
    assert.equal(await isOpen(), initial);
    await page.close();
    console.log("PASS", slug, width, reducedMotion);
  }
} finally {
  await browser.close();
}
