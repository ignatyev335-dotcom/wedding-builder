import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3109");
assert.ok(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname));
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined });

try {
  for (const [slug, width, reducedMotion] of [
    ["reznoy-terem", 320, "reduce"],
    ["reznoy-terem", 390, "reduce"],
    ["reznoy-terem", 768, "reduce"],
    ["reznoy-terem", 1440, "reduce"],
    ["alyy-platok", 320, "reduce"],
    ["alyy-platok", 390, "reduce"],
    ["alyy-platok", 768, "reduce"],
    ["alyy-platok", 1440, "reduce"],
    ["beloe-tisnenie", 390, "reduce"],
    ["beloe-tisnenie", 1440, "reduce"],
    ["svadebnaya-vecherinka", 390, "no-preference"],
    ["svadebnaya-vecherinka", 1440, "reduce"],
    ["mayskaya-siren", 390, "no-preference"],
    ["mayskaya-siren", 1440, "reduce"],
    ["golubaya-gortenziya", 389, "no-preference"],
    ["golubaya-gortenziya", 1440, "reduce"],
    ["siniy-chas", 393, "no-preference"],
    ["barhatny-sezon", 390, "no-preference"],
    ["barhatny-sezon", 1440, "reduce"],
    ["svet", 390, "reduce"],
    ["svet", 1440, "no-preference"],
    ["in-frame", 390, "reduce"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 840 }, reducedMotion });
    await page.goto(new URL("/demo/" + slug, origin).href, { waitUntil: "domcontentloaded" });
    await page.locator('[data-invitation-ready="true"] article[data-edition]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (slug === "svet" || slug === "svadebnaya-vecherinka" || slug === "mayskaya-siren" || slug === "golubaya-gortenziya" || slug === "barhatny-sezon") {
      const stage = page.locator("article[data-edition]");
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
        if (root.dataset.edition === "hydrangea" || root.dataset.edition === "riviera") {
          const chapters = [...root.querySelectorAll("[data-vowly-block]")];
          for (const [i, section] of chapters.entries()) {
            const previous = chapters[i-1];
            if (previous && Math.abs(top(section) - previous.getBoundingClientRect().bottom) > 1)
              errors.push("break in paper before " + section.dataset.vowlyBlock);
          }
          if (root.dataset.edition === "riviera") {
            for (const unit of timer.children) {
              const tag = unit.getBoundingClientRect();
              for (const value of unit.children) {
                const box = value.getBoundingClientRect();
                if (box.left < tag.left || box.right > tag.right || box.top < tag.top || box.bottom > tag.bottom)
                  errors.push("text outside hotel tag: " + value.textContent);
              }
            }
          }
          const stack = names.firstElementChild;
          if (!stack || stack.children[1]?.textContent !== "и" || stack.scrollWidth > stack.clientWidth + 1)
            errors.push("cover names overflowing or missing");
          return errors;
        }
        if (root.dataset.edition === "svet") {
          const clock = timer.getBoundingClientRect();
          for (const [i, digits] of [...timer.querySelectorAll("strong")].entries()) {
            const box = digits.getBoundingClientRect();
            const x = clock.left + clock.width * [.136, .378, .62, .861][i];
            if (Math.abs(box.left + box.width / 2 - x) > 2 || digits.scrollWidth > digits.clientWidth + 1)
              errors.push("digits outside glass " + i);
          }
          if (root.querySelector('[data-vowly-block="HERO"] time')) errors.push("duplicate date");
          const photo = root.querySelector("[data-story-frame]");
          if (!photo || !getComputedStyle(photo.parentElement, "::after").backgroundImage.includes("pt-frame.webp"))
            errors.push("missing album frame");
          return errors;
        }
        if (root.dataset.edition === "lilac") {
          const chapters = [...root.querySelectorAll("[data-vowly-block]")];
          for (const [i, section] of chapters.entries()) {
            if (section.parentElement !== root || (i && section.offsetTop < chapters[i-1].offsetTop + chapters[i-1].offsetHeight - 1))
              errors.push(section.dataset.vowlyBlock + " not on its own row");
          }
          if (root.clientWidth >= 760) {
            const cover = chapters[0];
            const edge = cover.querySelector("[data-lilac-veil]");
            if (edge.getBoundingClientRect().right > names.getBoundingClientRect().left)
              errors.push("lilac branch overlaps names");
          }
          // The dial centres are part of the rendered artwork, not just the grid.
          const clock = timer.getBoundingClientRect();
          for (const [i, digits] of [...timer.querySelectorAll("strong")].entries()) {
            const box = digits.getBoundingClientRect();
            const x = clock.left + clock.width * (.1625 + .225 * i);
            const y = clock.top + clock.width * .216;
            if (Math.abs(box.left + box.width / 2 - x) > 1 || Math.abs(box.top + box.height / 2 - y) > 1)
              errors.push("digits outside dial " + i);
          }
          const program = root.querySelector('[data-vowly-block="TIMELINE"] ol');
          const clone = program.cloneNode(true);
          while (clone.children.length < 12) clone.append(program.firstElementChild.cloneNode(true));
          clone.children[2].querySelector("span:last-child").textContent = "Поздравления и общая фотография у фонтана в саду. ".repeat(3);
          program.after(clone);
          const stems = [...clone.querySelectorAll("li > i[aria-hidden]")];
          if (stems.length !== clone.children.length) errors.push("missing stems");
          for (const [i, stem] of stems.entries()) {
            const box = stem.getBoundingClientRect();
            if ((i && Math.abs(top(stem) - stems[i-1].getBoundingClientRect().bottom) > 1) ||
                box.left < root.getBoundingClientRect().left || box.height <= 0 ||
                parseFloat(getComputedStyle(stem, "::before").height) > root.clientWidth * .4)
              errors.push("gap or stretched flower at event " + i);
          }
          clone.remove();
          return errors;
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
    const footer = page.locator('[data-vowly-block="FOOTER"]');
    assert.equal(await footer.locator('[data-layer="caption"]').count(), 0, slug + ": no automatic sign-off");
    assert.equal((await footer.locator('[data-layer="title"]').innerText()).trim().toLowerCase(), "до встречи!", slug);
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
    if (slug === "alyy-platok") {
      const root = page.locator("article[data-edition=scarf]");
      const ratio = await root.locator("[data-story-frame]").first().evaluate(frame => frame.clientWidth / frame.clientHeight);
      const expected = await root.evaluate(el => el.clientWidth >= 760 ? 1.13 : 1);
      const issues = await root.evaluate(el => {
        const errors = [];
        const names = el.querySelector("h1");
        if (names.scrollWidth > names.clientWidth + 1) errors.push("name width");
        const labels = [...el.querySelectorAll('[role=timer] span')];
        if (labels.length !== 4 || labels.some(label =>
          label.scrollWidth > label.clientWidth + 1 ||
          Math.abs(label.getBoundingClientRect().top - labels[0].getBoundingClientRect().top) > 1
        )) errors.push("timer alignment");
        for (const section of el.querySelectorAll("[data-vowly-block]")) {
          if (section.offsetWidth < el.clientWidth - 1) errors.push(section.dataset.vowlyBlock);
        }
        return errors;
      });
      assert.deepEqual(issues, [], "Scarf layout at " + width);
      assert.ok(Math.abs(ratio - expected) < .01, "Scarf story frame at " + width + ": " + ratio);
    }
    if (slug === "reznoy-terem") {
      const root = page.locator("article[data-edition=terem]");
      await page.evaluate(() => document.fonts.ready);
      const dials = await root.locator("[role=timer] > div").evaluateAll(nodes => nodes.map(node => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return { center: x + width / 2, top: y, bottom: y + height, width };
      }));
      assert.equal(dials.length, 4);
      const [days, hours, minutes, seconds] = dials;
      assert.ok(days.bottom < hours.top && Math.abs(days.center - minutes.center) < 1);
      assert.ok(Math.max(hours.top, minutes.top, seconds.top) - Math.min(hours.top, minutes.top, seconds.top) < 1);
      assert.ok(hours.center + hours.width / 2 < minutes.center - minutes.width / 2);
      assert.ok(minutes.center + minutes.width / 2 < seconds.center - seconds.width / 2);
      assert.ok(await root.locator("h1").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      const fit = await timeline.evaluate(section => {
        const list = section.querySelector("ol");
        const rows = Array.from(list.children);
        const snapshot = () => {
          const box = section.getBoundingClientRect();
          const top = getComputedStyle(section, "::before");
          const bottom = getComputedStyle(section, "::after");
          return {
            height: box.height,
            cap: parseFloat(top.height),
            clear: section.querySelector("h2").getBoundingClientRect().top >= box.top + parseFloat(top.top) + parseFloat(top.height)
              && list.lastElementChild.getBoundingClientRect().bottom <= box.bottom - parseFloat(bottom.height),
          };
        };
        try {
          list.replaceChildren(rows[0]);
          const short = snapshot();
          for (let i = 0; i < 12; i++) list.append(rows[i % rows.length].cloneNode(true));
          return [short, snapshot()];
        } finally {
          list.replaceChildren(...rows);
        }
      });
      assert.ok(fit[0].cap > 0 && fit[0].cap === fit[1].cap && fit[1].height > fit[0].height);
      assert.ok(fit.every(scene => scene.clear), "Scroll end overlaps the schedule at " + width);
    }
    if (slug === "beloe-tisnenie") {
      const offset = await page.locator('[data-vowly-block="FAQ"]').evaluate(async section => {
        const ornament = section.querySelector("img");
        await ornament.decode();
        const center = ({ left, width }) => left + width / 2;
        return center(ornament.getBoundingClientRect()) - center(section.querySelector("h2").getBoundingClientRect());
      });
      assert.ok(Math.abs(offset) < 1, "FAQ ornament offset at " + width + ": " + offset);
    }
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
