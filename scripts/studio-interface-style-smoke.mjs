import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Run against a disposable test database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args:["--no-sandbox"] });
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots,{recursive:true});

async function layout(page, panel, name, linen) {
  await page.evaluate(() => document.fonts.ready);
  const metrics = await panel.evaluate(node => {
    const rect = node.getBoundingClientRect();
    const substantial = [...node.querySelectorAll("h1,h2,input:not([type=hidden],[type=file],[type=checkbox],[type=radio]),select,textarea")]
      .filter(el => el.getClientRects().length && !el.closest('[role="dialog"]'))
      .filter(el => !(el.tagName === "H1" && el.offsetWidth === 1 && getComputedStyle(el).clipPath === "inset(50%)"));
    return {
      canvas: getComputedStyle(node).backgroundColor,
      noOverflow: node.scrollWidth <= node.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1,
      fits: substantial.every(el => {
        const bounds = el.getBoundingClientRect();
        // Keep real inputs and titles on the editor side of the gutter.
        return bounds.left >= rect.left - 1 && bounds.right <= rect.right + 1
          && (el.tagName !== "H1" || parseFloat(getComputedStyle(el).fontSize) >= 26);
      }),
    };
  });
  assert.equal(metrics.canvas, linen, name + " shares the linen work surface");
  assert.ok(metrics.noOverflow && metrics.fits, name + " fits: " + JSON.stringify(metrics));
  if (shots) await page.screenshot({path:shots + "/" + name + ".png"});
}

try {
  for (const width of [320,390,1024,1440]) {
    const touch = width < 880;
    const page = await browser.newPage({ baseURL:origin.origin, locale:"ru-RU", viewport:{width,height:844},
      isMobile:touch, hasTouch:touch, reducedMotion:"reduce" });
    const errors = [];
    page.on("pageerror",error => errors.push(error.message));
    await page.route("**/*",route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent","accepted"));
    await page.goto("/create?theme=in-frame");
    await page.locator('[data-create-ready="true"]').waitFor();
    await page.getByLabel("Имя жениха",{exact:true}).fill("Александр");
    await page.getByLabel("Имя невесты",{exact:true}).fill("София");
    await page.locator('[name="weddingDate"]').fill("2031-09-14");
    await page.locator('[name="acceptedTerms"]').check();
    await page.getByTestId("create-invitation").click();
    await page.waitForURL(/\/builder\//);
    const panel = page.locator("[data-studio-page]");
    await panel.waitFor();
    const linen = await panel.evaluate(node => getComputedStyle(node).backgroundColor);
    await layout(page, panel, width+"-content", linen);
    const project = page.locator("[data-studio-project-name]");
    const projects = page.getByRole("link", { name: "Мои приглашения", exact: true });
    const preview = page.locator("[data-preview-toggle]");
    const title = await project.boundingBox();
    const folder = await projects.boundingBox();
    const action = await preview.boundingBox();
    assert.ok(await project.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1),
      width+" project name should not be clipped");
    assert.ok(title && folder && action && title.x + title.width <= folder.x &&
      folder.x + folder.width <= action.x && action.x + action.width <= width,
      width+" project name, folder and preview should not overlap");
    assert.ok(folder.height >= 44 && action.height >= 44, width+" header touch targets");
    const go = code => page.locator('[data-studio-tab="' + code + '"]').click();
    const print = panel.getByRole("button", { name: "Увеличить пример", exact: true });
    assert.equal(await print.isVisible(), touch);
    if (touch) {
      await print.click();
      const sample = page.getByRole("dialog", { name: "Пример обложки" });
      await sample.waitFor();
      assert.match(await sample.innerText(), /Александр/);
      await sample.getByRole("button", { name: "Добавить своё фото" }).click();
      await page.getByTestId("cover-photo-input").waitFor({ state: "attached" });
      await page.locator('[data-design-tab="templates"]').click();
    }
    await go("design");
    const available = await page.locator("[data-design-tab]").evaluateAll(nodes => nodes.map(node => node.dataset.designTab));
    for (const id of available) {
      await page.locator('[data-design-tab="' + id + '"]').click();
      await page.locator('[data-design-panel="' + id + '"]').waitFor();
      await layout(page, panel, width+"-design-"+id, linen);
    }
    await go("guests");
    const guestNav = page.getByRole("navigation",{name:"Разделы гостей"});
    assert.equal(await guestNav.locator("[aria-current]").textContent(),"Добавить");
    await panel.getByLabel("Имя гостя", { exact:true }).fill("Анна");
    await panel.getByRole("radio", { name:"Пара" }).check();
    await panel.getByLabel("Имя второго гостя", { exact:true }).fill("Лев");
    await panel.getByText("Анна & Лев", { exact:true }).waitFor();
    await panel.getByRole("radio", { name:"Один гость" }).check();
    assert.equal(await panel.getByText("Анна & Лев", { exact:true }).count(),0);
    for (const label of ["Добавить","Список","Анкета","Команда"]) {
      const button = guestNav.getByRole("button",{name:label,exact:true});
      await button.click();
      await page.locator("#" + await button.getAttribute("aria-controls")).waitFor();
      await layout(page, panel, width+"-guests-"+label, linen);
    }
    await go("publish");
    // Match the style check to a stable draft; API state and live QR are
    // exercised in studio-publication-flow-smoke.mjs.
    await page.locator('[data-publication-stage="draft"]').waitFor();
    assert.equal(await panel.locator("details").count(),0);
    await layout(page, panel, width+"-publish", linen);
    await go("content");
    await panel.getByRole("button",{name:"После свадьбы",exact:true}).click();
    await page.locator('[data-studio-page="after"]').waitFor();
    await layout(page, panel, width+"-after", linen);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS",width,"design sub-tabs, guests, publication and secondary tools fit the studio");
  }
} finally { await browser.close(); }
