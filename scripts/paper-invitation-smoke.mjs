import assert from "node:assert/strict";
import {chromium} from "playwright";

const origin=new URL(process.argv[2]||"http://127.0.0.1:3197");
assert.equal(origin.hostname,"127.0.0.1");
const browser=await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH});
try {
  const page=await browser.newPage({baseURL:origin.origin,reducedMotion:"reduce",locale:"ru-RU"});
  await page.route("**/*",route=>route.request().method()==="GET" && new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
  await page.goto("/demo/bumazhnaya-skazka");
  const book=page.locator('[data-edition="paper"]');
  await book.waitFor();
  await page.evaluate(async()=>{ await document.fonts.ready; });
  await book.locator("summary").first().click();
  await book.getByLabel("Следующий кадр").click();
  assert.equal(await book.locator("[data-story-frame]").getAttribute("alt"),"Кадр 2");
  assert.equal(await book.locator('td[aria-current="date"]').innerText(),"20");
  assert.equal(await book.locator('td[aria-current="date"]').evaluate(node=>node.cellIndex),6);
  const widths=[320,360,375,390,393,402,412,414,428,430,440,759,760,768,775,780,820,1024,1280,1366,1440,1920];
  const sizes=new Map();
  for(const long of [false,true]){
    // Only the local rendered proof is changed. No draft or guest data is submitted.
    if(long) await book.evaluate(el=>{
      for(const block of el.querySelectorAll("[data-vowly-block]")){
        const heading=block.querySelector("h2");
        if(heading && block.dataset.vowlyBlock!=="COUNTDOWN")
          heading.textContent+=" · Для наших любимых родных и самых близких друзей";
        for(const p of block.querySelectorAll("p:not(:empty)")){
          if(block.dataset.vowlyBlock==="HERO") continue;
          p.textContent+="\n\n"+("Мы встретим вас у большого крыльца со стороны набережной. Если понадобится помощь, позвоните нашему координатору. ").repeat(5);
        }
      }
      el.querySelector("summary").textContent="Где находится дальняя парковка для гостей, которые приезжают из другого города?";
      el.querySelector("li span").textContent="Торжественная церемония бракосочетания и поздравления молодожёнов в саду";
      el.querySelector('[data-vowly-block="MAP"] h3').textContent="Александровская".repeat(7);
      el.querySelector('[data-vowly-block="COORDINATOR"] h3').textContent="Валентина Александровна Константинопольская";
    });
    for(const width of widths){
      await page.setViewportSize({width,height:844});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
      const result=await book.evaluate(el=>{
        const bad=[],decor={};
        for(const node of el.querySelectorAll("[data-vowly-block],h1,h2,h3,p,summary,li,table,[role=timer]")){
          const id=node.closest("[data-vowly-block]").dataset.vowlyBlock;
          if(node.clientWidth && node.scrollWidth>node.clientWidth+2) bad.push(id+" "+node.tagName);
          if(node.dataset.vowlyBlock){
            const style=getComputedStyle(node);
            decor[id]=[style.backgroundSize,style.width];
            if(style.backgroundSize.includes("100% 100%"))bad.push(id+" stretched");
          }
        }
        const rect=code=>el.querySelector('[data-vowly-block="'+code+'"]').getBoundingClientRect();
        const plan=rect("TIMELINE"),map=rect("MAP");
        return {bad,decor,overflow:el.scrollWidth-el.clientWidth,paired:Math.abs(plan.top-map.top)<1};
      });
      assert.deepEqual(result.bad,[],width+" long="+long+" "+result.bad);
      assert.ok(result.overflow<=1);
      if(width<=759)assert.equal(result.paired,false);
      if(width>=780)assert.equal(result.paired,true);
      if(!long)sizes.set(width,result.decor);
      else assert.deepEqual(result.decor,sizes.get(width),"Decor changed size at "+width);
    }
  }
  console.log("PASS paper invitation",widths.length,"widths with demo and long copy");
} finally {await browser.close()}
