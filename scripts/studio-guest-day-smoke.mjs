import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH,
  args:["--no-sandbox","--disable-dev-shm-usage"]});
const shots=process.env.VOWLY_SCREEN_DIR;
if(shots) await mkdir(shots,{recursive:true});

try {
  for(const width of (process.env.VOWLY_GUEST_DESKTOP_ONLY ? [1440] : [320,390,1440])){
    const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<880,locale:"ru-RU",reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("**/*",route=>new URL(route.request().url()).origin===origin.origin?route.continue():route.abort());
    await page.addInitScript(()=>localStorage.setItem("vowly-cookie-consent","accepted"));
    await page.goto(new URL("/create?theme=in-frame",origin).href);
    await page.locator('[data-create-ready="true"]').waitFor();
    await page.getByLabel("Имя жениха",{exact:true}).fill("Илья");
    await page.getByLabel("Имя невесты",{exact:true}).fill("Мила");
    await page.locator('[name="weddingDate"]').fill("2032-02-29");
    await page.locator('[name="acceptedTerms"]').check();
    await page.getByTestId("create-invitation").click();
    await page.waitForURL(/\/builder\//);
    const main=page.locator('[data-studio-tab="guests"]');
    const nav=page.locator("[data-guest-nav]");
    const dayNav=nav.getByRole("button",{name:"День свадьбы",exact:true});
    const day=page.locator("[data-guest-day-summary]");
    const open=(code)=>day.locator(`[data-guest-day-open="${code}"]`).click();
    const block=(code)=>page.locator(`[data-studio-block="${code}"][data-open="true"]`);
    async function enable(code){
      const toggle=block(code).getByRole("switch");
      if(await toggle.getAttribute("aria-checked")==="false") await toggle.click();
    }
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    await main.click();
    await dayNav.click({timeout:4000});
    await day.waitFor();
    assert.equal(new URL(page.url()).searchParams.get("section"),"day");
    assert.equal(await page.locator("[data-guest-publication-note]").count(),0);
    assert.ok(await fit());

    await open("TIMELINE");
    assert.equal(new URL(page.url()).searchParams.get("tab"),null,"programme uses the existing Content editor");
    await block("TIMELINE").waitFor();
    await enable("TIMELINE");
    const title=block("TIMELINE").getByRole("textbox",{name:"Событие 1",exact:true});
    if(!await title.count()) await block("TIMELINE").getByRole("button",{name:"Добавить событие",exact:true}).click();
    await title.fill("Встречаемся в саду");
    await block("TIMELINE").locator('input[type="time"]').first().fill("16:20");
    await main.click();
    await dayNav.click();
    await day.getByText("Встречаемся в саду",{exact:true}).waitFor();
    await day.getByText("16:20",{exact:true}).waitFor();

    await open("COORDINATOR");
    await block("COORDINATOR").waitFor();
    await enable("COORDINATOR");
    await block("COORDINATOR").getByLabel("Имя координатора",{exact:true}).fill("Лида Тестовая");
    await block("COORDINATOR").getByLabel("Телефон",{exact:true}).fill("+79990000123");
    await main.click();
    await dayNav.click();
    await day.getByText("Лида Тестовая",{exact:true}).waitFor();
    await page.locator('[data-save-state="saved"]').waitFor();
    await page.reload();
    await day.getByText("Встречаемся в саду",{exact:true}).waitFor();
    await day.getByText("Лида Тестовая",{exact:true}).waitFor();
    assert.equal(await dayNav.getAttribute("aria-current"),"page");
    if(width>=880){
      const footerY=await day.locator("[data-guest-day-open]").evaluateAll(actions=>actions.map(action=>action.getBoundingClientRect().top));
      assert.ok(Math.abs(footerY[0]-footerY[1])<=1,"desktop programme and contact actions align");
    }
    assert.ok(await fit());
    if(shots) await page.screenshot({path:shots+`/guest-day-${width}.png`});

    const add=page.locator("#guest-add");
    await nav.getByRole("button",{name:"Добавить",exact:true}).click();
    await add.getByText("Списком",{exact:true}).click();
    await add.getByRole("textbox",{name:"Список гостей · до 100 строк"}).fill("Олег Тестовый + Ирина Тестовая\nМарк Тестовый");
    await add.getByRole("button",{name:"Добавить список",exact:true}).click();
    const list=page.locator("#guest-list");
    await list.getByText("Олег Тестовый и Ирина Тестовая",{exact:true}).waitFor();
    assert.equal(await nav.getByRole("button",{name:"Список",exact:true}).getAttribute("aria-current"),"page");
    await list.getByText("Приглашений: 2. Места считаются с учётом пар и спутников.",{exact:true}).waitFor();
    await list.getByRole("button",{name:/^3 Всего мест$/}).waitFor();
    const search=list.getByRole("searchbox",{name:"Поиск по гостям"});
    await search.fill("марк");
    assert.equal(await list.getByText("Олег Тестовый и Ирина Тестовая",{exact:true}).count(),0);
    await search.fill("");
    assert.ok(await fit());
    if(shots) await page.screenshot({path:shots+`/guest-list-${width}.png`});
    await nav.getByRole("button",{name:"Анкета",exact:true}).click();
    await page.getByRole("button",{name:"Попробовать анкету",exact:true}).click();
    await page.getByText("Пробный ответ не попадёт в список гостей.").waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS",width,"guest day → original edit → reload; batch + counts + search; RSVP preview");
  }
} finally { await browser.close(); }
