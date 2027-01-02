import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.equal(process.env.VOWLY_DISPOSABLE_DB,"1","Requires a disposable local studio");
assert.ok(["http:","https:"].includes(origin.protocol) && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/");
const safari = process.argv.includes("--webkit");
const browser = safari ? await webkit.launch() : await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH});
const errors = [];
const phone = { width:320, height:640 };
const pc = { width:1440, height:900 };

async function client(owner) {
  const page = await browser.newPage({baseURL:origin.origin, ignoreHTTPSErrors:true, locale:"ru-RU",
    viewport:phone, isMobile:true, hasTouch:true, reducedMotion:"reduce", serviceWorkers:"block"});
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("**/*",route=>{
    const req = route.request();
    if (new URL(req.url()).origin !== origin.origin || (!owner && !["GET","HEAD"].includes(req.method()))) return route.abort();
    return route.continue();
  });
  await page.addInitScript(()=>localStorage.setItem("parazovet-analytics-v2","no"));
  return page;
}

async function start(page,slug) {
  await page.goto("/create?theme="+slug);
  await page.locator("[data-create-ready=true]").waitFor();
  await page.locator("[name=partnerOneName]").fill("Александр");
  await page.locator("[name=partnerTwoName]").fill("Валентина");
  await page.locator("[name=weddingDate]").fill((new Date().getFullYear()+2)+"-07-14");
  await page.locator("[name=acceptedTerms]").check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await page.locator("[data-vowly-studio=ready]").waitFor();
  await page.locator('[data-editor-theme="'+slug+'"][aria-pressed=true]').first().waitFor();
}

async function rotateCollection(page) {
  const slug="do-luny-i-obratno";
  await start(page,slug);
  const selected = page.locator('[data-editor-theme="'+slug+'"][aria-pressed=true]');
  await selected.press("ArrowLeft");
  await page.locator('[data-editor-theme]:not([data-editor-theme="'+slug+'"])[aria-pressed=true]').waitFor();
  await page.keyboard.press("ArrowRight");
  await selected.waitFor();
  await page.evaluate(()=>document.fonts.ready);

  for (const [width,height] of [[568,320],[540,276],[812,375],[915,412],[1136,640],[1440,900],[320,568]]) {
    await page.setViewportSize({width,height});
    await page.locator(width<880 ? '[data-offset="0"][aria-pressed=true]' : '[role=group] [data-editor-theme][aria-pressed=true]').first().waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await selected.waitFor();
    const compare=page.getByRole("button",{name:"Сравнить",exact:true});
    const undo=page.getByRole("button",{name:/^Вернуть шаблон/});
    for (const button of [selected,compare,undo,page.locator("[data-studio-next]")]) {
      // A click would scroll a clipped control into view, hiding a broken layout.
      const clear=await button.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return [0.08,0.5,0.92].every(y=>el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height*y)));
      });
      assert.ok(clear,`${width}×${height} clipped: ${button}`);
    }
    if (width>=880) {
      const print = page.locator("#studio-preview button:has(> [data-print])");
      const gap=await print.evaluate(el=>el.nextElementSibling.getBoundingClientRect().top-el.getBoundingClientRect().bottom);
      assert.ok(gap>=4,`No room for the cover caption at ${height}px`);
    }
    if (width===568 || width===915) {
      await compare.click();
      await page.locator("dialog[open] article[data-edition]").waitFor();
      await page.keyboard.press("Escape");
      await page.locator("dialog[open]").waitFor({state:"detached"});
    }
  }
  await page.getByRole("button",{name:"Сравнить",exact:true}).click();
  const order=await page.locator("[data-editor-theme]").evaluateAll(cards=>cards.map(c=>c.dataset.editorTheme));
  assert.ok(order.includes("svet") && order.includes(slug));
  const hops=(order.indexOf("svet") - order.indexOf(slug) + order.length) % order.length;
  const next=page.getByRole("button",{name:"Следующий шаблон"});
  for (let i=0; i<hops; i++) await next.click();
  const light=page.locator('dialog[open] article[data-edition="svet"]');
  await light.waitFor();
  const invitation=page.getByRole("region",{name:"Ваше приглашение"});
  assert.ok(await invitation.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"Dress shadows must not widen the comparison");
  await page.keyboard.press("Escape");

  const route="**/demo/*/preview";
  let attempts=0;
  const failFirst = request => ++attempts===1 ?
    request.fulfill({status:503,contentType:"text/html",body:"Unavailable"}) : request.continue();
  await page.route(route,failFirst);
  await selected.click();
  const dialog=page.locator("dialog[open]");
  const retry=dialog.getByRole("button",{name:"Попробовать ещё раз"});
  await retry.click({timeout:5000});
  await dialog.locator("iframe:not([data-loading])").contentFrame().locator("article[data-edition]").waitFor();
  assert.equal(await dialog.locator("iframe").getAttribute("src"),"/demo/"+slug+"/preview");
  await page.unroute(route,failFirst);
  await dialog.getByRole("button",{name:"Закрыть пример"}).click();
  assert.equal(attempts,2);
  assert.ok(await selected.isVisible());

  await page.getByRole("button",{name:/^Вернуть шаблон/}).click();
  await selected.waitFor({state:"hidden"});
  await page.locator("[data-studio-next]").click();
  await page.getByTestId("cover-photo-input").waitFor({state:"attached"});
  await page.locator("[data-save-state=saved]").waitFor();
  await page.setViewportSize(phone);
  console.log("PASS collection: rotation, visible actions, comparison retry and undo");
}

async function testChapter(page) {
  await page.locator("[data-studio-tab=details]").click();
  const map = page.locator("[data-studio-block=MAP]");
  const chapter = page.locator("#studio-preview [data-vowly-block=MAP]");
  const toggle = map.locator("[data-block-switch]");
  const open = map.locator("button[aria-expanded]").first();
  const shown = page.locator("[data-studio-block=MAP][data-visibility=shown]");
  await open.click();
  await map.locator("[name=venueName]").fill("Большой зал");
  await chapter.waitFor({state:"attached"});
  await shown.waitFor({timeout:3000});
  await map.locator("[data-block-preview]").waitFor();
  await open.click();
  await toggle.click();
  await chapter.waitFor({state:"detached"});
  await toggle.click();
  await shown.waitFor({timeout:3000});
  await chapter.waitFor({state:"attached"});
  await page.locator("[data-studio-tab=design]").click();
}

async function picture(page) {
  const data = await page.evaluate(()=>{
    const canvas=Object.assign(document.createElement("canvas"),{width:887,height:1169});
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#557477";ctx.fillRect(0,0,887,1169);
    ctx.fillStyle="white";ctx.fillRect(177,154,398,576);
    return canvas.toDataURL().split(",")[1];
  });
  return {name:"sample.png",mimeType:"image/png",buffer:Buffer.from(data,"base64")};
}

async function crop(surface) {
  await surface.waitFor();
  return surface.evaluate(async element=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const images = [...element.querySelectorAll("img")].filter(img=>img.offsetWidth && img.offsetHeight);
    await Promise.all(images.map(img=>img.decode()));
    const image = images.find(img=>img.naturalWidth===887 && img.naturalHeight===1169);
    if (!image) throw Error("Uploaded photo missing from the visible frame");
    const style=getComputedStyle(image);
    return {ratio:parseFloat(style.width)/parseFloat(style.height),fit:style.objectFit,
      position:style.objectPosition,scale:style.transform==="none"?1:new DOMMatrix(style.transform).a,filter:style.filter};
  });
}

function compare(expected,actual,context) {
  assert.ok(Math.abs(expected.ratio-actual.ratio)<.009,context+" aspect: "+actual.ratio+" vs. "+expected.ratio);
  for (const key of ["fit","position","filter"]) assert.equal(actual[key],expected[key],context+" "+key);
  assert.ok(Math.abs(expected.scale-actual.scale)<.001,context+" zoom");
}

async function inspect(owner,guest) {
  await owner.locator("[data-design-tab=cover]").click();
  await owner.getByTestId("cover-photo-input").setInputFiles(await picture(owner));
  const frame = owner.locator("[data-cover-crop-frame]");
  await frame.waitFor();
  await owner.locator("[data-media-scope=cover][aria-busy=false]").waitFor();
  const shared = await frame.getAttribute("data-cover-crop-frame")==="strip";
  const switches = owner.getByRole("group",{name:/^(Предпросмотр кадра|Размер кадра)$/});
  const scenes = [["Телефон",phone],["Компьютер",pc]];
  const saved = new Map();
  for (const [label,viewport] of scenes) {
    if (await switches.isVisible()) await switches.getByText(label,{exact:true}).click();
    if (!shared || viewport===phone) {
      const plus = owner.locator('[data-crop-zoom-step="1"]');
      await plus.click();
      if (viewport===pc) await plus.click();
      await frame.press(viewport===pc?"ArrowRight":"ArrowLeft");
      await owner.locator("[data-save-state=saved]").waitFor();
    }
    const result = await crop(frame);
    assert.ok(result.scale>1);
    saved.set(label,result);
  }
  await owner.locator('[data-preview-toggle][aria-expanded=false]').first().click();
  const stage = owner.locator("#studio-preview");
  const art = stage.locator("article[data-edition]");
  const hero = art.locator("[data-vowly-block=HERO]");
  for (const [label,viewport] of scenes) {
    await stage.locator("[data-preview-toolbar]").getByText(label,{exact:true}).click();
    compare(saved.get(label),await crop(hero),"Preview "+label);
    if (viewport!==pc) continue;
    const enlarge = stage.locator("[data-proof-fit]");
    await enlarge.click();
    assert.ok(await art.evaluate(el=>el.clientWidth>=768 && Math.abs(el.clientWidth-el.getBoundingClientRect().width)<1));
    compare(saved.get(label),await crop(hero),"Actual size");
    await enlarge.click();
    compare(saved.get(label),await crop(hero),"Return to fit");
    assert.ok(await art.evaluate(el=>{
      const port=el.closest('[role="region"]');
      const box=el.getBoundingClientRect();
      return Math.abs(box.width-port.clientWidth)<2 && Math.abs(box.bottom-port.getBoundingClientRect().bottom)<2 &&
        document.documentElement.scrollWidth<=innerWidth+1;
    }),"The scaled page must fill the preview without a second scroll or a blank tail");
  }
  await stage.locator("[data-preview-toggle]").click();
  await owner.locator("[data-studio-tab=publish]").click();
  await owner.getByTestId("publication-submit").click();
  const url = new URL(await owner.locator(".publish-result > a").getAttribute("href"),origin);
  assert.equal(url.origin,origin.origin);
  await guest.goto(url.href);
  await guest.locator("[data-invitation-ready=true]").first().waitFor({state:"attached"});
  for (const [label,viewport] of scenes) {
    await guest.setViewportSize(viewport);
    compare(saved.get(label),await crop(guest.locator("[data-vowly-block=HERO]")),"Guest "+label);
  }
}

async function swapDesigns(page) {
  await page.setViewportSize(pc);
  await start(page,"in-frame");
  const stage = page.locator("#studio-preview");
  await stage.locator("[data-preview-toolbar]").getByText("Компьютер",{exact:true}).click();
  for (const slug of ["do-luny-i-obratno","do-vstrechi","in-frame"]) {
    const card = page.locator('[data-editor-theme="'+slug+'"]');
    await card.click();
    assert.equal(await card.getAttribute("aria-pressed"),"true");
    const art = stage.locator("article[data-edition]");
    await art.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForFunction(()=>{
      const view=document.querySelector('#studio-preview [role="region"]');
      const box=view?.querySelector("article[data-edition]")?.getBoundingClientRect();
      return box && Math.abs(box.width-view.clientWidth)<2 && Math.abs(box.height-view.scrollHeight)<2;
    },undefined,{timeout:3500});
  }
  await page.locator("[data-save-state=saved]").waitFor();
  console.log("PASS desktop: switch designs while fitted");
}

try {
  const owner=await client(true), guest=await client(false);
  await rotateCollection(owner);
  const slugs=["more-na-dvoih","siniy-chas","v-tsvetu","do-vstrechi"];
  for (const slug of slugs) {
    await start(owner,slug);
    if (process.argv.includes("--all") && slug===slugs[0]) {
      const entries=await owner.locator("[data-editor-theme]").evaluateAll(cards=>cards.map(c=>c.dataset.editorTheme));
      assert.ok(entries.length>slugs.length);
      slugs.push(...new Set(entries.filter(s=>!slugs.includes(s))));
    }
    await testChapter(owner);
    await inspect(owner,guest);
    assert.deepEqual(errors,[]);
    console.log("PASS",slug,"chapters, crop, fit, actual size and publication");
  }
  await swapDesigns(owner);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
