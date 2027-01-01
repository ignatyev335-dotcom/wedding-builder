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
  for (const width of [320, 390, 1440]) {
    const phone = width < 880;
    const page = await browser.newPage({ viewport: { width, height: phone ? 720 : 900 }, hasTouch: phone, isMobile: phone, reducedMotion: "reduce" });
    await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2", "no"));
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
    await page.goto(new URL("/create?theme=in-frame", origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    await page.locator('[name="partnerOneName"]').fill("Александр-Михаил");
    await page.locator('[name="partnerTwoName"]').fill("Валентина-Кристина");
    await page.locator('input[name="weddingDate"]').fill("2031-07-14");
    await page.locator('input[name="acceptedTerms"]').check();
    const dateAligned = async (container) => {
      const stats = await container.evaluate(root => {
        const node = selector => root.querySelector(selector);
        const first = node("[name=partnerOneName]");
        const last = node("[name=partnerTwoName]");
        const date = node("[data-wedding-date-value]");
        const field = node("[name=weddingDate]");
        const time = node("[data-wedding-time-value]");
        const end = time.getBoundingClientRect();
        const bounds = date.getBoundingClientRect();
        const matches = el => Math.abs(el.getBoundingClientRect().height - bounds.height) < 1;
        const aligned = end.top === bounds.top
          ? end.left > bounds.right
          : end.top > bounds.bottom && end.left === bounds.left && end.right === bounds.right;
        return [bounds.left === first.getBoundingClientRect().left, end.right === last.getBoundingClientRect().right,
          aligned && matches(time), time.scrollWidth <= time.clientWidth,
          getComputedStyle(time).paddingLeft === getComputedStyle(date).paddingLeft,
          matches(first), matches(last), matches(field), date.scrollWidth <= date.clientWidth,
          getComputedStyle(first).paddingLeft === getComputedStyle(date).paddingLeft, date.textContent];
      });
      assert.deepEqual(stats, [true, true, true, true, true, true, true, true, true, true, "14 июля 2031"]);
    };
    if (phone) await dateAligned(page.locator("form").filter({has:page.locator("[name=weddingDate]")}));
    await page.getByTestId("create-invitation").click();
    await page.waitForURL(/\/builder\//);
    await page.locator("[data-studio-tab=details]").click();
    await page.locator('[data-vowly-studio=ready]').waitFor();
    const editor = page.locator('[data-studio-page="content"]');
    const list = editor.locator("[data-section-list]");
    const row = code => list.locator('[data-studio-block="' + code + '"]');
    const order = () => list.locator('[data-studio-block]:not([data-studio-block="FOOTER"])').evaluateAll(nodes => nodes.map(n => n.dataset.studioBlock));
    const grip = code => row(code).locator("[data-block-drag]");
    await list.waitFor();
    assert.equal(await grip("FOOTER").count(), 0);
    const before = await order();
    const [welcome, calendar, gallery, first] = before;
    assert.deepEqual([welcome, calendar, gallery, first], ["WELCOME", "CALENDAR", "GALLERY", "MAP"]);
    assert.equal(await list.getByRole("button", { name: "Порядок" }).count(), 0);
    assert.equal(await list.locator("[data-block-drag]").count(), before.length - 1);
    assert.equal(await grip(welcome).count(), 0);
    await page.evaluate(() => document.fonts.ready);
    for (const input of await editor.locator('input[name^=partner]').all()) {
      assert.ok(await input.evaluate(field => field.clientWidth >= field.scrollWidth - 1), "Double names fit without horizontal scrolling");
    }
    if (phone) await dateAligned(editor);
    else {
      assert.equal(await editor.locator("[data-wedding-date-value]").isVisible(), false);
      const date = editor.locator("[name=weddingDate]");
      assert.ok(await date.isVisible());
      assert.equal((await date.boundingBox()).height, (await date.locator("..").boundingBox()).height);
    }
    // Empty venues don't appear in the guest preview. Fill in the next chapter before dragging.
    const place = row(first);
    const togglePlace = place.locator("button[aria-expanded]").first();
    await togglePlace.click();
    await place.locator('[name=venueName]').fill("Большой зал");
    await togglePlace.click();
    // Make Love Story visible in the actual preview without any external uploads.
    const saveReady = page.locator('[data-save-state="saved"]');
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==";
    await row(gallery).locator("button[aria-expanded]").click();
    await row(gallery).getByRole("button", {name:/Добавить фото в Love Story/}).click();
    await page.locator('input[type="file"][data-testid="gallery-photo-input"]').setInputFiles({
      name:"love-story.png",mimeType:"image/png",buffer:Buffer.from(png.split(",")[1],"base64"),
    });
    await page.getByText("Галерея сохранена.",{exact:true}).waitFor();
    await page.getByRole("button",{name:"К деталям",exact:true}).click();
    await list.waitFor();
    const advance = page.locator("[data-studio-next]");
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
    const touch = phone ? await page.context().newCDPSession(page) : null;
    const finger = (type, x, y) => touch.send("Input.dispatchTouchEvent", {
      type, touchPoints: x == null ? [] : [{ x, y, id: 1 }],
    });
    const swipe = async (source, target, cancel = false) => {
      // Keep both handles in view, even when moving an expanded card.
      await list.evaluate((el,[source,target]) => {
        const y = code => el.querySelector("[data-block-drag=" + code + "]").getBoundingClientRect().top + 24;
        window.scrollBy(0, (y(source) + y(target) - innerHeight) / 2);
      }, [source,target]);
      const start = await grip(source).boundingBox();
      const finish = await grip(target).boundingBox();
      const x = start.x + start.width / 2;
      const y = start.y + start.height / 2;
      await finger("touchStart", x, y);
      await finger("touchMove", x + 5, y + 15);
      const floating = page.locator("[data-section-drag-card]");
      await floating.waitFor({timeout:3000});
      await advance.waitFor({state:"hidden", timeout:1500});
      await finger("touchMove", x + 12, finish.y + finish.height / 2);
      await row(target).locator("xpath=self::*[@data-drop-edge]").waitFor({timeout:3000});
      if (shots) await page.screenshot({path:shots+"/touch-drag-"+source+"-"+width+".png"});
      const save = cancel ? null : saved();
      await finger(cancel ? "touchCancel" : "touchEnd");
      await floating.waitFor({state:"hidden"});
      await advance.waitFor();
      if (save) assert.ok((await save).ok());
      assert.equal(await list.locator("[data-block-drag][aria-pressed=true]").count(), 0);
    };
    if (phone) {
      const box = await grip(gallery).boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44);
      // A gesture on text scrolls the page without picking up a chapter.
      await grip(gallery).evaluate(el => el.scrollIntoView({block:"center"}));
      const initialY = await page.evaluate(() => scrollY);
      const title = await row(gallery).locator("button[aria-expanded]").boundingBox();
      const cx = title.x + title.width / 2;
      await finger("touchStart", cx, title.y + 32);
      for (let i=1;i<=5;i++) await finger("touchMove",cx,title.y + 32 - i*14);
      await finger("touchEnd");
      await page.waitForFunction(y => scrollY > y + 8, initialY);
      assert.equal(await page.locator("[data-section-drag-card]").count(), 0);
      assert.deepEqual(await order(),before);
      await swipe(gallery,first,true);
      assert.deepEqual(await order(),before);
      await swipe(gallery,first);
    } else {
      const accordion = row(gallery).locator("button[aria-expanded]");
      if (await accordion.getAttribute("aria-expanded") !== "true") await accordion.click();
      await drag(gallery,first,"after",true);
      assert.deepEqual(await order(),before,"Escape cancels without changing section order");
      await drag(gallery,first,"after");
      assert.equal(await row(gallery).getAttribute("data-open"), "true", "Moving an open row keeps it open");
      assert.equal(await list.locator("[data-drop-edge], [data-dragging]").count(), 0);
    }
    const expected = [...before];
    [expected[2], expected[3]] = [first, gallery];
    assert.deepEqual(await order(), expected);
    const previewOrder = () => page.locator("#studio-preview [data-vowly-block]").evaluateAll(rows => rows.map(el => el.dataset.vowlyBlock));
    assert.deepEqual((await previewOrder()).filter(code=>[first,gallery].includes(code)), [first,gallery],
      "Love Story actually moves in the guest renderer already used for previews");
    await saveReady.waitFor();
    assert.ok(await editor.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.reload();
    await list.waitFor();
    assert.deepEqual(await order(), expected, "Order and Love Story position survive saving and reloading");
    if (phone) {
      await swipe(gallery,first);
      assert.deepEqual(await order(), before);
      await grip(gallery).tap();
      const next = saved();
      await row(gallery).getByRole("button",{name:"Ниже"}).tap();
      assert.ok((await next).ok());
      assert.deepEqual((await order()).slice(0,4),[welcome,calendar,first,gallery]);
      const dragToEnd = await grip(gallery).boundingBox();
      const nav = await page.locator("nav[aria-label*=Редактор]").boundingBox();
      const x = dragToEnd.x + dragToEnd.width / 2;
      await finger("touchStart", x, dragToEnd.y + dragToEnd.height / 2);
      await finger("touchMove", x, nav.y - 12);
      await row(before.at(-1)).locator('xpath=self::*[@data-drop-edge="after"]').waitFor({timeout:6000});
      const saveLast = saved();
      await finger("touchEnd");
      assert.ok((await saveLast).ok());
      assert.equal((await order()).at(-1),gallery);
      await advance.waitFor();
      await page.waitForFunction(() => document.querySelector("[data-block-drag=GALLERY]").getBoundingClientRect().bottom
        < document.querySelector("[data-studio-next]").getBoundingClientRect().top, null, {timeout: 2000});
      assert.equal((await previewOrder()).filter(code=>code!=="FOOTER").at(-1),gallery);
    } else {
      await drag(gallery,first,"before");
      assert.deepEqual(await order(), before, "Dragging back up restores the original order");
      await grip(gallery).press("ArrowDown");
      assert.deepEqual((await order()).slice(0,4),[welcome,calendar,first,gallery]);
      await grip(gallery).press("ArrowUp");
      assert.deepEqual(await order(), before);
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log("PASS", width, phone ? "touch drag, cancellation, greeting, tap fallback, date geometry" : "direct mouse drag both ways, open state, insertion mark", "and persistence");
  }
} finally { await browser.close(); }
