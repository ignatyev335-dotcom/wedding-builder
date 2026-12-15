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
    const [welcome, gallery, first] = before;
    assert.deepEqual([welcome, gallery], ["WELCOME", "GALLERY"]);
    assert.equal(await list.getAttribute("data-sorting"), "false");
    assert.equal(await grip(welcome).count(), 0, "Invitation is the only fixed section");
    // Make Love Story visible in the actual preview without any external uploads.
    const saveReady = page.locator('[data-save-state="saved"]');
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==";
    await row(gallery).locator("button[aria-expanded]").click();
    await row(gallery).getByRole("button", {name:/Добавить фото в Love Story/}).click();
    await page.locator('input[type="file"][data-testid="gallery-photo-input"]').setInputFiles({
      name:"love-story.png",mimeType:"image/png",buffer:Buffer.from(png.split(",")[1],"base64"),
    });
    await page.getByText("Галерея сохранена.",{exact:true}).waitFor();
    await page.getByRole("button",{name:"К содержанию",exact:true}).click();
    await list.waitFor();
    const saved = () => page.waitForResponse(r => r.url().endsWith("/content") && r.request().method() === "PATCH");
    const drag = async (source, target, edge, cancel = false) => {
      await row(source).evaluate(el => el.scrollIntoView({block:"center"}));
      await row(target).evaluate(el => el.scrollIntoView({block:"nearest"}));
      const start = await grip(source).boundingBox();
      const finish = await row(target).locator("button[aria-expanded]").boundingBox();
      const float = page.locator('[data-section-drag-card="' + source + '"]');
      const x = start.x + start.width / 2;
      const y = start.y + start.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 10, y + 9, {steps: 3});
      await float.waitFor({ timeout: 2500 });
      const firstPosition = await float.boundingBox();
      await page.mouse.move(x + 30, y + 25, {steps: 3});
      const secondPosition = await float.boundingBox();
      assert.ok(Math.abs(secondPosition.x - firstPosition.x - 20) < 3, "the grabbed card follows horizontal motion");
      assert.ok(Math.abs(secondPosition.y - firstPosition.y - 16) < 3, "the grabbed card follows vertical motion");
      await page.mouse.move(finish.x + 30, finish.y + finish.height * (edge === "before" ? .2 : .8), {steps: 12});
      await row(target).locator('xpath=self::*[@data-drop-edge="' + edge + '"]').waitFor({ timeout: 2500 });
      if (shots) await page.screenshot({path:shots + "/live-drag-" + edge + ".png"});
      if (cancel) await page.keyboard.press("Escape");
      const save = cancel ? null : saved();
      await page.mouse.up();
      await float.waitFor({state:"hidden"});
      if (save) assert.ok((await save).ok());
    };
    if (phone) {
      assert.equal(await grip(gallery).isVisible(), false);
      await list.getByRole("button", { name: "Порядок" }).tap();
      const save = saved();
      await row(gallery).locator('[data-block-move="1"]').tap();
      await list.getByRole("button", { name: "Готово" }).tap();
      assert.ok((await save).ok());
    } else {
      assert.ok(await grip(gallery).isVisible(), "Mouse users can drag Love Story before opening «Порядок»");
      assert.equal(await list.locator("[data-block-drag]").count(), before.length - 1);
      const accordion = row(gallery).locator("button[aria-expanded]");
      if (await accordion.getAttribute("aria-expanded") !== "true") await accordion.click();
      await drag(gallery,first,"after",true);
      assert.deepEqual(await order(),before,"Escape cancels without changing section order");
      await drag(gallery,first,"after");
      assert.equal(await row(gallery).getAttribute("data-open"), "true", "Moving an open row keeps it open");
      assert.equal(await list.getAttribute("data-sorting"), "false");
      assert.equal(await list.locator("[data-drop-edge], [data-dragging]").count(), 0);
    }
    const expected = [...before];
    [expected[1], expected[2]] = [first, gallery];
    assert.deepEqual(await order(), expected);
    const previewOrder = () => page.locator("#studio-preview [data-vowly-block]").evaluateAll(rows => rows.map(el => el.dataset.vowlyBlock));
    assert.deepEqual((await previewOrder()).filter(code=>[first,gallery].includes(code)), [first,gallery],
      "Love Story actually moves in the guest renderer already used for previews");
    await saveReady.waitFor();
    assert.ok(await editor.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.reload();
    await list.waitFor();
    assert.deepEqual(await order(), expected, "Order and Love Story position survive saving and reloading");
    if (!phone) {
      await drag(gallery,first,"before");
      assert.deepEqual(await order(), before, "Dragging back up restores the original order");
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log("PASS", width, phone ? "touch arrow fallback" : "direct mouse drag both ways, open state, insertion mark", "and persistence");
  }
} finally { await browser.close(); }
