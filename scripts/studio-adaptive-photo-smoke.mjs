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
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:"reduce",locale:"ru-RU"});
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
  await page.addInitScript(()=>localStorage.setItem("vowly-cookie-consent","accepted"));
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

const draftPayload=page=>page.evaluate(async()=>{
  const id=location.pathname.split("/").at(-1);
  const r=await fetch("/api/wedding-sites/"+id,{cache:"no-store"});
  if(!r.ok) throw new Error("Cannot read synthetic draft");
  return r.json();
});

try {
  for (const [width,height,photoW,photoH] of [[1440,900,1600,800],[320,720,750,1280]]) {
    const owner=await client(width,height,width<880);
    const errors=[];
    owner.on("pageerror",error=>errors.push(error.message));
    await owner.goto(new URL("/create?theme=in-frame",origin).href);
    await owner.locator('[data-create-ready="true"]').waitFor();
    await owner.getByLabel("Имя жениха",{exact:true}).fill("Илья");
    await owner.getByLabel("Имя невесты",{exact:true}).fill("Мила");
    await owner.locator('[name="weddingDate"]').fill("2031-07-14");
    await owner.locator('[name="acceptedTerms"]').check();
    await owner.getByTestId("create-invitation").click();
    await owner.waitForURL(/\/builder\//);
    await owner.locator('[data-studio-tab="design"]').click();
    await owner.locator('[data-design-tab="cover"]').click();
    assert.equal(await owner.getByTestId("mobile-photo-input").count(),0,"new Photo Studio only needs one file");
    await owner.getByTestId("cover-photo-input").setInputFiles(await photo(owner,photoW,photoH));
    await owner.getByText("Обложка сохранена.",{exact:true}).waitFor();
    const crop = owner.locator("[data-cover-crop-frame]");
    const chooseDevice=device=>owner.getByRole("group",{name:"Размер кадра"}).getByRole("button",{name:device==="mobile"?"Телефон":"Компьютер",exact:true}).click();
    const pct = owner.locator("[data-crop-zoom]");
    const step = direction=>owner.locator('[data-crop-zoom-step="'+direction+'"]');
    const fit = () => crop.locator("img").evaluate(img=>getComputedStyle(img).objectFit);
    const saved = () => owner.locator('[data-save-state="saved"]').waitFor();
    assert.equal(await crop.getAttribute("data-cover-crop-frame"),"mobile");
    assert.equal(await fit(),"contain");
    const mobileSource = await crop.locator("img").getAttribute("src");
    await chooseDevice("desktop");
    assert.equal(await crop.getAttribute("data-cover-crop-frame"),"desktop");
    assert.equal(await fit(),"contain");
    assert.equal(await crop.locator("img").getAttribute("src"),mobileSource,"both frames use the same upload");
    if (shots) await owner.screenshot({path:shots+"/whole-desktop-from-"+width+".png"});
    await owner.getByRole("button",{name:"Заполнить экран",exact:true}).click();
    assert.equal(await fit(),"cover");
    await step(1).click();
    await step(1).click();
    assert.equal(await pct.inputValue(),"120");
    await step(-1).click();
    assert.equal(await pct.inputValue(),"110");
    await pct.focus();
    await owner.keyboard.press("ArrowRight");
    await pct.blur();
    assert.equal(await pct.inputValue(),"115");
    await crop.focus();
    await owner.keyboard.press("ArrowLeft");
    await saved();
    const before = (await draftPayload(owner)).photoComposer;
    assert.equal(before.cropDesktop.zoom,1.15);
    assert.ok(before.cropDesktop.x > .5,"pan moves the zoomed frame");
    assert.equal(before.cropMobile.fit,"CONTAIN");
    assert.equal(before.cropMobile.zoom,1);
    await chooseDevice("mobile");
    assert.equal(await fit(),"contain");
    assert.equal(await pct.inputValue(),"100");
    if (shots) await owner.screenshot({path:shots+"/whole-phone-from-"+width+".png"});
    await owner.reload();
    await crop.waitFor();
    await chooseDevice("desktop");
    assert.equal(await pct.inputValue(),"115","desktop framing survives reload");
    assert.equal(await fit(),"cover");
    await owner.locator('[data-studio-tab="publish"]').click();
    await owner.getByRole("button",{name:"Опубликовать приглашение",exact:true}).click();
    const link=owner.locator(".publish-result > a");
    await link.waitFor();
    const url=await link.getAttribute("href");
    const visitor=await client(390,844,true);
    await visitor.goto(url);
    const hero=visitor.locator('[data-photo-composer][data-composer-stage]');
    const heroImage=hero.locator('[data-cover-portrait] img');
    await heroImage.waitFor({state:"visible"});
    await hero.locator("xpath=self::*[@data-composer-device='mobile']").waitFor();
    assert.equal(await heroImage.evaluate(img=>getComputedStyle(img).objectFit),"contain");
    assert.equal(await heroImage.getAttribute("src"),mobileSource,"guest photo matches the only original");
    await visitor.setViewportSize({width:1720,height:790});
    await hero.locator("xpath=self::*[@data-composer-device='desktop']").waitFor();
    assert.equal(await heroImage.evaluate(img=>getComputedStyle(img).objectFit),"cover");
    const renderedScale = await hero.locator("[data-cover-portrait]").evaluate(el=>{
      const photo=el.querySelector("img");
      return [getComputedStyle(el).transform,getComputedStyle(photo).transform].map(t=>t==="none"?1:new DOMMatrix(t).a);
    });
    assert.ok(renderedScale.some(scale=>Math.abs(scale-1.15)<.01),"guest reproduces the zoom");
    if (shots) await visitor.screenshot({path:shots+"/guest-wide-"+width+".png"});
    await visitor.close();
    if (width===1440) {
      await owner.locator('[data-studio-tab="design"]').click();
      await crop.waitFor();
      await owner.getByTestId("cover-photo-input").setInputFiles(await photo(owner,photoH,photoW));
      await owner.getByText("Обложка сохранена.",{exact:true}).waitFor();
      await chooseDevice("desktop");
      assert.equal(await pct.inputValue(),"100","new files reset zoom to fit on both screens");
      assert.equal(await fit(),"contain");
    }
    assert.ok(await owner.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors,[]);
    await owner.close();
    console.log("PASS",width,"one",photoW>photoH?"landscape":"portrait","upload, independent fit/zoom, keyboard, reload and responsive guests");
  }
} finally { await browser.close(); }
