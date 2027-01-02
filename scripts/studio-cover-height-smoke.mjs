// Local workshop only. Vary the paper height without saving or publishing any layout.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin=new URL(process.argv[2] ?? "https://127.0.0.1:3101");
const {VOWLY_DISPOSABLE_DB,ADMIN_EMAIL,ADMIN_PASSWORD,VOWLY_CHROMIUM_PATH}=process.env;
assert.ok(["http:","https:"].includes(origin.protocol) && origin.hostname==="127.0.0.1" &&
  origin.href===origin.origin+"/" && VOWLY_DISPOSABLE_DB==="1");
assert.ok(ADMIN_EMAIL?.endsWith("@example.test") && ADMIN_PASSWORD);
const browser=await chromium.launch({executablePath:VOWLY_CHROMIUM_PATH});

async function measure(cover) {
  return cover.evaluate(async hero=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const box=hero.getBoundingClientRect(), scale=box.width/hero.offsetWidth;
    const rect=node=>{
      const r=node.getBoundingClientRect();
      return [r.left-box.left,r.top-box.top,r.width,r.height].map(n=>Math.round(n/scale));
    };
    const layers=[...hero.querySelectorAll("[data-layer=strip],img")].filter(el=>el.offsetWidth && el.offsetHeight);
    const names=rect(hero.querySelector("h1"));
    return {art:layers.flatMap(rect),height:hero.offsetHeight,namesEnd:names[1]+names[3]};
  });
}

try {
  const page=await browser.newPage({baseURL:origin.origin,ignoreHTTPSErrors:true,serviceWorkers:"block",
    viewport:{width:1540,height:1040},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.route("**/*",route=>{
    const url=new URL(route.request().url()), method=route.request().method();
    if (url.origin!==origin.origin) return route.abort();
    if (["GET","HEAD"].includes(method) || (method==="POST" && url.pathname==="/api/admin/login")) return route.continue();
    errors.push("Unexpected workshop write");
    return route.abort();
  });
  await page.addInitScript(()=>localStorage.setItem("kadr-two-screens","yes"));
  await page.goto("/admin?mode=protected");
  await page.getByLabel("Почта администратора").fill(ADMIN_EMAIL);
  await page.getByLabel("Пароль").fill(ADMIN_PASSWORD);
  await page.getByRole("button",{name:"Войти",exact:true}).click();
  await page.waitForURL("**/admin/dashboard");
  const width=page.getByLabel("Ширина макета",{exact:true});
  const height=page.getByLabel("Высота блока",{exact:true});
  const reset=page.getByLabel("Вернуть исходную высоту",{exact:true});
  const themes={"more-na-dvoih":800,vspyshka:900,svet:740,oranzhereya:760,"mayskaya-siren":760,
    "alyy-platok":760,"na-povtore":760,"siniy-chas":760,sladko:760,"golubaya-gortenziya":760};
  for (const [slug,threshold] of Object.entries(themes)) {
    await page.goto("/admin/templates/"+slug);
    await page.locator("[data-twin=true]").waitFor();
    const photo=page.locator('[aria-label="1 фото"]');
    if (await photo.count() && await photo.getAttribute("aria-pressed")!=="true") await photo.click();
    for (const w of [390,threshold-1,threshold,1440]) {
      const device=w>=threshold?"desktop":"phone";
      const hero=page.locator("[data-screen="+device+"][data-active=true] [data-vowly-block=HERO]");
      await width.selectOption(String(w));
      await hero.locator("[data-layer=strip]:visible").first().waitFor();
      const base=await measure(hero);
      assert.equal(await height.inputValue(),"100");
      for (const [key,value] of [["Home",50],["End",180],["reset",100]]) {
        if (key==="reset") await reset.click();
        else await height.press(key);
        const info=slug+" "+w+"px "+value+"%";
        assert.equal(await height.inputValue(),String(value),info);
        if (value!==100) assert.equal(await hero.getAttribute("data-space-"+device),String(value),info);
        const now=await measure(hero);
        assert.equal(now.art.length,base.art.length,info);
        assert.ok(now.art.every((n,i)=>Math.abs(n-base.art[i])<=2),info+" moved the frame");
        assert.ok(now.namesEnd<=now.height+1,info+" cropped the names");
        if (value===180) assert.ok(now.height>base.height,info+" did not add space");
        if (value===100) assert.equal(now.height,base.height,info+" did not restore the layout");
      }
    }
    assert.deepEqual(errors,[]);
    console.log("PASS",slug,"cover height, breakpoint and reset");
  }
} finally { await browser.close(); }
