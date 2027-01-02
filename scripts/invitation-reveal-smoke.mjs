import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3109");
assert.ok(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname));
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined });

try {
  for (const [slug, width, reducedMotion] of [
    ["alyy-platok", 320, "reduce"],
    ["alyy-platok", 390, "reduce"],
    ["alyy-platok", 768, "reduce"],
    ["alyy-platok", 1440, "reduce"],
    ["beloe-tisnenie", 390, "reduce"],
    ["beloe-tisnenie", 1440, "reduce"],
    ["eshche-kadr", 390, "no-preference"],
    ["svadebnaya-vecherinka", 390, "no-preference"],
    ["svadebnaya-vecherinka", 1440, "reduce"],
    ["mayskaya-siren", 320, "reduce"],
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
    ["in-frame", 390, "no-preference"],
    ["alyy-platok", 390, "no-preference"],
    ["beloe-tisnenie", 390, "no-preference"],
    ["oranzhereya", 390, "no-preference"],
    ["sladko", 390, "no-preference"],
    ["more-na-dvoih", 390, "no-preference"],
    ["vspyshka", 390, "no-preference"],
    ["na-povtore", 390, "no-preference"],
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
          const longNames = names.firstElementChild.cloneNode(true);
          longNames.firstElementChild.textContent = "Александр-Михаил";
          longNames.lastElementChild.textContent = "Валентина-Кристина";
          longNames.style.fontSize = "24px";
          names.append(longNames);
          const joiner = longNames.children[1];
          if (joiner.textContent !== "и" || parseFloat(getComputedStyle(joiner).fontSize) < 14)
            errors.push("unreadable joiner between long names");
          longNames.remove();
          for (const title of root.querySelectorAll("h2, h3, [data-vowly-block=HERO] h1 span")) {
            if (getComputedStyle(title).fontStyle !== "normal") errors.push("slanted heading: " + title.textContent);
          }
          for (const label of labels) {
            const probe = label.cloneNode(true);
            probe.textContent = "секунды";
            label.after(probe);
            const text = document.createRange();
            text.selectNodeContents(probe);
            if (text.getBoundingClientRect().width > probe.clientWidth * .92) errors.push("timer label touches the brass divider");
            probe.remove();
          }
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
    const animated = reducedMotion === "no-preference";
    const welcome = page.locator('[data-vowly-block="WELCOME"]').first();
    if (slug === "eshche-kadr") {
      assert.equal(await welcome.evaluate(el => getComputedStyle(el).opacity), "0", "Only the cover is visible on arrival");
    }
    const timeline = page.locator('[data-vowly-block="TIMELINE"]');
    assert.ok(await timeline.evaluate(el => el.getBoundingClientRect().top > innerHeight));
    await timeline.evaluate(el => {
      const title = el.querySelector("h2");
      const list = el.querySelector("ol, [data-program-row]") || el.querySelector("time");
      window.reveal = { frames: [], runs: 0 };
      let previous = 0;
      function sample() {
        const opacity = Number(getComputedStyle(el).opacity);
        if (opacity > 0 && opacity < 1) {
          if (!previous) window.reveal.runs++;
          const top = el.getBoundingClientRect().top;
          window.reveal.frames.push({
            opacity, title: title.getBoundingClientRect().top - top,
            list: list ? list.getBoundingClientRect().top - top : 0,
            lift: parseFloat(getComputedStyle(el).translate.split(" ").at(-1)) || 0,
          });
        }
        previous = opacity;
        requestAnimationFrame(sample);
      }
      sample();
    });
    const enter = () => timeline.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "start" }));
    // At a slow scroll the old animation finished before the title was visible.
    await timeline.evaluate(el => window.scrollBy({
      top: el.getBoundingClientRect().top - innerHeight * .78, behavior: "instant",
    }));
    await page.waitForTimeout(400);
    assert.equal(await timeline.evaluate(el => getComputedStyle(el).opacity), animated ? "0" : "1", slug + ": no ghost chapter");
    assert.equal(await page.evaluate(() => window.reveal.runs), 0);
    await page.evaluate(() => window.scrollBy({ top: innerHeight * .07, behavior: "instant" }));
    if (reducedMotion === "no-preference") {
      await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-vowly-block="TIMELINE"]')).opacity === "1", null, {timeout: 3500});
      const frames = await page.evaluate(() => window.reveal.frames);
      assert.ok(frames.length >= 5 && frames.some(f => f.opacity > .25 && f.opacity < .75), slug + ": fade has intermediate frames");
      assert.ok(frames[0].lift >= 24 && frames.at(-1).lift < 3, slug + ": the whole chapter eases into place");
      for (const [i, f] of frames.entries()) {
        const previous = frames[i-1]?.opacity ?? 0;
        assert.ok(f.opacity >= previous && f.opacity - previous < .2, slug + ": no sudden jumps");
        assert.ok(Math.abs(f.title - frames[0].title) < 1 && Math.abs(f.list - frames[0].list) < 1, slug + ": artwork and type stay aligned");
      }
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(150);
    await enter();
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(() => window.reveal.runs), reducedMotion === "reduce" ? 0 : 1);
    assert.equal(await timeline.evaluate(el => getComputedStyle(el).opacity), "1");
    if (reducedMotion === "reduce") assert.equal(await page.evaluate(() => window.reveal.frames.length), 0);
    if (animated && slug === "mayskaya-siren") {
      const form = page.locator('[data-vowly-block="RSVP"]');
      const scrollToForm = fraction => form.evaluate((el, f) => window.scrollBy({
        top: el.getBoundingClientRect().top - innerHeight * f, behavior: "instant",
      }), fraction);
      await scrollToForm(.98);
      await page.waitForTimeout(400);
      await scrollToForm(.70);
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-vowly-block="RSVP"]');
        return getComputedStyle(el).opacity === "1" && !el.style.getPropertyValue("--chapter-offset");
      }, null, {timeout: 3500});
      assert.equal(await form.evaluate(el => getComputedStyle(el).translate), "none", "A quick swipe settles the form");
      const field = page.locator('[data-vowly-block="FAQ"] summary').first();
      await field.focus();
      assert.equal(await field.evaluate(el => getComputedStyle(el.closest("section")).opacity), "1", "Focus reveals the destination immediately");
    }
    await footer.evaluate(el => el.scrollIntoView({ behavior:"instant", block:"end" }));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-vowly-block="FOOTER"]')).opacity === "1", null, {timeout:3000});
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
