import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol==="http:" && ["localhost","127.0.0.1"].includes(origin.hostname) && process.env.VOWLY_DISPOSABLE_DB==="1");
const shots=process.env.VOWLY_SCREEN_DIR;
if(shots) await mkdir(shots,{recursive:true});
const {chromium}=createRequire(import.meta.url)("playwright");
const browser=await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH||undefined,args:["--no-sandbox","--disable-gpu"]});
const demo = "/demo/red-window";

async function assertPaper(form,mark) {
  const layout=await form.evaluate(el=>{
    const f=el.getBoundingClientRect();
    const controls=[...el.querySelectorAll("input,select,button")].filter(n=>n.getClientRects().length);
    const all=[...controls,...el.querySelectorAll("[data-rsvp-step-label]")];
    const rects=all.map(n=>n.getBoundingClientRect());
    return {
      left:Math.min(...rects.map(r=>r.left-f.left)), right:Math.min(...rects.map(r=>f.right-r.right)),
      top:Math.min(...rects.map(r=>r.top-f.top)), bottom:Math.min(...rects.map(r=>f.bottom-r.bottom)),
      tap:Math.min(...controls.map(n=>n.getBoundingClientRect().height)), font:Math.min(...controls.filter(n=>n.matches("input,select")).map(n=>parseFloat(getComputedStyle(n).fontSize))),
      pageOverflow:document.documentElement.scrollWidth>innerWidth+1, cardOverflow:el.scrollWidth>el.clientWidth+1,
    };
  });
  assert.ok(layout.left>=13 && layout.right>=13 && layout.top>=14 && layout.bottom>=14 && layout.tap>=44 &&
    layout.font>=16 && !layout.pageOverflow && !layout.cardOverflow,mark+": "+JSON.stringify(layout));
}

try{
  for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900]]){
    const page=await browser.newPage({baseURL:origin.origin,viewport:{width,height},hasTouch:width<600,reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const writes=[];
    page.on("request",r=>{if(r.method()!=="GET"&&r.method()!=="HEAD")writes.push(r.method()+" "+r.url());});
    await page.goto(demo);
    await page.locator('[data-invitation-ready="true"]').waitFor();
    const block=page.locator('[data-vowly-block="RSVP"]');
    await block.locator(":scope > button").click();
    const form=block.locator(".rsvp-questionnaire");
    await form.waitFor();
    await assertPaper(form,"first step "+width);
    assert.equal(await form.locator("[data-rsvp-step-label]").innerText(),"Шаг 1 из 3");
    await form.getByRole("textbox",{name:"Ваше имя"}).fill("Василиса");
    await form.getByRole("button",{name:"Да, буду",exact:true}).click();
    await form.getByRole("button",{name:"Буду с парой",exact:true}).click();
    await form.getByRole("textbox",{name:"Имя спутника или спутницы"}).fill("Константин");
    await assertPaper(form,"companion "+width);
    if(shots) await form.screenshot({path:shots+`/${width}-rsvp-one.jpg`});
    await form.getByRole("button",{name:"Продолжить",exact:true}).click();
    assert.equal(await form.locator("[data-rsvp-step-label]").innerText(),"Шаг 2 из 3");
    await assertPaper(form,"menu "+width);
    assert.ok(await form.getByText("Константин",{exact:true}).isVisible());
    await form.getByRole("combobox",{name:"Предпочтение в еде"}).first().selectOption("Рыба");
    await form.getByRole("button",{name:"Вино",exact:true}).click();
    if(shots) await form.screenshot({path:shots+`/${width}-rsvp-two.jpg`});
    await form.getByRole("button",{name:"Продолжить",exact:true}).click();
    assert.equal(await form.locator("[data-rsvp-step-label]").innerText(),"Шаг 3 из 3");
    const routes=await form.locator(".rsvp-transport button").evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect()));
    assert.ok(routes.length===3&&routes.every(r=>Math.abs(r.width-routes[0].width)<1)&&routes[2].top>=routes[1].bottom,
      "the longest transport answer must have its own full row");
    await form.getByRole("button",{name:"Нужен трансфер",exact:true}).click();
    await form.getByRole("textbox",{name:"Под какой трек вы точно пойдёте танцевать?"}).fill("Под липами");
    await assertPaper(form,"details "+width);
    await form.getByRole("button",{name:"Назад",exact:true}).click();
    assert.equal(await form.getByRole("combobox",{name:"Предпочтение в еде"}).first().inputValue(),"Рыба");
    assert.equal(await form.getByRole("button",{name:"Вино",exact:true}).getAttribute("aria-pressed"),"true");
    await form.getByRole("button",{name:"Продолжить",exact:true}).click();
    assert.equal(await form.getByRole("textbox",{name:"Под какой трек вы точно пойдёте танцевать?"}).inputValue(),"Под липами");
    if(shots) await form.screenshot({path:shots+`/${width}-rsvp-three.jpg`});
    await form.getByRole("button",{name:"Отправить ответ",exact:true}).click();
    assert.match(await block.getByRole("status").innerText(),/предпросмотр.*не отправлен/is);
    assert.deepEqual(writes,[]);
    const faq=page.locator('[data-vowly-block="FAQ"]');
    assert.equal(await faq.locator("[data-folk-faq]").count(),1,"the folk FAQ uses its own layout");
    const a=faq.locator("details").nth(0),b=faq.locator("details").nth(1);
    await a.locator("summary").focus();
    await page.keyboard.press("Enter");
    await b.locator("summary").click();
    for(const entry of [a,b]) {
      assert.ok(await entry.evaluate(x=>x.open));
      assert.ok(await entry.locator("p").isVisible());
      assert.ok((await entry.locator("summary").boundingBox()).height>=44);
    }
    await a.locator("summary").click();
    assert.equal(await a.evaluate(x=>x.open),false);
    assert.ok(await b.evaluate(x=>x.open));
    assert.deepEqual(errors,[]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(shots) await faq.screenshot({path:shots+`/${width}-faq.jpg`});
    await page.close();
  }
  const ordinary=await browser.newPage({baseURL:origin.origin});
  await ordinary.goto("/demo/midnight");
  const block=ordinary.locator('[data-vowly-block="RSVP"]');
  await block.locator(":scope > button").click();
  assert.equal(await block.locator("[data-rsvp-step-label]").count(),0);
  assert.equal(await block.locator(".rsvp-form").count(),1);
  console.log("PASS Folk guest polish: padded three-step RSVP, saved local inputs, zero demo writes, independent FAQ, narrow and desktop");
} finally{await browser.close();}
