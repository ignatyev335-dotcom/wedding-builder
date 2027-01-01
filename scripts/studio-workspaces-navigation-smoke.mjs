import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

// Only use generated fixtures in an isolated database.
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  origin.href === origin.origin + "/" && process.env.VOWLY_DISPOSABLE_DB === "1");
const shots = process.env.VOWLY_SCREEN_DIR;
if (shots) await mkdir(shots, { recursive: true });
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [];

async function visitor(width) {
  const page = await browser.newPage({ baseURL: origin.origin,
    viewport: { width, height: 900 }, isMobile: width < 880, hasTouch: width < 880,
    locale: "ru-RU", reducedMotion: "reduce" });
  page.setDefaultTimeout(18000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    ? route.continue() : route.abort());
  await page.addInitScript(() => localStorage.setItem("parazovet-analytics-v2", "no"));
  page.on("pageerror", error => errors.push(error.message));
  return page;
}

async function write(page, path, input, method = "POST") {
  return page.evaluate(async ({ path, input, method }) => {
    const response = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    return { status: response.status, data: await response.json() };
  }, { path, input, method });
}

async function create(page, first, second) {
  const result = await write(page, "/api/wedding-sites", {
    theme: "EDITORIAL", templateStyle: "svet", partnerOneName: first, partnerTwoName: second,
    weddingDate: "2032-06-26", ceremonyTime: "16:00", modules: ["RSVP", "COUNTDOWN"], acceptedTerms: true,
  });
  assert.equal(result.status, 201);
  return result.data;
}

async function inspectLayout(page, lane, width) {
  await page.setViewportSize({ width, height: width < 640 ? 844 : 900 });
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.scrollingElement.scrollWidth <= document.documentElement.clientWidth + 1),
    lane + " overflows at " + width);
  if (shots) await page.screenshot({ path: shots + "/" + lane + "-" + width + ".png", fullPage: true });
}

try {
  const owner = await visitor(390);
  await owner.goto("/");
  const project = await create(owner, "Александр-Михаил", "Валентина-Кристина");
  const other = await create(owner, "Анастасия", "Алексей");
  assert.notEqual(project.id, other.id);
  const dashboardPath = "/dashboard?project=" + encodeURIComponent(project.id);
  const crewPath = "/team/" + encodeURIComponent(project.id);
  await owner.goto(dashboardPath);
  const overview = owner.locator("[data-account-overview=" + JSON.stringify(project.id) + "]");
  const crewApi = "/api/crew-workspaces/" + encodeURIComponent(project.id);
  const existing = await owner.evaluate(async url => {
    const response = await fetch(url);
    return { status: response.status, data: await response.json() };
  }, crewApi);
  assert.equal(existing.status, 200);
  let board = existing.data;
  for (const [time, description] of [
    ["12:30", "Проверить звук у арки"], ["14:00", "Встретить фотографа"], ["15:30", "Подготовить встречу гостей"],
  ]) {
    const saved = await write(owner, crewApi, { action: "create", revision: board.revision, time, description }, "PATCH");
    assert.equal(saved.status, 200);
    board = saved.data;
  }
  await owner.reload();
  await overview.waitFor();
  const summary = overview.getByRole("region", { name: "День свадьбы" });
  assert.match(await summary.innerText(), /Задач в плане\s*3/, "The dashboard reflects the saved crew plan");
  const entry = overview.getByRole("link", { name: "Кабинет команды", exact: true });
  assert.equal(await entry.count(), 1, "The selected invitation has a dedicated team entry");
  assert.equal(await entry.getAttribute("href"), crewPath + "?owner=1",
    "The team entry points at the selected project, not the most recently created project");
  for (const width of [320, 390, 1440]) await inspectLayout(owner, "couple", width);
  await entry.click();
  await owner.waitForURL(url => url.pathname === crewPath && url.search === "");
  await owner.locator('[data-crew-workspace-role="OWNER"]').waitFor();
  const back = owner.getByRole("link", { name: "Личный кабинет", exact: true });
  assert.equal(await back.getAttribute("href"), dashboardPath,
    "The owner's return link selects the same project");
  for (const width of [320, 390, 1440]) {
    await inspectLayout(owner, "team-owner", width);
    assert.ok(await owner.locator("[data-crew-project]").evaluate(title =>
      title.clientHeight <= parseFloat(getComputedStyle(title).lineHeight) * 2 + 1
    ), "Two double names should fit in two lines at " + width);
  }

  const invite = await write(owner, "/api/crew-workspaces/" + encodeURIComponent(project.id) + "/members", {
    name: "Элина", role: "ORGANIZER", jobTitle: "Организатор", responsibility: "Согласовать тайминг и площадку",
  });
  assert.equal(invite.status, 201);
  assert.equal(new URL(invite.data.invitationPath, origin).pathname, crewPath);
  const organizer = await visitor(390);
  await organizer.goto(invite.data.invitationPath);
  await organizer.locator('[data-crew-workspace-role="ORGANIZER"]').waitFor();
  assert.equal(new URL(organizer.url()).hash, "");
  assert.equal(await organizer.getByRole("link", { name: "Личный кабинет", exact: true }).count(), 0);
  assert.equal(await organizer.locator('a[href^="/dashboard"]').count(), 0,
    "An organizer invited by link cannot browse the couple's account");
  await inspectLayout(organizer, "team-organizer", 390);

  await back.click();
  await owner.waitForURL(url => url.pathname === "/dashboard" && url.searchParams.get("project") === project.id);
  await overview.waitFor();
  assert.equal(await owner.locator("[data-account-overview=" + JSON.stringify(other.id) + "]").count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS: owner enters and returns to the selected project; organizer link stays private; layouts fit at 320/390/1440.");
} finally {
  await browser.close();
}
