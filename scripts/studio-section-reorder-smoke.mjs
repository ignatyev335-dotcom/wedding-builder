import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args: ["--no-sandbox"] });
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });

try {
  for (const width of [1440, 320]) {
    const phone = width === 320;
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: phone, reducedMotion: "reduce" });
    await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
    await page.goto(new URL("/create?theme=in-frame", origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    await page.locator('[name="partnerOneName"]').fill("Глеб");
    await page.locator('[name="partnerTwoName"]').fill("Лада");
    await page.locator('input[name="weddingDate"]').fill("2031-07-14");
    await page.locator('input[name="acceptedTerms"]').check();
    await page.getByTestId("create-invitation").click();
    await page.waitForURL(/\/builder\//);
    const editor = page.locator('[data-studio-page="content"]');
    const list = editor.locator("[data-section-list]");
    const row = code => list.locator('[data-studio-block="' + code + '"]');
    const order = () => list.locator("[data-studio-block]").evaluateAll(nodes => nodes.map(n => n.dataset.studioBlock));
    const grip = code => row(code).locator("[data-block-drag]");
    await list.waitFor();
    const before = await order();
    const [welcome, gallery, first, second] = before;
    assert.deepEqual([welcome, gallery], ["WELCOME", "GALLERY"]);
    assert.equal(await list.getAttribute("data-sorting"), "false");
    assert.equal(await grip(welcome).count() + await grip(gallery).count(), 0);
    const saved = () => page.waitForResponse(r => r.url().endsWith("/content") && r.request().method() === "PATCH");
    let save;
    if (phone) {
      assert.equal(await grip(first).isVisible(), false);
      await list.getByRole("button", { name: "Порядок" }).tap();
      save = saved();
      await row(first).locator('[data-block-move="1"]').tap();
      await list.getByRole("button", { name: "Готово" }).tap();
    } else {
      assert.ok(await grip(first).isVisible(), "Mouse users can drag before opening «Порядок»");
      assert.equal(await list.locator("[data-block-drag]").count(), before.length - 2);
      await row(first).locator("button[aria-expanded]").click();
      await row(first).evaluate(el => el.scrollIntoView({ block: "center" }));
      const start = await grip(first).boundingBox();
      const finish = await row(second).locator("button[aria-expanded]").boundingBox();
      const y = start.y + start.height / 2;
      await page.mouse.move(start.x + start.width / 2, y);
      await page.mouse.down();
      await page.mouse.move(start.x + start.width / 2, y + 12, { steps: 4 });
      await page.mouse.move(finish.x + 30, finish.y + finish.height * .8, { steps: 12 });
      await list.locator('[data-studio-block="' + second + '"][data-drop-edge="after"]').waitFor({ timeout: 2500 });
      if (shots) await page.screenshot({ path: shots + "/reorder-drag.png" });
      save = saved();
      await page.mouse.up();
      assert.equal(await row(first).getAttribute("data-open"), "true", "Moving an open row keeps it open");
      assert.equal(await list.getAttribute("data-sorting"), "false");
      assert.equal(await list.locator("[data-drop-edge], [data-dragging]").count(), 0);
      if (shots) await page.screenshot({ path: shots + "/reorder-drop.png" });
    }
    const expected = [...before];
    [expected[2], expected[3]] = [second, first];
    assert.ok((await save).ok());
    assert.deepEqual(await order(), expected);
    const preview = await page.locator("#studio-preview .wedding-sortable-blocks [data-vowly-block]")
      .evaluateAll(rows => rows.map(el => el.dataset.vowlyBlock));
    assert.deepEqual(preview.slice(0, 2), [second, first], "The invitation reflects the edit");
    assert.ok(await editor.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.reload();
    await list.waitFor();
    assert.deepEqual(await order(), expected, "Order persists through the real save and reload");
    if (!phone) {
      await row(second).evaluate(el => el.scrollIntoView({ block: "center" }));
      await grip(first).dragTo(row(second), { targetPosition: { x: 45, y: 8 } });
      assert.deepEqual(await order(), before, "Dragging back up restores the original order");
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log("PASS", width, phone ? "touch arrow fallback" : "direct mouse drag both ways, open state, insertion mark", "and persistence");
  }
} finally { await browser.close(); }
