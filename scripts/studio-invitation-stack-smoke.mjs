import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(["localhost", "127.0.0.1"].includes(origin.hostname));
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args: ["--no-sandbox","--disable-dev-shm-usage"] });
const slugs = ["porcelain","in-frame","garden-plan","citrus-villa","red-window","lacquer-roses","silver-frost","linen-vow"];
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});
try {
  const page = await browser.newPage({ reducedMotion:"reduce" });
  await page.route("**/*",route => new URL(route.request().url()).origin === origin.origin && ["GET","HEAD"].includes(route.request().method()) ? route.continue() : route.abort());
  for (const slug of slugs) {
    await page.goto(new URL("/demo/" + slug, origin).href);
    const invitation = page.locator('[data-invitation-ready="true"]');
    await invitation.waitFor();
    let mobileOrder;
    for (const width of [390, 1050, 1440]) {
      await page.setViewportSize({width,height:900});
      const result = await invitation.evaluate(el => {
        const welcome = el.querySelector('[data-vowly-block="WELCOME"]');
        const date = welcome.querySelector("[data-invitation-date]");
        const below = (a,b) => b.getBoundingClientRect().top >= a.getBoundingClientRect().bottom - 2;
        const center = n => {const a=n.getBoundingClientRect();return a.left+a.width/2;};
        const chapters = [...el.querySelectorAll(".wedding-sortable-blocks > [data-vowly-block]:not([hidden])")];
        const positions = chapters.every((item,i)=>i === 0 || below(chapters[i-1],item));
        const grouped = ["TIMELINE","DRESS_CODE","COUNTDOWN"].map(id => {
          const section = chapters.find(n=>n.dataset.vowlyBlock===id);
          const title = section?.querySelector("h2");
          const body = section?.querySelector(".timeline-row,.dress-moodboard,[data-countdown-style],ol,.preview-palette");
          return !title || !body || below(title,body);
        });
        return { order: chapters.map(n=>n.dataset.vowlyBlock), welcome: Boolean(date && below(welcome.firstElementChild,date)),
          centering: date && Math.abs(center(welcome)-center(date))<2, positions, grouped,
          noOverflow: document.documentElement.scrollWidth <= innerWidth+1,
          noHyphens: getComputedStyle(welcome.querySelector("h2")).hyphens === "none" };
      });
      if (width === 390) mobileOrder = result.order;
      assert.deepEqual(result.order,mobileOrder,slug + " chapter order");
      assert.ok(result.welcome && result.centering && result.positions && result.grouped.every(Boolean) && result.noOverflow,
        slug + " " + width + " " + JSON.stringify(result));
      if (width >= 1050) assert.ok(result.noHyphens, slug + " welcome heading hyphenation");
      if (shots && slug === "porcelain") await invitation.locator('[data-vowly-block="WELCOME"]').screenshot({path:shots+"/porcelain-"+width+".png"});
    }
    console.log("PASS", slug, "welcome → calendar, centered date, stable chapter order, no side-by-side chapter content");
  }
  if (process.env.VOWLY_DISPOSABLE_DB === "1") {
    const owner = await browser.newPage({ viewport:{width:1440,height:900}, reducedMotion:"reduce" });
    await owner.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
    await owner.route("**/*",route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
    await owner.goto(new URL("/create?theme=porcelain",origin).href);
    await owner.locator('[data-create-ready="true"]').waitFor();
    await owner.locator('input[name="partnerOneName"]').fill("Софья");
    await owner.locator('input[name="partnerTwoName"]').fill("Георгий");
    await owner.locator('input[name="weddingDate"]').fill("2031-07-14");
    await owner.locator('input[name="acceptedTerms"]').check();
    await owner.getByTestId("create-invitation").click();
    await owner.waitForURL(/\/builder\//);
    await owner.locator('[data-preview-toggle]').click();
    await owner.locator('[data-vowly-studio][data-full="true"]').waitFor();
    const canvas = owner.locator("#studio-preview");
    const welcome = canvas.locator('[data-vowly-block="WELCOME"]');
    for (const [device, wide] of [["Телефон","false"], ["Компьютер","true"]]) {
      await canvas.getByRole("button",{name:device,exact:true}).click();
      assert.equal(await canvas.getAttribute("data-wide"),wide);
      assert.ok(await welcome.evaluate(el => el.querySelector("[data-invitation-date]").getBoundingClientRect().top
        >= el.firstElementChild.getBoundingClientRect().bottom - 2), device + " preview needs greeting before calendar");
    }
    await owner.close();
    console.log("PASS porcelain builder: phone and computer preview both stack greeting and calendar");
  }
} finally { await browser.close(); }
