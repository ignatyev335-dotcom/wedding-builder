import assert from "node:assert/strict";
import { chromium } from "playwright";
import sharp from "sharp";

const origin = new URL(process.argv[2] || "http://127.0.0.1:3196");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH});
try {
  for (const width of [390,1440]) {
    const context = await browser.newContext({viewport:{width,height:844},hasTouch:width<880,reducedMotion:"reduce",locale:"ru-RU"});
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    await context.route("**/*",route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
    await context.addInitScript(()=>localStorage.setItem("vowly-cookie-consent","accepted"));
    const find = selector=>page.locator(selector);
    const button = name=>page.getByRole("button",{name,exact:true});
    await page.goto(origin.origin+"/create?theme=firebird");
    await find('[data-create-ready="true"]').waitFor();
    await page.getByLabel("Имя жениха",{exact:true}).fill("Илья");
    await page.getByLabel("Имя невесты",{exact:true}).fill("Мила");
    await find('[name=weddingDate]').fill("2031-07-14");
    await find('[name=acceptedTerms]').check();
    await page.getByTestId("create-invitation").click();
    await find('[data-book-page=HERO]').waitFor();
    const example = await context.newPage();
    await example.goto(origin.origin+"/demo/firebird");
    await example.locator("[data-invitation-ready=true]").waitFor();
    await example.getByRole("button",{name:"Открыть приглашение"}).click();
    await example.getByRole("button",{name:"Закрыть книгу"}).click();
    await example.waitForFunction(()=> {
      const box = document.querySelector("[data-open=false] [data-invitation-cover=book]")?.getBoundingClientRect();
      return box && box.top>=0 && box.bottom<=innerHeight;
    });
    await example.close();
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"),button("Добавить портрет").click()]);
    await chooser.setFiles({name:"portrait.jpg",mimeType:"image/jpeg",
      buffer:await sharp("public/vowly/firebird/laugh.webp").jpeg().toBuffer()});
    await find('[data-crop-zoom-step="1"]').click();
    if (width<880) await find('[data-studio-next=letter]').click();
    else {
      await find('[data-studio-tab=content]').click();
      await button("Письмо и дата").click();
    }
    const message = "Приходите петь песни до самого утра!";
    await find("[data-book-page=WELCOME] textarea").fill(message);
    const book = find("[data-invitation-theme=RUSSIAN_BOOK]");
    assert.equal(await book.locator("[data-letter] p").textContent(),message);
    await button("Программа дня").click();
    await button("Место встречи").click();
    await find("[name=venueName]").fill("Новый сад");
    await button("Семейный альбом").click();
    await button("Все главы").click();
    await find("[data-block-switch=DRESS_CODE]").click();
    await find("[data-block-drag=MAP]").press("ArrowUp");
    const order = () => find("[data-movable]").evaluateAll(rows=>rows.map(row=>row.dataset.studioBlock));
    const savedOrder = await order();
    assert.ok(savedOrder.indexOf("MAP") < savedOrder.indexOf("DRESS_CODE"));
    await find("[data-save-state=saved]").waitFor({state:"attached"});
    await page.reload();
    await find("[data-book-page=HERO]").waitFor();
    assert.equal(await book.locator("[data-letter] p").textContent(),message);
    assert.match(await book.locator("[data-vowly-block=MAP]").textContent(),/Новый сад/);
    assert.equal(await book.locator("[data-vowly-block=DRESS_CODE]").count(),0);
    assert.equal(await book.locator("[data-cover-portrait]").evaluate(el=>el.style.getPropertyValue("--zoom").trim()),"1.1");
    assert.doesNotMatch(await book.innerHTML(),/firebird\/(walk|portrait|host|estate)\.webp/);
    await page.getByText("Все главы",{exact:true}).click();
    assert.deepEqual(await order(),savedOrder);
    await button("Имена, дата и портрет").click();
    await find("[data-pick-section]").click();
    await book.locator("[data-letter]").click();
    if (width<880) {
      const sheet = find("[data-quick-edit=WELCOME]");
      await sheet.waitFor();
      const bounds = await book.locator("[data-letter] p").boundingBox();
      assert.ok(bounds.y>0 && bounds.y+bounds.height <= (await sheet.boundingBox()).y);
    } else await find("[data-book-page=WELCOME]").waitFor();
    assert.deepEqual(errors,[]);
    await context.close();
    console.log("PASS",width,"book, crop, instant preview, order, persistence, quick editing");
  }
} finally { await browser.close(); }
