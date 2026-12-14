import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol==="http:" && ["localhost","127.0.0.1"].includes(origin.hostname) && process.env.VOWLY_DISPOSABLE_DB==="1");
const { chromium }=createRequire(import.meta.url)("playwright");
const shots=process.env.VOWLY_SCREEN_DIR;
if(shots) await mkdir(shots,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH||undefined,
  args:["--no-sandbox","--disable-gpu","--renderer-process-limit=3"]});
try {
  for(const [width,height,reduce] of [[320,568,true],[390,844,false],[768,1024,false],[1440,900,false]]) {
    const page=await browser.newPage({viewport:{width,height},reducedMotion:reduce?"reduce":"no-preference",hasTouch:width<600});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(new URL("/demo/red-window",origin).href);
    await page.locator('[data-invitation-ready="true"]').waitFor();
    const hero=page.locator('[data-invitation-cover="red-window"]');
    const stage=hero.locator("[data-folk-camera-viewport]");
    assert.equal(await stage.count(),1,"a stable camera viewport must clip the motion");
    const camera=hero.locator("[data-folk-camera]");
    const photo=hero.locator("picture img");
    const carv=hero.locator("[data-folk-carving]");
    await Promise.all([photo.evaluate(img=>img.decode()),carv.evaluate(img=>img.decode())]);
    const filter=await carv.evaluate(img=>getComputedStyle(img).filter);
    assert.match(filter,/saturate\(1\.(?:[2-9][0-9]*)\)/,"the treatment belongs on the carving");
    assert.equal(await photo.evaluate(img=>getComputedStyle(img).filter),"none","don't brighten skin in the user photo");
    const original=await photo.boundingBox();
    const viewport=await stage.boundingBox();
    const open=hero.getByRole("button",{name:"Открыть ставни",exact:true});
    const b=await open.boundingBox();
    assert.ok(b.height>=44 && b.y>=0 && b.y+b.height<=height+1,"tap target on first screen "+width);
    if(shots) await page.screenshot({path:shots+"/"+width+"-closed.jpg"});
    await open.focus();
    await page.keyboard.press("Enter");
    const close=hero.getByRole("button",{name:"Прикрыть ставни",exact:true});
    assert.equal(await close.getAttribute("aria-expanded"),"true");
    if(!reduce) {
      // Sample actual transforms, not just the presence of animation declarations.
      // Both the camera and the shutter should move during an overlapping interval.
      await page.waitForFunction(()=>{
        const cam=document.querySelector("[data-folk-camera]");
        const door=document.querySelector('[data-folk-leaf="left"]');
        const offset=new DOMMatrixReadOnly(getComputedStyle(cam).transform).m43;
        const hinge=new DOMMatrixReadOnly(getComputedStyle(door).transform).m11;
        return offset>60 && offset<620 && hinge<.97 && hinge>-.80;
      },{},{timeout:2000});
      if(shots) await page.screenshot({path:shots+"/"+width+"-motion.jpg"});
    }
    await page.waitForFunction(base=>document.querySelector('[data-invitation-cover="red-window"] picture img').getBoundingClientRect().width>=base*1.93,original.width);
    const geometry=await photo.boundingBox();
    assert.ok(geometry.width>viewport.width*.77 && geometry.x>=viewport.x-1 &&
      geometry.x+geometry.width<=viewport.x+viewport.width+1 && geometry.y>=viewport.y-1 &&
      geometry.y+geometry.height<=viewport.y+viewport.height+1,"photo stays inside the stage after the 3D approach: "+JSON.stringify({geometry,viewport}));
    const movedStage=await stage.boundingBox();
    assert.equal(movedStage.height,viewport.height,"camera must not move the layout");
    assert.equal(await camera.evaluate(el=>getComputedStyle(el).transitionDuration==="0s"),reduce);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    if(shots) await page.screenshot({path:shots+"/"+width+"-open.jpg"});
    await close.focus();
    await page.keyboard.press("Escape");
    assert.equal(await hero.getByRole("button",{name:"Открыть ставни",exact:true}).getAttribute("aria-expanded"),"false");
    await page.waitForFunction(base=>Math.abs(document.querySelector('[data-invitation-cover="red-window"] picture img').getBoundingClientRect().width-base)<.2,original.width);
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const offline=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
  await offline.goto(new URL("/demo/red-window",origin).href);
  assert.ok(await offline.locator("[data-folk-pane] img").isVisible());
  assert.equal(await offline.locator("[data-folk-hinges]").isVisible(),false);
  assert.equal(await offline.locator("[data-folk-toggle]").isVisible(),false);
  const a=await offline.locator("[data-folk-camera-viewport]").boundingBox();
  const b=await offline.locator("[data-folk-pane] img").boundingBox();
  assert.ok(b.width>a.width*.77,"no-JS guests see the enlarged portrait directly");
  await offline.goto(new URL("/",origin).href);
  const card=offline.locator('#style-red-window [data-invitation-cover="red-window"]');
  assert.equal(await card.locator("[data-folk-toggle]").count(),0);
  assert.ok((await card.locator("[data-folk-pane] img").boundingBox()).width <
    (await card.boundingBox()).width*.42,"the compact drawing remains a window");
  console.log("PASS folk camera: actual 3D approach while both shutters open, ~2× portrait, no clipping or layout shift, keyboard/reduced motion/no JS");
} finally{await browser.close();}
