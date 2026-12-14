import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname) && process.env.VOWLY_DISPOSABLE_DB === "1");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});
const {chromium} = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH || undefined,
  args:["--no-sandbox","--disable-gpu","--renderer-process-limit=3"]});
const demo = (slug) => new URL("/demo/" + slug, origin).href;
try {
  for (const width of [320,390,768,1024,1440]) {
    const page = await browser.newPage({viewport:{width,height:844},reducedMotion:width === 320 ? "reduce" : "no-preference"});
    const errors = [];
    page.on("pageerror",(e)=>errors.push(e.message));
    await page.goto(demo("red-window"));
    await page.locator('[data-invitation-ready="true"]').waitFor();
    const cover = page.locator('[data-invitation-cover="red-window"]');
    const door = cover.locator('[data-folk-leaf="left"]');
    assert.equal(await door.count(),1,"the physical left leaf must exist");
    const hingeHit = cover.locator('[data-folk-window-hit]');
    assert.equal(await cover.getAttribute("data-folk-shutters"), "closed");
    if (shots) await page.screenshot({path:shots + "/" + width + "-closed.jpg"});
    await hingeHit.click();
    assert.equal(await cover.getAttribute("data-folk-shutters"), "open");
    await page.waitForFunction(() => {
      const door = document.querySelector('[data-folk-leaf="left"]');
      const matrix = new DOMMatrixReadOnly(getComputedStyle(door).transform);
      return matrix.m11 < -.77 && matrix.m13 > 0;
    });
    const geometry = await cover.evaluate(node=>{
      const pane = node.querySelector("[data-folk-pane]").getBoundingClientRect();
      const left = node.querySelector('[data-folk-leaf="left"]');
      const right = node.querySelector('[data-folk-leaf="right"]');
      const matrix = new DOMMatrixReadOnly(getComputedStyle(right).transform);
      return {
        outside:left.getBoundingClientRect().right <= pane.left+1 && right.getBoundingClientRect().left >= pane.right-1,
        visible:[left,right].every(el=>getComputedStyle(el).opacity === "1" && el.getBoundingClientRect().width > 20),
        noOverflow:document.documentElement.scrollWidth <= innerWidth,
        opposite:matrix.m11 < -.77 && matrix.m13 < 0,
        duration:getComputedStyle(left).transitionDuration,
      };
    });
    assert.ok(geometry.outside && geometry.visible && geometry.opposite && geometry.noOverflow,JSON.stringify(geometry));
    assert.equal(geometry.duration==="0s",width===320);
    if (shots) await page.screenshot({path:shots + "/" + width + "-open.jpg"});
    await cover.getByRole("button",{name:"Прикрыть ставни",exact:true}).focus();
    await page.keyboard.press("Space");
    assert.equal(await cover.getAttribute("data-folk-shutters"), "closed");
    assert.equal(await page.locator("[data-invitation-links]").count(),0);
    assert.ok(await page.locator('[data-vowly-block="MAP"]').isVisible());
    const promo = page.locator("[data-folk-customize]");
    assert.ok(await promo.getByRole("heading",{name:"Настройте под себя"}).isVisible());
    assert.match(await promo.getByRole("link",{name:"Создать своё приглашение"}).getAttribute("href"),/\/create\?theme=red-window$/);
    if (shots && [390,1440].includes(width)) await promo.screenshot({path:shots + "/" + width + "-flex.jpg"});
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const ordinary = await browser.newPage();
  await ordinary.goto(demo("midnight"));
  await ordinary.locator("[data-invitation-links]").waitFor();
  assert.equal(await ordinary.locator("[data-folk-customize]").count(),0);
  await ordinary.close();
  const nojs = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await nojs.goto(demo("red-window"));
  assert.ok(await nojs.locator("[data-folk-pane] img").isVisible());
  assert.equal(await nojs.locator("[data-folk-hinges]").isVisible(),false);
  assert.equal(await nojs.locator("[data-folk-toggle]").isVisible(),false);
  console.log("PASS folk depth: 5 widths, tangible outward leaves, keyboard/reduced motion/no JS, clean intro, intact map and other themes");
} finally { await browser.close(); }
