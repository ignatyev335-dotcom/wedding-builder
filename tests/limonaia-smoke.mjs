import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

// Read-only: pass the URL of a saved LIMONAIA invitation in the local test database.
const url = new URL(process.argv[2]);
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname) && url.pathname !== "/");
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date("2026-01-01T10:00:00Z"));
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    const paper = page.locator("[data-edition=limonaia]");
    await paper.locator("h1").waitFor();
    for (const [width, height] of [[820,1180],[1180,820],[768,1024],[1024,768],[759,900],[760,900],[320,640],[390,844],[419,900],[420,900],[1440,900]]) {
      await page.setViewportSize({ width, height });
      // Simulate content increasing the height of the desktop grid row.
      await paper.locator("[data-vowly-block=HERO]").evaluate((hero, tall) => {
        hero.style.minHeight = tall ? "820px" : "";
      }, width === 768);
      const result = await paper.evaluate(async root => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const edge = [...root.querySelectorAll("[data-lemon-edge]")].find(el => el.offsetWidth);
        const crop = edge.parentElement.querySelector("img").parentElement;
        const style = getComputedStyle(edge, "::after");
        const artHeight = parseFloat(style.width) * 258 / 1150;
        // The stem crosses the artwork about 40% of the way down.
        const stem = crop.getBoundingClientRect().bottom - edge.getBoundingClientRect().bottom
          + .6 * artHeight + parseFloat(style.bottom) - new DOMMatrix(style.transform).m42;
        const stacks = [...root.querySelectorAll("h1, footer p")].map(box => {
          const lines = [...box.querySelectorAll("span")].filter(el => !el.children.length);
          return lines.map(line => {
            const rect = line.getBoundingClientRect();
            return { text: line.textContent, size: getComputedStyle(line).fontSize,
              top: rect.top, bottom: rect.bottom, fits: line.scrollWidth <= box.clientWidth };
          });
        });
        const labels = [...root.querySelectorAll("[role=timer] span")];
        const timerFits = labels.length === 4 && labels.every(label => label.scrollWidth <= label.parentElement.clientWidth);
        const unclipped = [edge.parentElement, edge.closest("section")].every(el => getComputedStyle(el).overflowY === "visible");
        return { stem: stem / artHeight, unclipped, stacks, timerFits, overflow: root.scrollWidth - root.clientWidth };
      });
      const context = engine.name() + " " + width + ": " + JSON.stringify(result);
      assert.ok(Math.abs(result.stem) < .1, context);
      assert.ok(result.unclipped, context);
      assert.ok(result.timerFits, context);
      assert.ok(result.overflow <= 1, context);
      assert.equal(result.stacks.length, 2, context);
      for (const lines of result.stacks) {
        assert.equal(lines.length, 3, context);
        assert.equal(lines[1].text, "и", context);
        assert.equal(lines[0].size, lines[2].size, context);
        assert.ok(parseFloat(lines[1].size) < parseFloat(lines[0].size), context);
        assert.ok(lines.every((l,i) => l.fits && (!i || l.top >= lines[i-1].bottom - 1)), context);
      }
    }
    assert.equal(await paper.locator("[aria-current=date]").count(), 1);
    assert.equal(await paper.locator("[data-vowly-block=HERO] time").count(), 0);
    assert.equal(await paper.locator("[data-vowly-block=COORDINATOR] a").count(), 0);
    const gallery = paper.locator("[data-vowly-block=GALLERY]");
    await gallery.getByRole("button", { name: "Увеличить фотографию" }).click();
    await page.keyboard.press("ArrowRight");
    await gallery.locator("dialog[open]").getByText("2 / 3").waitFor();
    await page.keyboard.press("Escape");
    await gallery.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(await gallery.locator("button[aria-pressed=true] img").getAttribute("alt"), "Кадр 2");
    console.log("PASS", engine.name(), "limonaia");
  } finally {
    await browser.close();
  }
}
