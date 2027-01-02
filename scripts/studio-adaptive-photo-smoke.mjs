import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH,args:["--no-sandbox"]});
const shots=process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});

async function client(width,height,touch=false) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:"reduce",locale:"ru-RU"});
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
  await page.addInitScript(()=>localStorage.setItem("parazovet-analytics-v2","no"));
  return page;
}

async function photo(page,width,height) {
  const encoded = await page.evaluate(([w,h])=>{
    const canvas=Object.assign(document.createElement("canvas"),{width:w,height:h});
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#ddad8b"; ctx.fillRect(0,0,w,h);
    ["#80465d","#405c52","#b06c3d","#39436b"].forEach((color,i)=>{
      ctx.fillStyle=color;
      ctx.fillRect(i%2 ? w*.8 : 0,i>1 ? h*.8 : 0,w*.2,h*.2);
    });
    ctx.fillStyle="#6a3952"; ctx.fillRect(w*.35,h*.25,w*.3,h*.45);
    return canvas.toDataURL("image/png");
  },[width,height]);
  return {name:"synthetic-"+width+"-"+height+".png",mimeType:"image/png",buffer:Buffer.from(encoded.split(",")[1],"base64")};
}

async function touchCrop(page, crop, from, to, { focus = .5, pan = 0, cancel = false } = {}) {
  await crop.getByAltText("Ваше фото внутри рамки первого экрана").evaluate(img=>img.decode());
  await crop.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  const box=await crop.boundingBox();
  const x=Math.round(box.x + box.width*focus), y=Math.round(box.y + box.height/2);
  const cdp=await page.context().newCDPSession(page);
  const points=(d,dx=0)=>d ? [{id:1,x:x-d,y},{id:2,x:x+d,y}] : [{id:1,x:x+dx,y}];
  const send=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
  try {
    await send("touchStart",points(from));
    await send("touchMove",points(to,pan));
    await send(cancel ? "touchCancel" : "touchEnd",[]);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  } finally { await cdp.detach(); }
}

const draftPayload=page=>page.evaluate(async()=>{
  const id=location.pathname.split("/").at(-1);
  const r=await fetch("/api/wedding-sites/"+id,{cache:"no-store"});
  if(!r.ok) throw new Error("Cannot read synthetic draft");
  return r.json();
});

try {
  for (const [width,height,photoW,photoH] of [[320,720,750,1280],[1440,900,1600,800]]) {
    const owner=await client(width,height,width<880);
    const errors=[];
    owner.on("pageerror",error=>errors.push(error.message));
    await owner.goto(new URL("/create?theme=mayskaya-siren",origin).href);
    await owner.locator('[data-create-ready="true"]').waitFor();
    await owner.getByLabel("Имя жениха",{exact:true}).fill("Илья");
    await owner.getByLabel("Имя невесты",{exact:true}).fill("Мила");
    await owner.locator('[name="weddingDate"]').fill("2031-07-14");
    await owner.locator('[name="acceptedTerms"]').check();
    await owner.getByTestId("create-invitation").click();
    await owner.waitForURL(/\/builder\//);
    await owner.locator('[data-studio-tab="design"]').click();
    await owner.locator('[data-design-tab="cover"]').click();
    assert.equal(await owner.getByTestId("mobile-photo-input").count(),0,"one source for both devices");
    await owner.getByTestId("cover-photo-input").setInputFiles(await photo(owner,photoW,photoH));
    await owner.getByText("Обложка сохранена.",{exact:true}).waitFor();
    const crop = owner.locator("[data-cover-crop-frame]");
    const chooseDevice=device=>owner.getByRole("group",{name:"Размер кадра"}).getByRole("button",{name:device==="mobile"?"Телефон":"Компьютер",exact:true}).click();
    const pct = owner.locator("[data-crop-zoom]");
    const step = direction=>owner.locator('[data-crop-zoom-step="'+direction+'"]');
    const fit = () => crop.getByAltText("Ваше фото внутри рамки первого экрана").evaluate(img=>getComputedStyle(img).objectFit);
    const saved = () => owner.locator('[data-save-state="saved"]').waitFor();
    assert.equal(await crop.getAttribute("data-cover-crop-frame"),"mobile");
    assert.equal(await fit(),"cover");
    const mobileSource = await crop.getByAltText("Ваше фото внутри рамки первого экрана").getAttribute("src");
    const touch = width < 880;
    assert.ok(await step(1).isVisible());
    assert.ok(await step(-1).isVisible());
    assert.equal(await pct.isVisible(), !touch);
    if (touch) {
      assert.equal(await crop.evaluate(el=>getComputedStyle(el).touchAction),"none");
      await touchCrop(owner,crop,20,40,{focus:.4});
      assert.equal(await pct.inputValue(),"200","pinch starts from the filled frame");
      await saved();
      const pinch = (await draftPayload(owner)).photoComposer;
      assert.ok(Math.abs(pinch.cropMobile.x-.4)<.02,"off-centre pinch keeps the touched point");
      assert.equal(pinch.cropMobile.zoom,2);
      assert.equal(pinch.cropDesktop.zoom ?? 1,1,"the other device is untouched");
      if (shots) await owner.screenshot({path:shots+"/pinch-phone-"+width+".png"});
      await touchCrop(owner,crop,0,0,{pan:18});
      await saved();
      const pan=(await draftPayload(owner)).photoComposer;
      const moved = (pinch.cropMobile.x - pan.cropMobile.x) * (await crop.boundingBox()).width;
      assert.ok(Math.abs(moved - 18) < 2, "at 2x the frame follows the finger");
      assert.equal(pan.cropMobile.zoom,2);
      await touchCrop(owner,crop,20,40,{cancel:true});
      assert.equal(await pct.inputValue(),"200","an interrupted pinch discards its draft");
      await touchCrop(owner,crop,40,20);
      assert.equal(await pct.inputValue(),"100");
      await saved();
      assert.deepEqual((await draftPayload(owner)).photoComposer.cropMobile,{x:.5,y:.5,zoom:1});
      assert.equal(await owner.evaluate(()=>visualViewport.scale),1,"pinch adjusts the image, not the page");
      console.log("PASS",width,"anchored two-finger pinch, one-finger pan, cancellation, zoom-out and separate frames");
    }
    await chooseDevice("desktop");
    assert.equal(await crop.getAttribute("data-cover-crop-frame"),"desktop");
    assert.equal(await fit(),"cover");
    assert.equal(await crop.getByAltText("Ваше фото внутри рамки первого экрана").getAttribute("src"),mobileSource,"both frames use the same upload");
    if (shots) await owner.screenshot({path:shots+"/whole-desktop-from-"+width+".png"});
    assert.equal(await owner.locator("[data-crop-fit]").count(),0);
    if (touch) {
      await touchCrop(owner,crop,50,55);
    } else {
      await step(1).click();
      await step(1).click();
      assert.equal(await pct.inputValue(),"120");
      await step(-1).click();
    }
    assert.equal(await pct.inputValue(),"110");
    if (touch) await step(1).tap();
    else {
      await pct.focus();
      await owner.keyboard.press("ArrowRight");
      await pct.blur();
    }
    const expected = touch ? 120 : 115;
    assert.equal(await pct.inputValue(),String(expected));
    await crop.focus();
    await owner.keyboard.press("ArrowLeft");
    await saved();
    const before = (await draftPayload(owner)).photoComposer;
    assert.equal(before.cropDesktop.zoom,expected/100);
    assert.ok(before.cropDesktop.x > .5,"pan moves the zoomed frame");
    assert.notEqual(before.cropMobile.fit,"CONTAIN");
    assert.equal(before.cropMobile.zoom ?? 1,1);
    await chooseDevice("mobile");
    assert.equal(await fit(),"cover");
    assert.equal(await pct.inputValue(),"100");
    if (shots) await owner.screenshot({path:shots+"/whole-phone-from-"+width+".png"});
    await step(1).click();
    await crop.press("ArrowRight");
    await saved();
    await owner.reload();
    await owner.locator('[data-vowly-studio="ready"]').waitFor();
    await owner.locator('[data-design-tab="cover"]').click();
    await crop.waitFor();
    await chooseDevice("mobile");
    assert.equal(await pct.inputValue(),"110","mobile framing survives reload");
    await chooseDevice("desktop");
    assert.equal(await pct.inputValue(),String(expected),"desktop framing survives reload");
    assert.equal(await fit(),"cover");
    await owner.locator('[data-studio-tab="publish"]').click();
    await owner.getByTestId("publication-submit").click();
    const link=owner.locator(".publish-result > a");
    await link.waitFor();
    const url=await link.getAttribute("href");
    const visitor=await client(390,844,true);
    const published = new URL(url,origin);
    assert.equal(published.origin,origin.origin);
    await visitor.goto(published.href);
    await visitor.locator('[data-invitation-ready="true"]').first().waitFor({state:"attached"});
    const {cropMobile,cropDesktop} = (await draftPayload(owner)).photoComposer;
    assert.ok(cropMobile.x < .5,"the phone photo has a separate anchor");
    for (const [viewWidth,viewHeight,zoom,anchor] of [[390,844,1.1,cropMobile],[1720,790,expected/100,cropDesktop]]) {
      await visitor.setViewportSize({width:viewWidth,height:viewHeight});
      const image=visitor.locator('[data-vowly-block=HERO] img[alt="Фото пары"]:visible').first();
      await image.waitFor();
      const rendered=await image.evaluate(async img=>{
        await img.decode();
        const style=getComputedStyle(img);
        return {scale:new DOMMatrix(style.transform).a,fit:style.objectFit,position:style.objectPosition,
          ratio:img.naturalWidth/img.naturalHeight};
      });
      assert.equal(rendered.fit,"cover");
      assert.ok(Math.abs(rendered.ratio-photoW/photoH)<.002,"guest uses the only uploaded source");
      const [x,y] = rendered.position.split(" ").map(parseFloat);
      assert.ok(Math.abs(x-anchor.x*100)<.001 && Math.abs(y-anchor.y*100)<.001,"guest keeps the saved anchor");
      assert.ok(Math.abs(rendered.scale-zoom)<.001,"guest reproduces the zoom");
    }
    if (shots) await visitor.screenshot({path:shots+"/guest-wide-"+width+".png"});
    await visitor.close();
    if (width===1440) {
      await owner.locator('[data-studio-tab="design"]').click();
      await owner.locator('[data-design-tab="cover"]').click();
      await crop.waitFor();
      await owner.getByTestId("cover-photo-input").setInputFiles(await photo(owner,photoH,photoW));
      await owner.getByText("Обложка сохранена.",{exact:true}).waitFor();
      await chooseDevice("desktop");
      assert.equal(await pct.inputValue(),"100","new files reset the desktop zoom");
      assert.equal(await fit(),"cover");
      await chooseDevice("mobile");
      assert.equal(await pct.inputValue(),"100","new files reset the mobile zoom");
    }
    assert.ok(await owner.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors,[]);
    await owner.close();
    console.log("PASS",width,"one",photoW>photoH?"landscape":"portrait","upload, independent crop/zoom, keyboard, reload and responsive guests");
  }
} finally { await browser.close(); }
