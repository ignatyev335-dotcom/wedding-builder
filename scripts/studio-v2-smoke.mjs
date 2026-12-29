import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = new URL(process.argv[2] || "http://127.0.0.1:3179");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Disposable local test server required");
const browser = await chromium.launch({executablePath:process.env.VOWLY_CHROMIUM_PATH});
const errors = [];
async function checkSeaNames(sea,width) {
  const stacks=await sea.locator("[data-vowly-block=HERO] h1>span").evaluateAll(async nodes=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return nodes.map(stack=>{
      const box=stack.getBoundingClientRect();
      return [...stack.children].map(line=>{
        const rect=line.getBoundingClientRect();
        const range=document.createRange();
        range.selectNodeContents(line);
        return {
          text:line.textContent.trim(), single:range.getClientRects().length===1,
          size:parseFloat(getComputedStyle(line).fontSize),
          fits:line.scrollWidth<=stack.clientWidth && Math.abs(rect.left+rect.right-box.left-box.right)<3,
          top:rect.top, bottom:rect.bottom
        };
      });
    });
  });
  assert.equal(stacks.length,1);
  assert.equal(await sea.locator("footer [data-layer=caption]").count(),0);
  for (const lines of stacks) {
    assert.equal(lines.length,3,"Two names and a separate conjunction at "+width);
    assert.equal(lines[1].text,"и");
    assert.ok(lines[0].size>=Math.min(32,width*.09) && lines[0].size===lines[2].size && lines[1].size<lines[0].size);
    assert.ok(lines.every((l,i)=>l.single && l.fits && (!i || l.top>=lines[i-1].bottom-1)),JSON.stringify({width,lines}));
  }
  const caption=sea.locator("[data-vowly-block=HERO] small");
  assert.ok(await caption.evaluate(el=>{
    const hero=el.closest("section").getBoundingClientRect();
    const box=el.getBoundingClientRect();
    const range=document.createRange();
    range.selectNodeContents(el);
    return range.getClientRects().length===1 && (hero.width>=800 || box.top-hero.top>hero.width*1.1);
  }),"Keep the caption on one line below the rope at "+width);
}
try {
  for (const width of [396,1445,395,1444,394,1443,392,1442,391,1439,412,1281,414,1441,375,1366,390,1440,1280,320,768,1024,360,1380,393,1320,389,1330,397,1446,398]) {
    const mobile = width < 880;
    const page = await browser.newPage({baseURL:origin.origin, locale:"ru-RU", reducedMotion:"reduce",
      isMobile:mobile,hasTouch:mobile,viewport:{width,height:width===320 ? 660 : 844}});
    await page.route("**/*",route=>new URL(route.request().url()).origin===origin.origin ? route.continue() : route.abort());
    page.on("pageerror",error=>errors.push(error.message));
    await page.addInitScript(()=>localStorage.setItem("parazovet-analytics-v1","no"));
    const find = selector => page.locator(selector);
    const step = async name => {
      await find("[data-studio-tab="+name+"]").click();
      await check(name);
    };
    async function check(name) {
      await find("[data-step="+name+"]").waitFor();
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.evaluate(()=>{
        const shown = [...document.querySelectorAll("[data-studio-tab], [data-studio-next], [data-studio-topbar] button, [name=weddingDate]")];
        return document.documentElement.scrollWidth <= innerWidth+1 && shown.every(el=>{
          const b=el.getBoundingClientRect();
          return !b.width || b.left>=-1 && b.right<=innerWidth+1 && b.height>=43;
        });
      }),true,width+" "+name+" controls");
    }
    const edition = [389,1330].includes(width) ? "hydrangea" : [393,1320].includes(width) ? "blue" : [396,768,1024,1445].includes(width) ? "riviera" : [395,1444].includes(width) ? "sweet" : [394,1443].includes(width) ? "vinyl" : [391,1439].includes(width) ? "kadr" : [390,392,1440,1442].includes(width) ? "svet"
      : width===398 ? "party" : [397,1446].includes(width) ? "scarf"
      : [412,1281].includes(width) ? "iris" : [414,1441].includes(width) ? "flash"
      : [360,375,1366,1380].includes(width) ? "sea" : "duet";
    const slug = {scarf:"alyy-platok",emboss:"beloe-tisnenie",party:"svadebnaya-vecherinka",lilac:"mayskaya-siren",hydrangea:"golubaya-gortenziya",blue:"siniy-chas",riviera:"barhatny-sezon",sweet:"sladko",vinyl:"na-povtore",kadr:"eshche-kadr",svet:"svet",flash:"vspyshka",iris:"oranzhereya",sea:"more-na-dvoih",duet:"in-frame"}[edition];
    const other = edition==="duet" ? "riviera" : "duet";
    await page.goto(edition==="duet" ? "/create" : "/create?theme="+slug);
    await find("[data-create-ready=true]").waitFor();
    await find("[name=partnerOneName]").fill("Александр");
    await find("[name=partnerTwoName]").fill("Валентина");
    await find("[name=weddingDate]").fill(width===395 ? "2031-03-14" : "2031-07-14");
    await find("[name=ceremonyTime]").fill("15:45");
    assert.equal(await find("[type=file], [data-create-style-picker]").count(),0);
    await find("[name=acceptedTerms]").check();
    await page.getByTestId("create-invitation").click();
    await check("design");
    assert.deepEqual(await find("[data-editor-theme]").evaluateAll(nodes=>nodes.map(n=>n.dataset.editorTheme)),["in-frame","more-na-dvoih","oranzhereya","vspyshka","svet","eshche-kadr","na-povtore","sladko","barhatny-sezon","siniy-chas","golubaya-gortenziya","mayskaya-siren","svadebnaya-vecherinka","beloe-tisnenie","alyy-platok"]);
    const checkPrint = async target => {
      await find('[data-editor-theme="'+target+'"][aria-pressed=true] [data-print="'+target+'"]').waitFor({state:"attached"});
      const cards = find("[data-editor-theme]");
      assert.ok(await cards.locator("img").evaluateAll(images=>images.every(img=>
        img.closest("[data-print] [data-invitation-cover]") && img.getAttribute("src")?.startsWith("/invitations/"))));
      if (mobile) assert.equal(await cards.locator('[data-print="'+target+'"] [data-invitation-cover]').count(),1);
      assert.equal(await find("#studio-preview article[data-edition]").count(),0);
    };
    await checkPrint(slug);
    await find('[data-preview-toggle][aria-expanded=false]').first().click();
    await find("#studio-preview article[data-edition="+edition+"]").waitFor({state:"attached"});
    if (edition==="svet") {
      assert.equal(await find("[data-edition=svet] [data-vowly-block=HERO] img").count(),0);
    }
    await find('[data-preview-toggle][aria-expanded=true]').click();
    if (edition==="hydrangea") {
      const sample=await browser.newPage({baseURL:origin.origin,viewport:{width,height:844},reducedMotion:"reduce"});
      await sample.goto("/demo/"+slug+"?cover=plain");
      const cover=sample.locator("article[data-edition=hydrangea] [data-vowly-block=HERO]");
      await cover.waitFor();
      assert.equal(await cover.locator("img").count(),0);
      await sample.getByRole("link",{name:"С фото",exact:true}).click();
      await cover.locator("img").first().waitFor({state:"attached"});
      const shots=sample.locator("[data-composition=mosaic] button");
      assert.ok(await shots.evaluateAll(items=>items.length===3 && items.every(el=>el.clientHeight>40)));
      await sample.close();
    }
    const pick = async target => {
      if (!mobile) return find('[data-editor-theme="'+target+'"]').click();
      const names = await find("[data-editor-theme]").evaluateAll(nodes=>nodes.map(el=>el.dataset.editorTheme));
      const active = find("[data-editor-theme][aria-pressed=true]");
      const current = names.indexOf(await active.getAttribute("data-editor-theme"));
      const n = (names.indexOf(target) - current + names.length) % names.length;
      for (let i=0; i<Math.min(n,names.length-n); i++) {
        await active.press(n > names.length/2 ? "ArrowLeft" : "ArrowRight");
      }
      await find('[data-editor-theme="'+target+'"][aria-pressed=true]').waitFor();
      assert.equal(await find("dialog[open]").count(),0);
    };
    if (width === 320) {
      await find('[data-editor-theme][aria-pressed=true]').tap();
      await page.frameLocator("dialog iframe").locator("[data-edition=duet] [data-vowly-block=HERO] img").first().waitFor({state:"attached"});
      await page.getByRole("button",{name:"Закрыть пример"}).click();
      const touch = await page.context().newCDPSession(page);
      const send = (type,x,y) => touch.send("Input.dispatchTouchEvent", {
        type, touchPoints: x == null ? [] : [{x,y}]
      });
      const swipe = async (dx,dy=0,cancel=false) => {
        await send("touchStart",160,275);
        for (let i=1;i<=5;i++) await send("touchMove",160+dx*i/5,275+dy*i/5);
        await send(cancel ? "touchCancel" : "touchEnd");
      };
      await swipe(8,80);
      await swipe(-88,0,true);
      await swipe(-12);
      await find('[data-editor-theme=in-frame][aria-pressed=true]').waitFor();
      await page.emulateMedia({reducedMotion:"no-preference"});
      const incoming = find('[data-editor-theme=more-na-dvoih]');
      await incoming.evaluate(card => {
        card.parentElement.addEventListener("pointerup", () => {
          window.positions = [];
          function record() {
            const box = card.getBoundingClientRect();
            window.positions.push(box.left + box.width / 2);
            if (window.positions.length < 60) requestAnimationFrame(record);
          }
          record();
        }, {capture:true, once:true});
      });
      await swipe(-105);
      await find('[data-editor-theme=more-na-dvoih][aria-pressed=true]').waitFor();
      await page.waitForFunction(() => window.positions?.length >= 60);
      const positions = await page.evaluate(() => window.positions);
      assert.ok(positions[0] > width / 2 + 20 && Math.abs(positions.at(-1) - width / 2) < 1);
      assert.ok(positions.every((x,i) => !i || x <= positions[i-1] + 1), "The card never bounces back on release");
      assert.ok(positions.some(x => x > width / 2 + 8 && x < positions[0] - 8), "Swipe settles through intermediate positions");
      await page.emulateMedia({reducedMotion:"reduce"});
      assert.equal(await find("dialog[open]").count(),0);
      await find("[data-save-state=saved]").waitFor();
      await page.reload();
      await find('[data-editor-theme=more-na-dvoih][aria-pressed=true]').waitFor();
      await swipe(105);
      await find('[data-editor-theme=in-frame][aria-pressed=true]').waitFor();
      await page.getByRole("button",{name:/Вернуть шаблон/}).click();
      await find('[data-editor-theme=more-na-dvoih][aria-pressed=true]').waitFor();
      await page.setViewportSize({width:844,height:390});
      const farCard = find('[data-offset="2"]');
      const farTheme = await farCard.getAttribute("data-editor-theme");
      await farCard.tap();
      await find('[data-editor-theme="'+farTheme+'"][aria-pressed=true]').waitFor();
      await page.setViewportSize({width,height:844});
      await pick("more-na-dvoih");
    }
    if (width===768 || width===1280) {
      if (mobile) {
        await page.getByRole("button",{name:"Сравнить",exact:true}).click();
        const prev = page.getByRole("button",{name:"Предыдущий шаблон"});
        const names = await find("[data-editor-theme]").evaluateAll(nodes=>nodes.map(el=>el.dataset.editorTheme));
        const steps = (names.indexOf(slug) - names.indexOf("vspyshka") + names.length) % names.length;
        for (let i=0;i<steps;i++) await prev.click();
      } else {
        await page.getByRole("button",{name:"Смотреть шаблон «Вспышка»"}).click();
        await page.frameLocator("dialog iframe").locator("[data-edition=flash] [data-vowly-block=HERO] img").first().waitFor({state:"attached"});
        await page.getByRole("button",{name:"Мои данные",exact:true}).click();
      }
      const fitting = find("dialog [data-edition=flash] [data-vowly-block=HERO]");
      await fitting.waitFor();
      assert.match(await fitting.textContent(), /Александр/i);
      await page.getByRole("button",{name:"Полный пример",exact:true}).click();
      await page.frameLocator("dialog iframe").locator("[data-edition=flash] [data-vowly-block=TIMELINE]").waitFor({state:"attached"});
      await page.getByRole("button",{name:"Предыдущий шаблон"}).click();
      await page.frameLocator("dialog iframe").locator("[data-edition=iris]").waitFor();
      await page.getByRole("button",{name:"Закрыть пример"}).click();
      assert.equal(await find("[data-editor-theme][aria-pressed=true]").getAttribute("data-editor-theme"),slug);
      if (mobile) await find('[data-preview-toggle][aria-expanded=false]').first().click();
      const artboard = find("#studio-preview article[data-edition]");
      const devices = page.getByRole("group",{name:"Устройство предпросмотра"});
      await devices.getByText("Компьютер").click();
      await page.waitForFunction(()=>document.querySelector("#studio-preview article[data-edition]")?.clientWidth>=768);
      if(mobile){
        const scale=()=>artboard.evaluate(el=>el.getBoundingClientRect().width/el.clientWidth);
        assert.ok(await artboard.evaluate(el=>el.getBoundingClientRect().width<=innerWidth+1), "Desktop fits on first open");
        const fit=page.locator("[data-proof-fit]");
        await fit.click();
        assert.ok(await scale()>=.99);
        assert.ok(await artboard.evaluate(el=>{
          const port=el.parentElement;
          port.scrollLeft=port.scrollWidth;
          return (port.clientWidth>=el.clientWidth || port.scrollLeft>0) && document.documentElement.scrollWidth<=innerWidth+1;
        }));
        await fit.click();
        await page.waitForFunction(()=>document.querySelector("#studio-preview article[data-edition]").getBoundingClientRect().width<=innerWidth+1);
      }
      await devices.getByText("Телефон").click();
      if (mobile) assert.ok(await artboard.evaluate(el=>el.clientWidth<=460));
      else await find("#studio-preview [data-print]").waitFor();
      if (mobile) await find('[data-preview-toggle][aria-expanded=true]').click();
    }
    if ([320,768,1280].includes(width)) {
      await pick("vspyshka");
      await find("[data-save-state=saved]").waitFor();
      const sea = find('[data-editor-theme="more-na-dvoih"]');
      if (!mobile) await sea.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
      const anchor = mobile ? find("[data-studio-next]") : sea;
      const before = await anchor.boundingBox();
      await pick("more-na-dvoih");
      await find('[data-editor-theme="more-na-dvoih"][aria-pressed=true]').waitFor();
      await find("[data-save-state=saved]").waitFor();
      assert.ok(Math.abs((await anchor.boundingBox()).y-before.y)<2, "Design picker jumped at "+width);
    }
    if (edition==="sea") {
      assert.equal(await find('[data-editor-theme="more-na-dvoih"] [data-print=more-na-dvoih]').count(),1);
      assert.equal(await find('[data-editor-theme="in-frame"] [data-print=more-na-dvoih]').count(),0);
    }
    const alternate = other==="duet" ? "in-frame" : "barhatny-sezon";
    await pick(alternate);
    await checkPrint(alternate);
    await find("[data-save-state=saved]").waitFor();
    await page.reload();
    await step("design");
    await checkPrint(alternate);
    await pick(slug);
    await checkPrint(slug);
    await find("[data-save-state=saved]").waitFor();
    await step("details");
    assert.equal(await find("[name=ceremonyTime]").inputValue(),"15:45");
    assert.equal(await find("[data-studio-tab]").count(),4);
    const saved = () => find("[data-save-state=saved]").waitFor();
    const next = () => find("[data-studio-next]").click();
    const groom = find("[name=partnerOneName]");
    await groom.fill("Михаил");
    await saved();
    assert.equal(await page.getByRole("button",{name:/^(Отменить|Повторить)$/}).count(),0);
    assert.equal(await groom.inputValue(),"Михаил");
    if (edition==="sea") {
      await groom.fill("Александр");
      await saved();
    }
    await saved();
    await check("details");
    if (edition==="kadr") {
      assert.equal(await find("[data-block-drag=WELCOME]").count(),0);
      assert.equal(await find("[data-block-drag=CALENDAR],[data-block-drag=COUNTDOWN]").count(),2);
      assert.equal(await find("[data-block-drag=GALLERY]").count(),1);
    }
    const programHandle=find("[data-block-drag=TIMELINE]");
    const sectionOrder=()=>find("[data-studio-block]").evaluateAll(nodes=>nodes.map(el=>el.dataset.studioBlock));
    const previous=await sectionOrder();
    if (edition==="kadr" || edition==="hydrangea") {
      assert.deepEqual(previous,["WELCOME","CALENDAR","GALLERY","MAP","TIMELINE","DRESS_CODE","WISHLIST",
        "COORDINATOR","TRANSFER","RSVP","FAQ","COUNTDOWN","FOOTER"]);
      for (const [key,other,arrow] of [["CALENDAR","COUNTDOWN","ArrowDown"],["COUNTDOWN","CALENDAR","ArrowUp"]]) {
        const handle=find("[data-block-drag="+key+"]");
        const toggle=find("[data-block-switch="+key+"]");
        await handle.press(arrow);
        await saved();
        const moved=await sectionOrder();
        assert.notDeepEqual(moved,previous);
        await toggle.click();
        await saved();
        await page.reload();
        await toggle.waitFor();
        assert.deepEqual(await sectionOrder(),moved);
        assert.equal(await toggle.getAttribute("aria-checked"),"false");
        assert.equal(await find("[data-block-switch="+other+"]").getAttribute("aria-checked"),"true");
        await toggle.click();
        await saved();
        await handle.press(arrow==="ArrowDown"?"ArrowUp":"ArrowDown");
        await saved();
        assert.deepEqual(await sectionOrder(),previous);
      }
    }
    await programHandle.press("ArrowDown");
    await saved();
    const reordered=await sectionOrder();
    assert.equal(reordered.indexOf("TIMELINE"),previous.indexOf("TIMELINE")+1);
    const welcome = find("[data-studio-block=WELCOME]");
    await welcome.locator("button[aria-expanded]").click();
    const heading = welcome.locator('[name=heading-WELCOME]');
    await heading.fill("Наши родные!");
    await saved();
    await welcome.getByRole("button",{name:"Вернуть исходный заголовок"}).click();
    assert.equal(await heading.inputValue(),"");
    await heading.fill("Дорогие друзья!");
    await saved();
    if (!mobile) {
      const greeting = await find('[data-edition='+edition+'] [data-vowly-block=WELCOME] h2').first().textContent();
      assert.equal(greeting.replace(/\s+/gu," "),"Дорогие друзья!");
    }
    await welcome.locator("textarea").fill("Ждём вас у озера!");
    await saved();
    const story = "Однажды в июле.\n\nМы встретились на вокзале.";
    const added=edition==="hydrangea" || edition==="blue" || edition==="riviera" || edition==="flash" || edition==="iris";
    const heartArt="/invitations/"+(edition==="iris"?"orangerie":edition)+"/heart."+(edition==="flash"?"svg":"webp");
    if (added) {
      const gallery=find("[data-studio-block=GALLERY]");
      await gallery.locator("button[aria-expanded]").first().click();
      const field=gallery.locator("textarea");
      assert.equal(await field.inputValue(),"");
      await field.fill(story);
      await saved();
      const schedule=find("[data-studio-block=TIMELINE]");
      await schedule.locator("button[aria-expanded]").first().click();
      const picker=schedule.getByRole("button",{name:"Иконка события 1",exact:true});
      await picker.click();
      const heart=schedule.getByRole("button",{name:"Сердце",exact:true});
      assert.equal(await heart.locator("img").getAttribute("src"),heartArt);
      await heart.click();
      await saved();
    }
    await step("design");
    await next();
    await page.getByTestId("cover-photo-input").setInputFiles(edition==="kadr"
      ? ["one","two","three"].map(n=>"public/invitations/kadr/"+n+".webp") : "public/vowly/landing/cover-2027.webp");
    await page.getByText("Обложка сохранена.",{exact:true}).waitFor();
    if (edition==="kadr") {
      const strip = find("[data-cover-crop-frame=strip]");
      const image = strip.locator("img");
      await image.evaluate(el => el.decode());
      assert.equal(await strip.locator("..").locator("input[type=range]").count(), 0);
      await find('[data-crop-zoom-step="1"]').click();
      await strip.press("ArrowRight");
      const crop = await image.getAttribute("style");
      assert.match(crop, /scale\(1\.1\)/);
      await page.getByRole("button",{name:"Кадр 2", exact:true}).click();
      assert.notEqual(await image.getAttribute("style"), crop);
      await page.getByRole("button",{name:"Кадр 1", exact:true}).click();
      assert.equal(await image.getAttribute("style"), crop);
      await find("[data-crop-reset]").click();
      await saved();
    }
    if (edition==="blue") {
      const mode=page.getByRole("button",{name:"Имена на фото",exact:true});
      await mode.click();
      assert.equal(await mode.getAttribute("aria-pressed"),"true");
      await saved();
    }
    if (edition==="hydrangea") await find("[data-cover-crop-frame] [data-lace-window]").first().waitFor();
    if (edition==="riviera") await find("[data-cover-crop-frame] [data-arch-window]").first().waitFor();
    if (edition==="sweet") await find("[data-cover-crop-frame] [data-cake-window]").first().waitFor();
    if (mobile && edition==="sea") await find("[data-cover-crop-frame=mobile] [data-sea-edge]").waitFor();
    await saved();
    if (width===320) {
      await find('[data-design-tab="templates"]').click();
      await checkPrint(slug);
      await find('[data-editor-theme][aria-pressed=true]').tap();
      await find("dialog [data-edition=duet] [data-vowly-block=HERO] img").first().waitFor({state:"attached"});
      assert.equal(await find("dialog iframe").count(),0);
      await page.getByRole("button",{name:"Закрыть пример"}).click();
      await next();
    }
    await next();
    await find('[data-design-tab="music"][aria-selected="true"]').waitFor();
    await next();
    await check("details");
    await welcome.locator("button[aria-expanded]").click();
    assert.equal(await welcome.locator("textarea").inputValue(),"Ждём вас у озера!");
    if (edition === "duet") {
      const gallery = find("[data-studio-block=GALLERY]");
      await gallery.locator("button[aria-expanded]").first().click();
      await gallery.getByRole("button",{name:/Добавить фото в Love Story/}).click();
      await page.getByTestId("gallery-photo-input").setInputFiles([
        "public/invitations/amalfi/look-one.webp", "public/invitations/fields/lake.webp",
      ]);
      await page.getByText("Галерея сохранена.",{exact:true}).waitFor();
      await find('[data-gallery-pan=y]').waitFor();
      await page.getByRole("button",{name:"Выбрать фото 2", exact:true}).click();
      const landscape = find('[data-gallery-pan=x]');
      await landscape.press("ArrowRight");
      await page.getByRole("button",{name:"По центру",exact:true}).click();
      const position = image => image.evaluate(el=>getComputedStyle(el).objectPosition);
      assert.equal(await position(landscape.locator("img")), "50% 50%");
      await landscape.press("ArrowLeft");
      await saved();
      await page.reload();
      await find('[data-gallery-pan=y]').waitFor();
      await page.getByRole("button",{name:"Выбрать фото 2", exact:true}).click();
      await landscape.waitFor();
      assert.equal(await position(landscape.locator("img")), "55% 50%");
      await find("[data-preview-toggle]").first().click();
      await page.waitForFunction(()=>document.querySelector(".love-story-track")?.scrollLeft > 100);
      assert.equal(await position(find("[data-story-frame]").nth(1)), "55% 50%");
      await find("[data-preview-toggle][aria-expanded=true]").click();
      await step("details");
    }
    await next();
    await check("guests");
    await page.waitForURL(/tab=guests/);
    await find("#guest-add button[type=submit]:enabled").waitFor();
    await page.getByLabel("Имя гостя",{exact:true}).fill("Иван");
    await find("#guest-add button[type=submit]").click();
    await find("[data-guest-copy-link]").waitFor();
    await next();
    await check("publish");
    if (width === 320) {
      await step("details");
      const content = "**/api/wedding-sites/*/content";
      await page.route(content,route=>route.fulfill({status:503,json:{error:"Тестовый сбой"}}));
      await groom.fill("Михаил-Александр");
      await find("[data-save-state=error]").waitFor({state:"attached"});
      await step("publish");
      assert.ok(await page.getByTestId("publication-submit").isDisabled());
      await page.unroute(content);
      await find('[role=alert] button').click();
      await saved();
      assert.ok(await page.getByTestId("publication-submit").isEnabled());
    }
    await page.reload();
    await check("publish");
    await page.getByTestId("publication-submit").click();
    const publicLink = await find(".publish-result > a").first().getAttribute("href");
    const guest = await browser.newPage({baseURL:origin.origin,viewport:{width,height:844}});
    assert.equal(new URL(publicLink,origin).origin,origin.origin);
    await guest.route("**/*",route=>new URL(route.request().url()).origin===origin.origin ? route.continue() : route.abort());
    await guest.goto(publicLink);
    const guestGreeting = await guest.locator('[data-edition='+edition+'] [data-vowly-block=WELCOME] h2').first().textContent();
    assert.equal(guestGreeting.replace(/\s+/gu," "),"Дорогие друзья!");
    const invitation=guest.locator("article[data-edition="+edition+"]").first();
    await guest.evaluate(()=>document.fonts.ready);
    if (width < 480 && ["sweet","vinyl","party","svet"].includes(edition)) {
      const strip = invitation.locator('[data-vowly-block=HERO] [data-layer=strip]:visible').first();
      assert.ok(await strip.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        const width = el.closest("[data-vowly-block]").clientWidth;
        return bounds.width >= width * .8 && bounds.height >= width * .8;
      }), edition+" gives the couple a full-size portrait, not a decorative inset");
    }
    const rows=await invitation.evaluate(el=>{
      const width=el.clientWidth;
      return [...el.querySelectorAll("[data-vowly-block]")].map(block=>{
        let top=0;
        for(let node=block;node;node=node.offsetParent) top+=node.offsetTop;
        return {code:block.dataset.vowlyBlock,top,bottom:top+block.offsetHeight,full:Math.abs(block.offsetWidth-width)<=2};
      });
    });
    const visible=rows.map(row=>row.code).filter(code=>reordered.includes(code));
    assert.deepEqual(visible,reordered.filter(code=>visible.includes(code)),edition+" honours the saved order");
    assert.deepEqual(rows.slice(0,2).map(row=>row.code),["HERO","WELCOME"]);
    assert.ok(rows.every((row,i)=>row.full && (!i || row.top>=rows[i-1].bottom-2)),
      edition+" sections need individual full rows at "+width+": "+JSON.stringify(rows));
    const countdown=invitation.locator("[data-vowly-block=COUNTDOWN]");
    const calendar=invitation.locator("[data-vowly-block=CALENDAR]");
    assert.equal(await calendar.locator("[aria-current=date]").textContent(),"14");
    await countdown.locator("[role=timer]").waitFor();
    assert.equal(await countdown.locator("[role=timer] span").count(),4);
    assert.equal(await countdown.locator("table").count(),0);
    assert.equal(await calendar.locator("[role=timer]").count(),0);
    const order=await invitation.locator("[data-vowly-block]").evaluateAll(nodes=>nodes.map(el=>el.dataset.vowlyBlock));
    assert.ok(order.indexOf("CALENDAR") < order.indexOf("COUNTDOWN"),edition+" at "+width);
    if (edition==="sea") {
      const edge=guest.locator("[data-sea-edge]").first();
      assert.equal(await edge.isVisible(),mobile);
      if (mobile) assert.ok(await edge.evaluate(async img=>{await img.decode();return img.clientWidth>310 && Math.abs(img.clientHeight-img.clientWidth*1300/1980)<2}));
      const sea=guest.locator('[data-edition=sea][data-pier]').first();
      assert.equal(await sea.locator("footer h2").textContent(),"До встречи!");
      assert.equal(await sea.locator("h1").innerText(),"Александр\nи\nВалентина");
      for (const w of mobile ? [320,360,375,390,393,402,412,414,428,430,440,759] : [760,768,820,1024,1280,1366,1440,1920]) {
        await guest.setViewportSize({width:w,height:844});
        await checkSeaNames(sea,w);
      }
      await guest.setViewportSize({width,height:844});
      const labels=sea.locator('[role=timer] span');
      await labels.first().waitFor();
      // Keep each caption inside the fabric, above the chevrons.
      assert.ok(await labels.evaluateAll(nodes=>nodes.length===4 && nodes.every(label=>{
        const flag=label.parentElement.getBoundingClientRect();
        const box=label.getBoundingClientRect();
        return box.left>=flag.left && box.right<=flag.right && box.bottom<=flag.top+flag.height*.72;
      })),width+" countdown captions clear the flag artwork");
    }
    if (added) {
      const paper=guest.locator("[data-edition="+edition+"]").first();
      assert.equal(await paper.locator("[data-story]").textContent(),story);
      assert.equal(await paper.locator("[data-vowly-block=TIMELINE] li img").first().getAttribute("src"),heartArt);
      assert.deepEqual((await paper.locator("h1").innerText()).toLocaleLowerCase("ru").split("\n"),["михаил","и","валентина"]);
      assert.equal(await paper.locator("h1").isVisible(),true);
      assert.equal(await paper.locator("table th").count(),7);
      assert.equal(await paper.locator("footer h2").textContent(),"До встречи!");
      const labels=paper.locator("[role=timer] span");
      await labels.first().waitFor();
      assert.ok(await labels.evaluateAll(nodes=>nodes.length===4 && nodes.every(label=>
        label.scrollWidth<=label.parentElement.clientWidth && label.offsetHeight>0)));
    }
    if (edition==="kadr") {
      const hero=guest.locator("[data-edition=kadr] [data-vowly-block=HERO]");
      assert.equal(await hero.locator("img").count(),3);
      assert.equal(await hero.locator("time").textContent(),"14.07.31");
      assert.equal(await guest.getByText(/В календарь/i).count(),0);
    }
    if (edition==="svet") {
      const paper=guest.locator("[data-edition=svet]");
      await guest.evaluate(()=>document.fonts.ready);
      assert.equal(await paper.locator("[aria-current=date]").textContent(),"14");
      assert.ok(await paper.locator("[aria-current=date]").evaluate(cell=>{
        const ring=getComputedStyle(cell,"::before");
        const size=parseFloat(ring.height);
        return ring.backgroundImage.includes("ring.webp") && ring.maskImage!=="none"
          && Math.abs(parseFloat(ring.width)-size)<1 && Math.abs(cell.clientHeight-size)<1
          && getComputedStyle(cell).maskImage==="none";
      }),width+" calendar ring must stay square and leave the day unmasked");
      assert.equal(await paper.locator("[role=timer] strong").count(),4);
      assert.ok(await paper.locator("[data-vowly-block=TIMELINE] time").evaluateAll(times=>
        times.length>0 && times.every(el=>{
          const range=document.createRange();
          range.selectNodeContents(el);
          return range.getClientRects().length===1 && el.scrollWidth<=el.clientWidth+1;
        })),width+" program times must stay on one line");
      const glass=paper.locator("[data-vowly-block=DRESS_CODE]");
      assert.ok(await glass.locator("feComponentTransfer").count()>=3);
      assert.doesNotMatch(await glass.innerText(),/#[0-9a-f]{6}/i);
    }
    if (edition==="sweet") {
      const scene=guest.locator("[data-edition=sweet] [data-vowly-block=CALENDAR]").first();
      assert.equal(await scene.locator("tbody tr").count(),width===395 ? 6 : 5);
      const heart=scene.locator("td[aria-current=date]");
      assert.equal(await heart.textContent(),"14");
      assert.match(await heart.evaluate(el=>getComputedStyle(el,"::before").backgroundImage),/cherry-heart\.webp/);
      assert.ok(await countdown.locator("[role=timer]").evaluate(timer=>{
        const rect=timer.getBoundingClientRect(), pastries=timer.querySelectorAll("strong");
        return getComputedStyle(timer).backgroundImage.includes("tray.webp") && pastries.length===4 &&
          [...pastries].every((n,i)=>{
            const box=n.getBoundingClientRect();
            const x=(box.left+box.width/2-rect.left)/rect.width;
            const y=(box.top+box.height/2-rect.top)/rect.width;
            return getComputedStyle(n).backgroundImage.includes("petit.webp") &&
              Math.abs(x-(.1925+i*.205))<.01 && Math.abs(y-.19625)<.01 && n.scrollWidth<=n.clientWidth+1;
          });
      }),width+" timer values stay on the four pastries");
    }
    if (edition==="hydrangea") {
      const letter = guest.locator("article[data-edition=hydrangea]").first();
      await guest.evaluate(()=>document.fonts.ready);
      assert.equal(await letter.locator("[aria-current=date]").textContent(),"14");
      assert.equal(await letter.locator("[data-vowly-block=COUNTDOWN] [role=timer] strong").count(),4);
      assert.ok(await letter.locator("h1>span").evaluateAll(groups=>
        groups.length===1 && groups.every(group=>group.children.length===3 && group.children[1].textContent==="и"
          && [...group.children].every(line=>line.scrollWidth<=group.clientWidth+1 && getComputedStyle(line).whiteSpace==="nowrap"))));
    }
    if (edition==="blue") {
      const blue=guest.locator("[data-edition=blue]").first();
      await guest.evaluate(()=>document.fonts.ready);
      assert.doesNotMatch(await blue.locator("h1").first().locator("..").innerText(),/Мы женимся/i);
      assert.match(await blue.locator("footer").evaluate(el=>getComputedStyle(el).backgroundImage),/print(-portrait)?\.webp/);
      const selectedDay=blue.locator("[aria-current=date]");
      assert.equal(await selectedDay.textContent(),"14");
      assert.ok(await selectedDay.evaluate(cell=>{
        const ring=getComputedStyle(cell,"::before");
        const x=parseFloat(ring.marginLeft)+parseFloat(ring.width)/2;
        const y=parseFloat(ring.marginTop)+parseFloat(ring.height)/2;
        return Math.abs(x-cell.clientWidth/2)<1 && Math.abs(y-cell.clientHeight/2)<1;
      }),"The date marker stays centred at "+width);
      assert.ok(await blue.locator("h1>span").evaluateAll(groups=>
        groups.length===1 && groups.every(group=>group.children.length===3 && group.children[1].textContent==="и"
          && [...group.children].every(line=>line.scrollWidth<=group.clientWidth+1 && getComputedStyle(line).whiteSpace==="nowrap"))));
      assert.ok(await blue.locator("[data-narrow][data-wide]").evaluate(el=>[el.dataset.narrow,el.dataset.wide].includes("over")));
    }
    if (edition==="riviera") {
      const paper=guest.locator("[data-edition=riviera]").first();
      const shore=paper.locator("[data-vowly-block=DRESS_CODE] > div").first();
      assert.ok(await shore.evaluate(el=>{
        const layers=["::before","::after"].map(p=>getComputedStyle(el,p));
        return layers.every(layer=>layer.backgroundImage.includes("sand.webp")
          && layer.backgroundSize==="100% auto" && Math.abs(parseFloat(layer.height)-el.clientWidth)<2);
      }),width+" surf and glasses keep the original square scale independently of the dress code height");
      await guest.evaluate(()=>document.fonts.ready);
      assert.equal(await paper.locator("[aria-current=date]").textContent(),"14");
      assert.ok(await paper.locator("h1>span").evaluateAll(groups=>
        groups.length===1 && groups.every(group=>group.children.length===3 && group.children[1].textContent==="и"
          && [...group.children].every(line=>line.scrollWidth<=group.clientWidth+1 && getComputedStyle(line).whiteSpace==="nowrap"))),
      width+" names fit on separate lines on the cover and at the end");
      assert.ok(await paper.locator("[role=timer] strong").evaluateAll(digits=>digits.length===4 && digits.every(el=>{
        const box=el.getBoundingClientRect(), tag=el.parentElement.getBoundingClientRect();
        return box.width>0 && box.left>=tag.left-1 && box.right<=tag.right+1 && box.top>=tag.top && box.bottom<=tag.bottom;
      })),width+" countdown values stay inside the key tags");
    }
    if (edition==="sea") {
      assert.equal(await guest.locator("[data-vowly-block=HERO] time").count(),0);
      assert.equal(await guest.locator('[aria-current="date"]').textContent(),"14");
      assert.equal(await guest.locator('[data-vowly-block=HERO] img[src*="/invitations/'+edition+'/cover"]').count(),0);
    }
    assert.ok(await guest.locator('[data-vowly-block=HERO] img').first().evaluate(async img=>{await img.decode();return img.naturalWidth>0}));
    if (added) {
      await step("details");
      const gallery=find("[data-studio-block=GALLERY]");
      await gallery.locator("button[aria-expanded]").first().click();
      assert.equal(await gallery.locator("textarea").inputValue(),story);
      await gallery.locator("textarea").fill("");
      await saved();
      await guest.reload();
      await guest.locator("[data-edition="+edition+"] h1").first().waitFor();
      assert.equal(await guest.locator("[data-vowly-block=GALLERY]").count(),0);
      await step("publish");
    }
    await guest.close();
    await find(".publish-result > a").waitFor();
    await step("details");
    const savedName = width === 320 ? "Михаил-Александр" : edition === "sea" ? "Александр" : "Михаил";
    assert.equal(await groom.inputValue(), savedName);
    assert.equal(await page.locator("[data-studio-tab] span[aria-hidden]").count(),0);
    await page.close();
    console.log("PASS",width,edition,"four tabs, direct navigation, guest, persistence, publish");
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
