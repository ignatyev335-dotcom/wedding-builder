import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

// Use a local production build with a disposable, migrated PostgreSQL instance.
// Playwright normally hides scrollbars, which would mask this regression.
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)
  && origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Only run against a disposable loopback database");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({
  executablePath: process.env.VOWLY_CHROMIUM_PATH,
  ignoreDefaultArgs: ["--hide-scrollbars"],
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const errors = [];

async function start(width, touch) {
  const page = await browser.newPage({ baseURL: origin.origin, locale: "ru-RU", reducedMotion: "reduce",
    viewport: { width, height: 844 }, hasTouch: touch, isMobile: touch, serviceWorkers: "block" });
  page.setDefaultTimeout(45000);
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  await page.goto("/create?theme=in-frame");
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.getByLabel("Имя жениха", { exact: true }).fill("Глеб");
  await page.getByLabel("Имя невесты", { exact: true }).fill("Мила");
  await page.locator('[name="weddingDate"]').fill((new Date().getFullYear() + 2) + "-07-15");
  await page.locator('[name="acceptedTerms"]').check();
  const created = page.waitForResponse(r => r.url().endsWith("/api/wedding-sites") && r.request().method() === "POST");
  await page.getByTestId("create-invitation").click();
  assert.equal((await created).status(), 201);
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const frame = page => page.locator("#studio-preview");
const paper = page => frame(page).getByRole("region", { name: "Прокрутить приглашение" });
const toggle = page => page.locator("[data-preview-toggle]");
const panel = page => page.locator("[data-studio-page]");

async function settled(page) {
  // ResizeObserver, the scroll listener and the chapter target each use a frame.
  await page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise(resolve => requestAnimationFrame(resolve));
  });
}

async function layout(page, name, mode = "mobile") {
  await frame(page).locator('[data-photo-composer][data-composer-device="' + mode + '"]').waitFor();
  await settled(page);
  const audit = await frame(page).evaluate(el => {
    const view = el.querySelector('[aria-label="Прокрутить приглашение"]');
    const bar = el.querySelector("[data-preview-toolbar]");
    const buttons = Array.from(bar?.querySelectorAll("button") ?? []).map(item => item.getBoundingClientRect())
      .filter(rect => rect.width > 0).sort((a, b) => a.left - b.left);
    return {
      fits: [el, bar, view, document.documentElement].filter(Boolean).every(node => node.scrollWidth <= node.clientWidth + 1),
      spaced: buttons.every((rect, i) => rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0
        && rect.bottom <= innerHeight && (!i || buttons[i-1].right <= rect.left + 1)),
      scrolls: (matchMedia("(max-width: 879px) and (pointer: coarse)").matches
        ? document.documentElement.scrollHeight > innerHeight && getComputedStyle(view).overflowY === "visible"
        : view.scrollHeight > view.clientHeight) && view.tabIndex === 0,
    };
  });
  assert.deepEqual(audit, { fits: true, spaced: true, scrolls: true }, name);
  if (shots) await page.screenshot({ path: shots + "/" + name + ".png" });
}

async function scrollbar(node, touch) {
  const metrics = await node.evaluate(el => ({
    gap: el.offsetWidth - el.clientWidth,
    width: getComputedStyle(el, "::-webkit-scrollbar").width,
    arrows: getComputedStyle(el, "::-webkit-scrollbar-button").display,
    overflow: getComputedStyle(el).overflowY,
    scrollbarWidth: getComputedStyle(el).scrollbarWidth,
    isPreview: el.getAttribute("aria-label") === "Прокрутить приглашение",
  }));
  if (touch) {
    assert.equal(metrics.overflow, "visible", "Touch uses the document, not a nested scroller");
    assert.equal(metrics.gap, 0, "No permanent gutter on a touch screen");
  } else {
    assert.match(metrics.overflow, /auto|scroll/);
    if (metrics.isPreview) {
      assert.equal(metrics.scrollbarWidth, "none", "The invitation scrollbar track stays hidden, not the scroll");
      assert.ok(metrics.gap <= 1, "The native scrollbar should not take a second strip of space");
    }
  }
}

async function readingPosition(page, expected) {
  await settled(page);
  const fraction = await paper(page).evaluate(el => {
    const welcome = el.querySelector('[data-vowly-block="WELCOME"]').getBoundingClientRect();
    return (el.getBoundingClientRect().top - welcome.top) / welcome.height;
  });
  assert.ok(Math.abs(fraction - expected) < .04, "Reading position moved: " + expected + " → " + fraction);
}

async function desktop(page) {
  await layout(page, "1440-cover");
  await scrollbar(panel(page), false);
  await scrollbar(paper(page), false);
  const view = paper(page);
  const normalWidth = (await view.boundingBox()).width;
  assert.ok(normalWidth >= 450 && normalWidth < 500, "The phone proof is wider on desktop");
  // Drag the actual thumb on classic-scrollbar systems; overlay systems have no gutter.
  const box = await view.boundingBox();
  if (await view.evaluate(el => el.offsetWidth > el.clientWidth)) {
    await page.mouse.move(box.x + box.width - 2, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 2, box.y + 94, { steps: 8 });
    await page.mouse.up();
    await settled(page);
    assert.ok(await view.evaluate(el => el.scrollTop > 30), "Dragging the native scrollbar works");
  }
  await view.focus();
  await page.keyboard.press("Home");
  await page.waitForFunction(() => document.activeElement.scrollTop === 0);
  await page.keyboard.press("PageDown");
  await page.waitForFunction(() => document.activeElement.scrollTop > 540);
  await view.hover();
  await page.mouse.wheel(0, 420);
  await page.waitForFunction(() => document.querySelector('#studio-preview [role="region"]').scrollTop > 800);
  assert.equal(await panel(page).evaluate(el => el.scrollTop), 0);
  // Keep the relative point in the invitation, not an absolute scrollTop from a different layout.
  await view.evaluate(el => {
    const rect = el.querySelector('[data-vowly-block="WELCOME"]').getBoundingClientRect();
    el.scrollTop += rect.top - el.getBoundingClientRect().top + rect.height * .44;
  });
  await readingPosition(page, .44);
  await toggle(page).click();
  await layout(page, "1440-expanded");
  assert.equal(await panel(page).isVisible(), false);
  assert.ok(await frame(page).getByRole("button",{name:"К правкам",exact:true}).isVisible());
  await readingPosition(page, .44);
  await page.keyboard.press("Escape");
  await readingPosition(page, .44);
  assert.ok(await toggle(page).evaluate(el => document.activeElement === el));
  for (const width of [880, 1024, 1240, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await layout(page, width + "-compact");
  }
}

async function projectNavigation(page) {
  const builder = new URL(page.url());
  const projects = page.getByRole("link", { name: "Личный кабинет", exact: true });
  const title = page.locator("[data-studio-project-name]");
  for (const width of [320, 390, 880, 1121, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert.match(await title.textContent(), /пара\s+зовёт/);
    assert.equal(await title.getAttribute("title"), "Глеб и Мила");
    assert.equal(await page.getByRole("link", { name: "Личный кабинет", exact: true }).count(), 0);
    const exit = await projects.boundingBox();
    const preview = await toggle(page).boundingBox();
    const identity = await title.boundingBox();
    assert.ok(exit && preview && identity && identity.width >= 70 && exit.height >= 44 && preview.height >= 44, "Distinct named controls remain finger-sized");
    assert.ok(identity.x + identity.width <= exit.x && exit.x + exit.width <= preview.x + 1
      && preview.x + preview.width <= width, "Project title, exit and preview do not overlap at " + width);
    if (shots) await page.screenshot({ path: shots + "/project-navigation-" + width + ".png" });
    if (width >= 880) {
      const tabs = await page.getByRole("navigation", { name: "Редактор приглашения" }).boundingBox();
      assert.ok(tabs.x >= identity.x + identity.width && tabs.x + tabs.width <= exit.x + 1
        && tabs.height <= 75 && preview.y < 20, "Desktop top bar holds a single row at " + width
          + ": " + JSON.stringify({ identity, tabs, exit, preview }));
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await toggle(page).tap();
  const back = page.getByRole("button", { name: "К правкам", exact: true });
  await back.waitFor();
  assert.equal(await projects.count(), 0, "No project exit in the preview");
  await back.tap();
  await projects.waitFor();
  assert.equal(new URL(page.url()).pathname, builder.pathname);
  await page.locator('[data-studio-tab="guests"]').tap();
  await back.waitFor();
  assert.equal(await projects.count(), 0, "No competing exit in guest settings");
  await back.tap();
  await projects.waitFor();
  assert.equal(new URL(page.url()).pathname, builder.pathname);
  const id = builder.pathname.split("/").at(-1);
  const api = "/api/wedding-sites/" + id;
  const text = "До встречи под старой липой, дорогие друзья!";
  const welcome = page.getByLabel("Обращение к гостям");
  if (!(await welcome.isVisible())) await page.locator('[data-studio-block="WELCOME"] button[aria-expanded]').tap();
  const contentRoute = "**" + api + "/content";
  let release;
  let entered;
  const inFlight = new Promise(resolve => { entered = resolve; });
  const held = new Promise(resolve => { release = resolve; });
  await page.route(contentRoute, async route => {
    if (route.request().method() !== "PATCH") return route.continue();
    entered();
    await held;
    await route.continue().catch(() => undefined);
  });
  try {
    await welcome.fill(text);
    await projects.tap();
    await Promise.race([inFlight, page.waitForURL(/\/dashboard/).then(() => assert.fail("Navigated away before saving"))]);
    assert.equal(new URL(page.url()).pathname, builder.pathname, "Stay in the editor until the pending changes are acknowledged");
    release();
    await page.waitForURL(/\/dashboard\?project=/);
  } finally {
    release();
    await page.unroute(contentRoute);
  }
  assert.equal(new URL(page.url()).searchParams.get("project"), id);
  await page.locator('[data-account-overview="' + id + '"]').waitFor();
  const saved = await page.request.get(api);
  assert.equal(saved.status(), 200);
  assert.equal((await saved.json()).invitationText, text);
}

async function nativeSwipeEdges(page) {
  const cdp = await page.context().newCDPSession(page);
  const metrics = () => page.evaluate(() => {
    const root = document.scrollingElement;
    const bar = document.querySelector("[data-studio-topbar]");
    return {
      policy: getComputedStyle(root).overscrollBehaviorY,
      position: window.scrollY, max: root.scrollHeight - root.clientHeight,
      bar: bar.getBoundingClientRect().top,
    };
  });
  async function swipe(towardEnd) {
    const marks = towardEnd ? [650, 552, 421, 318, 221] : [221, 318, 421, 552, 650];
    const send = (type, y) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: type === "touchEnd" ? [] : [{ x: 185, y }],
    });
    await send("touchStart", marks[0]);
    for (const point of marks.slice(1)) {
      await send("touchMove", point);
      await page.waitForTimeout(20);
    }
    await send("touchEnd");
  }
  async function check(edge, surface) {
    await page.evaluate(edge => {
      const root = document.scrollingElement;
      window.scrollTo({ top: edge ? root.scrollHeight - root.clientHeight - 80 : 80, behavior: "instant" });
    }, edge);
    await settled(page);
    const start = await metrics();
    assert.equal(start.policy, "none", surface + " must disable the viewport bounce, not its native scrolling");
    assert.ok(start.position > 0 && start.position < start.max, surface + " must still scroll as a document");
    await swipe(edge);
    await page.waitForFunction(edge => edge
      ? Math.abs(window.scrollY - (document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight)) < 2
      : Math.abs(window.scrollY) < 2, edge);
    const end = await metrics();
    await page.waitForTimeout(300);
    assert.deepEqual(await metrics(), end, "Scroll settles without a second movement at " + surface + " edge");
    assert.ok(Math.abs(end.bar) < 2, "Sticky top bar stays in place at " + surface + " edge");
    assert.equal(await (surface === "editor" ? panel(page) : paper(page)).evaluate(el => el.scrollTop), 0);
  }
  try {
    await check(false, "editor");
    await check(true, "editor");
    await toggle(page).tap();
    await paper(page).waitFor();
    await settled(page);
    await check(true, "preview");
    await check(false, "preview");
    await toggle(page).tap();
    await page.locator("[data-studio-project-name]").waitFor();
    await page.setViewportSize({ width: 880, height: 844 });
    assert.equal((await metrics()).policy, "auto", "Desktop root is not affected");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/demo/red-window");
    assert.equal(await page.evaluate(() => getComputedStyle(document.scrollingElement).overscrollBehaviorY), "auto",
      "Guest invitation keeps browser-default scrolling");
  } finally { await cdp.detach(); }
}

async function stickyMobileHeader(page) {
  const swipe = async () => {
    const cdp = await page.context().newCDPSession(page);
    const before = await page.evaluate(() => window.scrollY);
    try {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 185, y: 565 }] });
      for (const y of [535, 490, 445, 390, 335, 280]) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 185, y }] });
        await page.waitForTimeout(24);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForFunction(top => window.scrollY > top + 60, before);
    } finally { await cdp.detach(); }
  };
  const top = node => node.evaluate(el => el.getBoundingClientRect().top);
  const identity = page.locator("[data-studio-project-name]");
  const buttonTop = await top(toggle(page));
  const identityTop = await top(identity);
  await swipe();
  assert.ok(Math.abs(await top(toggle(page)) - buttonTop) < 2, "Preview action stays at the top after swiping the editor");
  assert.ok(Math.abs(await top(identity) - identityTop) < 2, "Project header stays with the preview action");
  assert.equal(await panel(page).evaluate(el => el.scrollTop), 0, "Editor swipe still uses the document");
  await toggle(page).tap();
  const heading = page.getByText("Предпросмотр приглашения", { exact: true });
  await heading.waitFor();
  await settled(page);
  const headingTop = await top(heading);
  await swipe();
  assert.ok(Math.abs(await top(heading) - headingTop) < 2, "Preview heading stays at the top after swiping");
  assert.equal(await paper(page).evaluate(el => el.scrollTop), 0, "Preview swipe still uses the document");
  await toggle(page).tap();
  await identity.waitFor();
  await settled(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
}

async function editing(page, width, touch) {
  const activate = locator => touch ? locator.tap() : locator.click();
  const open = async () => {
    if (!await frame(page).isVisible()) await activate(toggle(page));
    await paper(page).waitFor();
  };
  if (touch) {
    await scrollbar(panel(page), true);
    await open();
    await scrollbar(paper(page), true);
    await layout(page, "390-cover");
    assert.ok(Math.abs((await paper(page).boundingBox()).width - 390) < 1, "Full phone width");
    const backBox = await frame(page).getByRole("button",{name:"К правкам",exact:true}).boundingBox();
    assert.ok(backBox.x + backBox.width >= 370 && backBox.y >= 770, "Back is in the right thumb zone");
    const cdp = await page.context().newCDPSession(page);
    const touchAt = (type,y) => cdp.send("Input.dispatchTouchEvent",{
      type, touchPoints:type==="touchEnd" ? [] : [{x:185,y}],
    });
    try {
      await touchAt("touchStart",580);
      for(const y of [540,490,450,400,350]) {
        await touchAt("touchMove",y);
        await page.waitForTimeout(24);
      }
      await touchAt("touchEnd");
      await page.waitForFunction(()=>window.scrollY > 50);
      assert.equal(await paper(page).evaluate(el=>el.scrollTop),0,"Swipe scrolls the browser document");
    } finally { await cdp.detach(); }
    await page.setViewportSize({ width: 320, height: 640 });
    await layout(page, "320-plain-preview");
    await page.setViewportSize({ width, height: 844 });
  }
  if (await frame(page).getByRole("button", { name: "К правкам", exact: true }).count()) await activate(toggle(page));
  const welcomeBlock = page.locator('[data-studio-block="WELCOME"] button[aria-expanded]');
  if (await welcomeBlock.getAttribute("aria-expanded") !== "true") await activate(welcomeBlock);
  const welcome = page.getByLabel("Обращение к гостям");
  const text = "Встретим закат вместе у озера! Приходите к шести.";
  const saved = page.waitForResponse(r => r.url().endsWith("/content") && r.request().method() === "PATCH"
    && r.request().postDataJSON().invitationText === text);
  await welcome.fill(text);
  await activate(toggle(page));
  assert.equal((await saved).status(), 200);
  await frame(page).getByText(text, { exact: true }).waitFor();
  await layout(page, width + "-greeting");
  await activate(toggle(page));
  assert.equal(await welcome.inputValue(), text);
  assert.equal(new URL(page.url()).pathname.includes("/builder/"), true);
  if(touch) {
    await activate(page.locator('[data-studio-tab="design"]'));
    await activate(page.locator('[data-design-tab="date"]'));
    const datePreview=page.locator('[data-style-preview="WELCOME"]');
    await datePreview.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await settled(page);
    const editorTop=await page.evaluate(()=>window.scrollY);
    await activate(datePreview);
    await paper(page).waitFor();
    await settled(page);
    const target = await frame(page).locator('[data-vowly-block="WELCOME"]').boundingBox();
    assert.ok(target.y > 30 && target.y < 240, "The calendar preview still opens on its section");
    await activate(frame(page).getByRole("button",{name:"К правкам",exact:true}));
    await page.locator('[data-design-tab="date"][aria-selected="true"]').waitFor();
    await settled(page);
    assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-editorTop)<15,"Return to the same calendar position");
  }
}

async function plainPreview(page, touch = false) {
  const panel = frame(page);
  const oldNav = () => panel.getByLabel("Раздел приглашения").count();
  const oldEdit = () => panel.getByRole("button", { name: /^Изменить раздел:/ }).count();
  const activate = locator => touch ? locator.tap() : locator.click();
  const mode = expected => panel.locator('[data-photo-composer][data-composer-device="' + expected + '"]');
  assert.equal(await oldNav(), 0, "Inline preview has no chapter menu");
  assert.equal(await oldEdit(), 0, "Inline preview has no edit shortcut");
  await activate(page.locator('[data-studio-tab="design"]'));
  await activate(page.locator('[data-design-tab="cover"]'));
  await page.getByTestId("cover-photo-input").setInputFiles({
    name: "cover.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==", "base64"),
  });
  await page.getByText("Обложка сохранена.", { exact: true }).waitFor();
  const crop = page.getByRole("group", { name: "Размер кадра" });
  await crop.getByRole("button", { name: "Телефон" }).waitFor();
  assert.equal(await crop.getByRole("button", { name: "Телефон" }).getAttribute("aria-pressed"), "true");
  assert.equal(await panel.getAttribute("data-preview-device"), "mobile");
  const phoneWidth = touch ? 0 : (await paper(page).boundingBox()).width;
  await activate(crop.getByRole("button", { name: "Компьютер" }));
  await mode("desktop").waitFor({ state: touch ? "attached" : "visible" });
  if (!touch) assert.ok((await paper(page).boundingBox()).width > phoneWidth + 200, "Desktop canvas widens");
  await activate(toggle(page));
  await panel.getByRole("button", { name: "К правкам", exact: true }).waitFor();
  await layout(page, touch ? "plain-preview-touch-desktop" : "plain-preview-desktop", "desktop");
  assert.equal(await oldNav(), 0, "Expanded preview has no chapter menu");
  assert.equal(await oldEdit(), 0, "Expanded preview has no edit shortcut");
  const devices = panel.getByRole("group", { name: "Устройство предпросмотра" });
  assert.equal(await page.locator("[data-studio-topbar] button").count(), 0);
  assert.equal(await panel.getByRole("button", { name: "К правкам", exact:true }).count(), 1);
  await activate(devices.getByRole("button", { name: "Телефон", exact:true }));
  assert.equal(await panel.getAttribute("data-preview-device"), "mobile");
  await layout(page, touch ? "switched-phone-on-touch" : "switched-phone-on-desktop");
  await activate(devices.getByRole("button", { name: "Компьютер", exact:true }));
  assert.equal(await devices.getByRole("button", { name: "Компьютер", exact:true }).getAttribute("aria-pressed"), "true");
  await layout(page, touch ? "switched-desktop-on-touch" : "switched-desktop-on-desktop", "desktop");
  const actualWidths = await paper(page).evaluate(node => {
    const article = node.querySelector("article");
    return { visual: article.getBoundingClientRect().width, viewport: node.getBoundingClientRect().width, css: article.offsetWidth };
  });
  assert.ok(actualWidths.css >= 900 && actualWidths.visual <= actualWidths.viewport + 1, JSON.stringify(actualWidths));
  const desktopProof = await mode("desktop").boundingBox();
  assert.ok(Math.abs(desktopProof.width / desktopProof.height - 1.6) < .02, "Desktop proof matches its crop frame");
  await activate(toggle(page));
  await crop.getByRole("button", { name: "Компьютер" }).waitFor();
  assert.equal(await crop.getByRole("button", { name: "Компьютер" }).getAttribute("aria-pressed"), "true");
  await activate(page.locator('[data-design-tab="date"]'));
  await mode("mobile").waitFor({ state: touch ? "attached" : "visible" });
  assert.equal(await panel.getAttribute("data-preview-device"), "mobile", "Date defaults to mobile preview");
  await activate(page.locator('[data-design-tab="cover"]'));
  assert.equal(await crop.getByRole("button", { name: "Телефон" }).getAttribute("aria-pressed"), "true");
  if (!touch) {
    await activate(page.locator('[data-studio-tab="content"]'));
    const coordinator = page.locator('[data-studio-block="COORDINATOR"] button[aria-expanded]');
    if (await coordinator.getAttribute("aria-expanded") !== "true") await activate(coordinator);
    await page.getByText("По этому номеру гости смогут связаться с координатором.", { exact: true }).waitFor();
    await activate(page.locator('[data-studio-tab="publish"]'));
    const project = new URL(page.url()).pathname.split("/").at(-1);
    const saved = page.waitForResponse(r => r.url().endsWith("/api/wedding-sites/" + project)
      && r.request().method() === "PATCH" && r.request().postDataJSON().status === "PUBLISHED");
    await activate(page.getByTestId("publication-submit"));
    assert.equal((await saved).status(), 200);
    await page.locator('[data-publication-stage="clean"]').waitFor();
    assert.match(await page.getByRole("link", { name: "Открыть опубликованное приглашение" }).getAttribute("href"), /\/wedding\/[^/?#]+$/);
    await page.getByTestId("publication-qr").locator("canvas").waitFor();
  }
}

try {
  if (process.env.VOWLY_PLAIN_PREVIEW_ONLY) {
    const large = await start(1440, false);
    await plainPreview(large);
    await large.close();
    const small = await start(390, true);
    await plainPreview(small, true);
    console.log("Plain preview, linked cover devices and mobile date defaults passed");
  } else {
    if (!process.env.VOWLY_STICKY_ONLY && !process.env.VOWLY_NAVIGATION_ONLY && !process.env.VOWLY_SCROLL_EDGES_ONLY) {
      const large = await start(1440, false);
      await desktop(large);
      await editing(large, 1440, false);
      await plainPreview(large);
      await large.close();
    }
    const small = await start(390, true);
    if (process.env.VOWLY_SCROLL_EDGES_ONLY) {
      await nativeSwipeEdges(small);
    } else if (process.env.VOWLY_NAVIGATION_ONLY) {
      await projectNavigation(small);
    } else {
      await stickyMobileHeader(small);
      if (!process.env.VOWLY_STICKY_ONLY) {
        await editing(small, 390, true);
        await plainPreview(small, true);
        await small.close();
        const navigation = await start(390, true);
        await projectNavigation(navigation);
        await navigation.close();
        const edges = await start(390, true);
        await nativeSwipeEdges(edges);
      }
    }
    if (process.env.VOWLY_SCROLL_EDGES_ONLY) console.log("Native mobile swipes settle at both edges in editor and preview; scope verified.");
    else if (process.env.VOWLY_NAVIGATION_ONLY) console.log("Project navigation passed at 320, 390, 880, 1121 and 1440 px");
    else if (process.env.VOWLY_STICKY_ONLY) console.log("Mobile sticky editor and preview headers passed");
    else console.log("Studio preview passed: desktop and touch, native scrolling, plain preview, cover device sync, date and draft persistence.");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
