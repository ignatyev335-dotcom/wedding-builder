import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1",
  "Only run against a disposable local database");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [];

async function builder(width, touch) {
  const page = await browser.newPage({ baseURL: origin.origin, locale: "ru-RU", reducedMotion: "reduce",
    viewport: { width, height: 900 }, hasTouch: touch, isMobile: touch });
  page.setDefaultTimeout(45000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/create?theme=in-frame");
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.getByLabel("Имя жениха", { exact: true }).fill("Михаил");
  await page.getByLabel("Имя невесты", { exact: true }).fill("София");
  await page.locator('[name="weddingDate"]').fill((new Date().getFullYear() + 2) + "-09-19");
  await page.locator('[name="acceptedTerms"]').check();
  await page.getByTestId("create-invitation").click();
  await page.waitForURL(/\/builder\//);
  await page.locator('[data-vowly-studio="ready"]').waitFor();
  return page;
}

const frame = page => page.locator("#studio-preview");
const article = page => page.locator('article[data-invitation-theme="EDITORIAL"]');
const ownerCover = page => frame(page).locator('[data-photo-composer]');
const labels = ["Шаблоны", "Обложка", "Дата", "Стиль", "Музыка"];
const phrase = "Вместе начинается наша история";

async function photoFixture(page) {
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: 1440, height: 900 });
    const ctx = canvas.getContext("2d");
    const sky = ctx.createLinearGradient(0, 0, 1440, 900);
    sky.addColorStop(0, "#806264"); sky.addColorStop(1, "#25302b");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1440, 900);
    ctx.fillStyle = "#e9c6a9"; ctx.beginPath(); ctx.arc(625, 307, 135, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#755248"; ctx.beginPath(); ctx.arc(902, 360, 123, 0, Math.PI * 2); ctx.fill();
    return canvas.toDataURL("image/png").split(",")[1];
  });
  return { name: "synthetic-cover.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}

async function noShortcutLinks(page) {
  assert.equal(await article(page).count(), 1);
  assert.equal(await article(page).getByRole("navigation", { name: "К разделам приглашения" }).count(), 0);
}

try {
  const desktop = await builder(1440, false);
  const inviteScroll = frame(desktop).getByRole("region", {name: "Прокрутить приглашение"});
  assert.equal(await inviteScroll.evaluate(el => getComputedStyle(el).scrollbarWidth), "none",
    "The invitation's right-hand track is hidden, not the editor's scroll");
  await desktop.emulateMedia({ forcedColors: "active" });
  assert.equal(await inviteScroll.evaluate(el => getComputedStyle(el).scrollbarWidth), "auto");
  await desktop.emulateMedia({ forcedColors: "none" });
  await inviteScroll.hover();
  await desktop.mouse.wheel(0, 266);
  await desktop.waitForFunction(() => document.querySelector('#studio-preview [role="region"]').scrollTop > 90);
  await inviteScroll.evaluate(el => el.scrollTop = 0);
  await inviteScroll.focus();
  await inviteScroll.press("PageDown");
  await desktop.waitForFunction(() => document.querySelector('#studio-preview [role="region"]').scrollTop > 90);
  await inviteScroll.evaluate(el => el.scrollTop = 0);
  await desktop.locator('[data-studio-tab="design"]').click();
  const tabs = desktop.getByRole("tablist", { name: "Разделы дизайна" });
  assert.deepEqual(await tabs.getByRole("tab").allTextContents(), labels);
  await tabs.getByRole("tab", { name: "Обложка", exact: true }).click();
  await desktop.getByTestId("cover-photo-input").setInputFiles(await photoFixture(desktop));
  await desktop.getByText("Обложка сохранена.", { exact: true }).waitFor();
  const typography = desktop.locator("[data-photo-composer-editor]");
  await typography.waitFor();
  assert.equal(await ownerCover(desktop).getAttribute("data-composer-shade"), "BALANCED");
  assert.equal(await ownerCover(desktop).locator("[data-photo-names] > span + i + span").count(), 1);
  const options = typography.locator("[data-composer-lettering-choice]");
  assert.equal(await options.count(), 7);
  const styles = new Set();
  for (const group of await typography.locator("[data-lettering-group]").all()) {
    await group.click();
    for (const style of await options.all()) styles.add(await style.getAttribute("data-composer-lettering-choice"));
  }
  assert.equal(styles.size, 31);
  await typography.locator('[data-lettering-group="Лаконично"]').click();
  await typography.locator('[data-composer-lettering-choice="AIR"]').click();
  const liveNames = ownerCover(desktop).locator("[data-photo-names]");
  await ownerCover(desktop).and(desktop.locator('[data-composer-lettering="AIR"]')).waitFor();
  await desktop.evaluate(() => document.fonts.ready);
  const detailsSize = await liveNames.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  await typography.locator('[data-composer-text="NAMES"]').click();
  await ownerCover(desktop).locator("[data-photo-kicker]").waitFor({ state: "detached" });
  const namesOnlySize = await liveNames.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  assert.ok(namesOnlySize > detailsSize, "Air should use the extra space for readable names: " + JSON.stringify({detailsSize,namesOnlySize}));
  await typography.locator('[data-composer-text="DETAILS"]').click();
  await typography.locator('[data-lettering-group="Романтика"]').click();
  const preset = typography.locator('[data-composer-lettering-choice="VOWS"]');
  await preset.click();
  await typography.locator("[data-composer-font]").selectOption("MARCK");
  const kicker = typography.locator("[data-composer-kicker]");
  await kicker.fill(phrase);
  await kicker.blur();
  await ownerCover(desktop).getByText(phrase, { exact: true }).waitFor();
  const grab = typography.locator("[data-composer-handle]");
  await grab.scrollIntoViewIfNeeded();
  const editorFrame = typography.locator("[data-composer-stage]");
  const proof = await editorFrame.boundingBox();
  const pointer = await grab.boundingBox();
  assert.ok(proof && pointer);
  await desktop.mouse.move(pointer.x + pointer.width / 2, pointer.y + pointer.height / 2);
  await desktop.mouse.down();
  await desktop.mouse.move(proof.x + proof.width * .15, pointer.y + pointer.height / 2 - 28, { steps: 10 });
  await desktop.mouse.up();
  await frame(desktop).locator('[data-photo-composer][data-composer-align="left"]').waitFor();
  const scale = typography.locator("[data-composer-scale]");
  await scale.focus();
  await scale.press("ArrowRight");
  const size = await scale.inputValue();
  assert.notEqual(size, "100");
  await desktop.locator('[data-save-state="saved"]').waitFor();
  if (shots) await desktop.screenshot({path: shots + "/studio-cover-1440.png"});

  await tabs.getByRole("tab", { name: "Стиль", exact: true }).click();
  const icons = desktop.locator('[data-decor-group="icons"]');
  await icons.waitFor();
  assert.equal(await desktop.locator("button[data-composer-palette]").count(), 8);
  const palettePaint = () => desktop.locator('[data-vowly-studio]').evaluate(studio => {
    const css = getComputedStyle(studio);
    const article = studio.querySelector('article[data-invitation-theme="EDITORIAL"]');
    const activeTab = studio.querySelector('[role="tab"][aria-selected="true"]');
    const previewButton = studio.querySelector('button[data-preview-toggle]');
    return {
      brand: [css.getPropertyValue("--wine").trim(), css.backgroundColor, getComputedStyle(activeTab).color,
        getComputedStyle(previewButton).backgroundColor],
      invitationAccent: getComputedStyle(article).getPropertyValue("--theme-accent").trim(),
    };
  });
  const firstPaint = await palettePaint();
  const looks = desktop.locator("[data-studio-look]");
  assert.equal(await looks.count(), 6);
  for (const look of await looks.all()) {
    const palette = await look.getAttribute("data-studio-look");
    await look.click();
    assert.equal(await look.getAttribute("aria-pressed"), "true");
    await ownerCover(desktop).and(desktop.locator('[data-composer-tone="' + palette + '"]')).waitFor();
    await ownerCover(desktop).and(desktop.locator('[data-composer-align="left"]')).waitFor();
    await desktop.locator("[data-undo-look]").click();
  }
  await ownerCover(desktop).and(desktop.locator('[data-composer-lettering="VOWS"][data-cover-font="MARCK"]')).waitFor();
  assert.deepEqual(await palettePaint(), firstPaint);
  assert.equal(firstPaint.brand[0], "#234549");
  assert.equal(firstPaint.brand[1], "rgb(247, 246, 242)");
  assert.equal(firstPaint.brand[3], "rgb(35, 69, 73)");
  for (const [code, accent] of [["FOG", "#556978"], ["OLIVE", "#526146"], ["LINEN", "#776452"]]) {
    await desktop.locator('button[data-composer-palette="' + code + '"]').click();
    await ownerCover(desktop).and(desktop.locator('[data-composer-tone="' + code + '"]')).waitFor();
    const next = await palettePaint();
    assert.deepEqual(next.brand, firstPaint.brand, "Palette selection never recolors the editor");
    assert.equal(next.invitationAccent, accent);
    if (code === "OLIVE") {
      const greenPaint = await desktop.evaluate(() => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        return [...document.querySelectorAll(
          '#studio-preview [data-vowly-block="TIMELINE"], [aria-pressed=true] [data-finish-proof-panel="TIMELINE"], [aria-pressed=true] [data-finish-proof-panel="RSVP"]'
        )].map(node => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = getComputedStyle(node).backgroundColor;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data];
        });
      });
      assert.equal(greenPaint.length, 3);
      for (const [red, green, blue, alpha] of greenPaint) {
        assert.ok(alpha === 255 && green >= red && red >= blue, "Olive chapters and previews must use green shades, got " + [red, green, blue, alpha]);
      }
    }
    await tabs.getByRole("tab", { name: "Обложка", exact: true }).click();
    const coverStyle = await desktop.locator('button[data-composer-text="DETAILS"]').evaluate(button => getComputedStyle(button).backgroundColor);
    assert.equal(coverStyle, "rgb(229, 238, 236)", "Cover controls keep their fixed Vowly tint");
    assert.equal(await desktop.locator('[data-composer-caption-style], [data-cover-caption-plate]').count(), 0);
    assert.equal(await ownerCover(desktop).locator('[data-composer-caption="PLAIN"]').count(), 1);
    if (shots && code === "FOG") await desktop.screenshot({path: shots + "/studio-blue-1440.png"});
    await tabs.getByRole("tab", { name: "Стиль", exact: true }).click();
  }
  await desktop.locator('button[data-composer-palette="MERLOT"]').click();
  await ownerCover(desktop).and(desktop.locator('[data-composer-tone="MERLOT"]')).waitFor();
  assert.equal(await icons.locator("[data-chapter-icons-choice]").count(), 3);
  assert.equal(await icons.locator('[data-chapter-icons-choice="INK"]').getAttribute("aria-pressed"), "true");
  assert.equal(await icons.locator('[data-chapter-icons-choice="PORCELAIN"] [data-photo-icon]').first()
    .evaluate(node => getComputedStyle(node).color), "rgb(106, 57, 66)");
  assert.equal(await icons.locator('[data-chapter-icons-choice="INK"]').evaluate(node => getComputedStyle(node).color),
    "rgb(35, 69, 73)", "Only the illustrations follow the palette, not editor selections");
  await icons.locator('[data-chapter-icons-choice="PORCELAIN"]').click();
  await frame(desktop).locator('[data-photo-chapters="PORCELAIN"]').waitFor();
  const finishPicker = desktop.locator('[data-decor-group="chapter-finish"]');
  assert.equal(await finishPicker.locator("button[data-chapter-finish-choice]").count(), 6);
  const chooseFinish = async code => {
    const option = finishPicker.locator('[data-chapter-finish-choice="' + code + '"]');
    await option.click();
    assert.equal(await option.getAttribute("aria-pressed"), "true");
    return frame(desktop).locator('[data-chapter-finish="' + code + '"]').waitFor();
  };
  const chapterSwatches = () => frame(desktop).locator("article[data-chapter-finish]").evaluate(article => {
    const roles = ["WELCOME", "COUNTDOWN", "TIMELINE", "MAP", "RSVP"];
    return roles.map(role => {
      const chapter = article.querySelector('[data-vowly-block="' + role + '"]');
      const css = getComputedStyle(chapter);
      return [role, css.backgroundColor, css.backgroundImage];
    });
  });
  const rhythmProofs = new Set();
  for (const code of ["JOURNAL", "LINE", "LACE", "RELIEF", "BOTANIC", "PAPER"]) {
    await chooseFinish(code);
    const timer = frame(desktop).locator("[data-countdown-art]");
    const values = await timer.evaluate(clock => {
      const ctx = document.createElement("canvas").getContext("2d", {willReadFrequently:true});
      const brightness = color => {
        ctx.fillStyle = color;
        ctx.fillRect(0,0,1,1);
        const [r,g,b] = ctx.getImageData(0,0,1,1).data;
        return (.2126*r + .7152*g + .0722*b) / 255;
      };
      return [...clock.querySelectorAll("[data-countdown-unit]")].map((unit, i) => {
        const lightPaper = clock.dataset.countdownArt === "CLOISTER" || (clock.dataset.countdownArt === "SILHOUETTE" && i === 0);
        return [...unit.querySelectorAll("strong, small")].every(node => {
          const value = brightness(getComputedStyle(node).color);
          return lightPaper ? value < .5 : value > .85;
        });
      });
    });
    assert.deepEqual(values, [true,true,true,true], code + " timer ink matches each dial");
    const swatches = await chapterSwatches();
    const fills = swatches.map(([, color, texture]) => color + "|" + texture);
    assert.ok(new Set(fills).size >= 3, JSON.stringify({code, swatches}));
    assert.notEqual(fills[2], fills[3], "Program and venue have different roles");
    assert.notEqual(fills[0], fills[4], "The reply is a distinct closing beat");
    rhythmProofs.add(fills.join("/"));
  }
  assert.equal(rhythmProofs.size, 6, "Finishes use different material/color treatments");
  if (shots) await finishPicker.screenshot({path: shots + "/section-rhythm-picker-1440.png"});

  const paletteOptions = desktop.locator("button[data-composer-palette]");
  const codes = await paletteOptions.evaluateAll(options => options.map(node => node.dataset.composerPalette));
  for (const finish of ["JOURNAL", "LINE", "LACE", "RELIEF", "BOTANIC", "PAPER"]) {
    await chooseFinish(finish);
    for (const palette of codes) {
      await paletteOptions.and(desktop.locator('[data-composer-palette="' + palette + '"]')).click();
      await ownerCover(desktop).and(desktop.locator('[data-composer-tone="' + palette + '"]')).waitFor();

      const proof = await desktop.evaluate(finish => {
        const sample = document.querySelector('[data-chapter-finish-sample="' + finish + '"]');
        const live = document.querySelector("#studio-preview article[data-chapter-finish]");
        const css = getComputedStyle(live);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        function rgb(color) {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = color.trim();
          ctx.fillRect(0, 0, 1, 1);
          return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
        }
        return ["WELCOME", "TIMELINE", "RSVP"].map((role, i) => {
          const expected = rgb(i === 0 ?
            "color-mix(in srgb, " + css.getPropertyValue("--theme-bg") + " 47%, white)" : i === 1 ?
            "color-mix(in srgb, " + css.getPropertyValue("--theme-bg") + (finish === "JOURNAL" ? " 92%, " : finish === "LINE" ? " 79.12%, " : " 71%, ") + css.getPropertyValue("--theme-accent") + ")" :
            "color-mix(in srgb, " + css.getPropertyValue("--theme-accent") + " 69%, " + css.getPropertyValue("--theme-text") + ")");
          const miniature = sample.querySelector('[data-finish-proof-panel="' + role + '"]');
          const rendered = live.querySelector('[data-vowly-block="' + role + '"]');
          return { expected, real: rgb(getComputedStyle(rendered).backgroundColor),
            sample: rgb(getComputedStyle(miniature).backgroundColor), sampleInk: rgb(getComputedStyle(miniature).color) };
        });
      }, finish);
      for (const {expected, real, sample, sampleInk} of proof) {
        assert.deepEqual(sample, real, palette + "/" + finish + " miniature paints the same as the invitation");
        assert.ok(real.every((value, i) => Math.abs(value - expected[i]) <= 1), JSON.stringify({palette,finish,expected,real}));
        const luminance = rgb => rgb.map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
          .reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0);
        const light = [luminance(sample), luminance(sampleInk)].sort((a,b) => a-b);
        assert.ok((light[1] + .05) / (light[0] + .05) >= 4.5, JSON.stringify({palette,finish,sample,sampleInk}));
      }
    }
  }

  assert.ok(await frame(desktop).locator('svg[data-photo-icon][data-photo-pack="PORCELAIN"]').count() >= 4);
  await noShortcutLinks(desktop);
  await desktop.locator('[data-save-state="saved"]').waitFor();
  await desktop.reload();
  await desktop.locator('[data-vowly-studio="ready"]').waitFor();
  await desktop.locator('[data-chapter-icons-choice="PORCELAIN"][aria-pressed="true"]').waitFor();
  await finishPicker.locator('[data-chapter-finish-choice="PAPER"][aria-pressed="true"]').waitFor();
  await frame(desktop).locator('[data-chapter-finish="PAPER"]').waitFor();
  await ownerCover(desktop).getByText(phrase, { exact: true }).waitFor();
  assert.equal(await ownerCover(desktop).getAttribute("data-composer-lettering"), "SIGNATURE");
  assert.equal(await ownerCover(desktop).getAttribute("data-cover-font"), "CAVEAT");
  assert.equal(await ownerCover(desktop).getAttribute("data-composer-tone"), "MERLOT");
  assert.equal(await ownerCover(desktop).getAttribute("data-composer-align"), "left");
  await tabs.getByRole("tab", { name: "Обложка", exact: true }).click();
  assert.equal(await scale.inputValue(), size);

  await tabs.getByRole("tab", { name: "Стиль", exact: true }).click();
  await paletteOptions.and(desktop.locator('[data-composer-palette="OLIVE"]')).click();
  await ownerCover(desktop).and(desktop.locator('[data-composer-tone="OLIVE"]')).waitFor();
  await desktop.locator('[data-save-state="saved"]').waitFor();
  const liveOlive = await chapterSwatches();
  await desktop.locator('[data-studio-tab="publish"]').click();
  const id = new URL(desktop.url()).pathname.split("/").filter(Boolean).at(-1);
  const published = desktop.waitForResponse(r => new URL(r.url()).pathname === "/api/wedding-sites/" + id && r.request().method() === "PATCH");
  await desktop.getByTestId("publication-submit").click();
  const response = await published;
  assert.equal(response.status(), 200);
  assert.equal(response.request().postDataJSON().status, "PUBLISHED");
  const path = await desktop.getByRole("link", { name: "Открыть опубликованное приглашение" }).getAttribute("href");
  const guest = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce",
    locale: "ru-RU" });
  await guest.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  guest.on("pageerror", error => errors.push(error.message));
  await guest.goto(path);
  await guest.locator('[data-invitation-ready="true"]').waitFor();
  await guest.locator('article[data-photo-chapters="PORCELAIN"]').getByText(phrase, { exact: true }).waitFor();
  await noShortcutLinks(guest);
  assert.equal(await guest.locator("[data-photo-composer]").getAttribute("data-composer-lettering"), "SIGNATURE");
  assert.equal(await guest.locator("[data-photo-composer]").getAttribute("data-cover-font"), "CAVEAT");
  assert.equal(await guest.locator("[data-photo-composer]").getAttribute("data-composer-align"), "left");
  await guest.evaluate(() => document.fonts.ready);
  const x = await guest.locator("[data-photo-composer]").evaluate(stage => {
    const edges = [...stage.querySelectorAll("[data-photo-kicker], [data-photo-names] > span, [data-photo-meta]")]
      .map(node => node.getBoundingClientRect().left);
    return Math.max(...edges) - Math.min(...edges);
  });
  assert.ok(x < 2, "Names, headline and metadata must actually share one left edge: " + x);
  assert.ok(await guest.locator("[data-photo-icon][data-photo-pack=PORCELAIN]").count() >= 4);
  const guestArticle = guest.locator('article[data-photo-chapters="PORCELAIN"][data-chapter-finish="PAPER"]');
  await guestArticle.waitFor();
  const oliveGuest = await guestArticle.evaluate(article => ["WELCOME", "COUNTDOWN", "TIMELINE", "MAP", "RSVP"].map(role => {
    const css = getComputedStyle(article.querySelector('[data-vowly-block="' + role + '"]'));
    return [role, css.backgroundColor, css.backgroundImage];
  }));
  assert.deepEqual(oliveGuest, liveOlive, "Olive retains identical paints in desktop preview and the mobile guest invitation");
  const weddingCalendar = guestArticle.locator("[data-invitation-date]");
  const stamp = await weddingCalendar.getAttribute("data-invitation-date");
  assert.equal(await weddingCalendar.locator('time[datetime="' + stamp + '"]').count(), 1);
  assert.equal(await weddingCalendar.locator('time[datetime*=":"], [data-ceremony-stamp]').count(), 0);
  const weddingCover = guestArticle.locator("[data-photo-composer] [data-photo-meta]");
  assert.equal(await weddingCover.locator('time[datetime="' + stamp + '"]').count(), 1);
  assert.doesNotMatch(await weddingCover.innerText(), /\b\d{2}:\d{2}\b/);
  assert.equal(await guestArticle.locator('[data-vowly-block="WELCOME"] h2').textContent(), "Дорогие гости");
  const chapterLayout = await guestArticle.evaluate(article => Array.from(article.querySelectorAll("[data-vowly-block]"))
    .filter(chapter => chapter.querySelector("[data-photo-icon]") && chapter.querySelector("h2"))
    .map(chapter => {
      const icon = chapter.querySelector("[data-photo-icon]").getBoundingClientRect();
      const heading = chapter.querySelector("h2");
      const title = heading.getBoundingClientRect();
      return { section: chapter.getAttribute("data-vowly-block"), heading: getComputedStyle(heading).textAlign,
        alignment: Math.abs(icon.x + icon.width / 2 - title.x - title.width / 2),
        gap: title.top - icon.bottom,
        strayLabels: chapter.querySelectorAll(":scope > span").length };
    }));
  assert.ok(chapterLayout.length >= 4);
  for (const row of chapterLayout) {
    assert.equal(row.heading, "center", JSON.stringify(row));
    assert.ok(row.alignment < 2 && row.gap >= 12, JSON.stringify(row));
    if (["MAP", "TIMELINE", "RSVP"].includes(row.section)) assert.equal(row.strayLabels, 0, JSON.stringify(row));
  }
  assert.equal(await guest.evaluate(() => document.scrollingElement.scrollWidth <= document.documentElement.clientWidth + 1), true);
  if (shots) await guest.screenshot({path: shots + "/published-photo-390.png",fullPage:true});

  const subsequentPublications = [];
  desktop.on("request", r => {
    if (r.method() === "PATCH" && r.url().endsWith("/api/wedding-sites/" + id)) subsequentPublications.push(r);
  });
  await desktop.locator('[data-studio-tab="design"]').click();
  await tabs.getByRole("tab", { name: "Шаблоны", exact: true }).click();
  await desktop.getByRole("button", { name: "Красное окно", exact: true }).click();
  await frame(desktop).locator('[data-invitation-theme="FOLK"]').waitFor();
  assert.equal(await frame(desktop).locator('[data-photo-chapters], [data-chapter-finish]').count(), 0);
  assert.equal(await desktop.locator("[data-studio-palette]").count(), 0);
  assert.deepEqual(await tabs.getByRole("tab").allTextContents(), ["Шаблоны", "Обложка"]);
  await desktop.locator('[data-save-state="saved"]').waitFor();
  await guest.reload();
  const liveAuthor = guest.locator('article[data-invitation-theme="FOLK"]');
  await liveAuthor.waitFor();
  assert.equal(await liveAuthor.getAttribute("data-chapter-finish"), null);
  await desktop.getByRole("button", { name: "Фотостудия", exact: true }).click();
  await frame(desktop).locator('[data-photo-chapters="PORCELAIN"]').getByText(phrase, { exact: true }).waitFor();
  assert.equal(await ownerCover(desktop).getAttribute("data-composer-align"), "left");

  await tabs.getByRole("tab", { name: "Стиль", exact: true }).click();
  await chooseFinish("LINE");
  const iconlessSaved = desktop.waitForResponse(r => r.url().endsWith("/api/wedding-sites/" + id + "/content")
    && r.request().method() === "PATCH" && r.request().postDataJSON().photoComposer?.chapterIcons === "NONE");
  await icons.getByRole("button", { name: "Без иконок", exact: true }).click();
  const iconlessPreview = frame(desktop).locator('article[data-photo-chapters="NONE"]');
  await iconlessPreview.getByRole("heading", { name: "Дорогие гости" }).waitFor();
  assert.equal(await iconlessPreview.locator("[data-emblem], [data-photo-icon]").count(), 0);
  await noShortcutLinks(desktop);
  assert.equal((await iconlessSaved).status(), 200);
  await desktop.locator('[data-save-state="saved"]').waitFor();
  await desktop.reload();
  await desktop.locator('[data-vowly-studio="ready"]').waitFor();
  assert.equal(await icons.getByRole("button", { name: "Без иконок", exact: true }).getAttribute("aria-pressed"), "true");
  await iconlessPreview.waitFor();
  await desktop.locator('[data-studio-tab="publish"]').click();
  await desktop.locator('[data-publication-stage="clean"]').waitFor();
  assert.equal(await desktop.getByTestId("publication-submit").count(), 0);
  assert.deepEqual(subsequentPublications, [], "Template and icon saves never submit a new publication");
  await guest.reload();
  const iconlessGuest = guest.locator('article[data-photo-chapters="NONE"][data-chapter-finish="LINE"]');
  await iconlessGuest.getByRole("heading", { name: "Дорогие гости" }).waitFor();
  await noShortcutLinks(guest);
  assert.equal(await iconlessGuest.locator("[data-emblem], [data-photo-icon], [data-vowly-block] > svg").count(), 0);
  const iconlessGeometry = await iconlessGuest.evaluate(article => {
    const center = article.getBoundingClientRect().x + article.getBoundingClientRect().width / 2;
    return Array.from(article.querySelectorAll("[data-vowly-block] h2"), heading => {
      const rect = heading.getBoundingClientRect();
      const chapter = heading.closest("[data-vowly-block]");
      const chapterRect = chapter.getBoundingClientRect();
      const css = getComputedStyle(chapter);
      return {
        alignment: Math.abs(rect.x + rect.width / 2 - center),
        space: rect.y - chapterRect.y - parseFloat(css.borderBlockStartWidth) - parseFloat(css.paddingBlockStart),
      };
    });
  });
  assert.ok(iconlessGeometry.length >= 4);
  for (const chapter of iconlessGeometry) {
    assert.ok(chapter.alignment < 1 && Math.abs(chapter.space) < 1, JSON.stringify(chapter));
  }
  assert.equal(await guest.evaluate(() => document.scrollingElement.scrollWidth <= document.documentElement.clientWidth + 1), true);
  if (shots) await guest.screenshot({path: shots + "/published-without-icons-390.png",fullPage:true});
  assert.deepEqual(errors, []);
  console.log("PASS Photo Studio 31 lettering styles, six looks and undo, saved text and scale, three icon choices, live updates with/without icons, no shortcut bar and isolated Red Window.");
} finally {
  await browser.close();
}
