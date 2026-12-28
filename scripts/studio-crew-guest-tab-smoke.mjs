import assert from "node:assert/strict";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && origin.hostname === "127.0.0.1" &&
  process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable local database");
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH, args: ["--no-sandbox","--disable-dev-shm-usage"] });
const first = "CrewPrivateSetupAlpha27";
const second = "CrewPrivateSetupBeta31";
const contact = "CrewPrivateContactSigma19";
const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==", "base64");

function fixtureUrl(href) {
  assert.ok(href, "Expected a generated local link");
  const url = new URL(href, origin);
  assert.equal(url.origin, origin.origin, "The smoke test never follows a link off the disposable local site");
  return url.href;
}

async function openPage(width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, locale: "ru-RU", reducedMotion: "reduce" });
  await context.route("**/*", route => new URL(route.request().url()).origin === origin.origin
    ? route.continue() : route.abort());
  await context.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  return context.newPage();
}

try {
  for (const width of [320, 390, 1440]) {
    const owner = await openPage(width);
    try {
      await owner.goto(new URL("/create?theme=in-frame", origin).href);
      await owner.locator('[data-create-ready="true"]').waitFor();
      await owner.getByLabel("Имя жениха", { exact: true }).fill("Илья");
      await owner.getByLabel("Имя невесты", { exact: true }).fill("Мила");
      await owner.locator('[name="weddingDate"]').fill("2032-02-29");
      await owner.locator('[name="acceptedTerms"]').check();
      await owner.getByTestId("create-invitation").click();
      await owner.waitForURL(/\/builder\//);
      const builder = new URL(owner.url()); builder.search = "";
      const top = id => owner.locator('[data-studio-tab="' + id + '"]');
      const sub = id => owner.locator('[data-guest-nav] [aria-controls="guest-' + id + '"]');
      const day = owner.locator("#guest-day");
      const add = day.getByRole("button", { name: "Добавить пункт тайминга", exact: true });
      const desc = day.getByRole("textbox", { name: "Описание задачи", exact: true });
      const who = day.getByRole("textbox", { name: "Контактное лицо", exact: true });
      const when = day.getByLabel("Время", { exact: true });
      const dayUrl = () => {
        const { searchParams } = new URL(owner.url());
        assert.equal(searchParams.get("tab"), "guests");
        assert.equal(searchParams.get("section"), "day");
      };

      await top("guests").click();
      await sub("day").click();
      await day.waitFor();
      dayUrl();
      assert.equal(await add.count(), 1, "The Day tab contains the real inline technical plan, not a separate public summary");
      assert.equal(await owner.locator("[data-guest-publication-note]").count(), 0, "Day has its own team-sharing instructions");
      for (const publicHeading of ["Программа дня", "Координатор"]) {
        assert.equal(await day.getByRole("heading", { name: publicHeading, exact: true }).count(), 0);
      }
      assert.equal(await day.getByRole("button", { name: "Добавить событие", exact: true }).count(), 0);

      await add.click();
      assert.equal(await desc.count(), 1, "A new project has one row after one add");
      const saved = value => owner.waitForResponse(response => {
        const request = response.request();
        return request.method() === "PATCH" && /\/content$/.test(request.url()) && response.ok() &&
          request.postDataJSON()?.crewTimings?.some(row => row.description === value &&
            row.contactPerson === contact && row.time === "09:25");
      });
      const firstSaved = saved(first);
      await when.fill("09:25");
      await desc.fill(first);
      await who.fill(contact);
      await who.press("Tab");
      await firstSaved;
      await owner.reload();
      await desc.waitFor();
      dayUrl();
      assert.equal(await desc.inputValue(), first);
      assert.equal(await when.inputValue(), "09:25");
      assert.equal(await who.inputValue(), contact);
      assert.ok(await owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

      const organizerLink = day.getByRole("link", { name: "Открыть план команды", exact: true });
      const organizerUrl = fixtureUrl(await organizerLink.getAttribute("href"));
      const readPlan = () => owner.evaluate(async url => {
        const response = await fetch(url, { cache:"no-store", redirect:"error" });
        return { status:response.status, html:await response.text() };
      }, organizerUrl);
      const organizerDraft = await readPlan();
      assert.equal(organizerDraft.status, 200);
      assert.ok(organizerDraft.html.includes(first), "Organizer draft includes the saved crew timing");

      await owner.goto(builder.href + "?tab=crew");
      await desc.waitFor();
      dayUrl();
      assert.equal(await desc.inputValue(), first, "Legacy editor link opens the same plan and does not recreate records");
      await top("details").click();
      assert.equal(await owner.getByLabel("Язык приглашения", { exact: true }).count(), 0, "Content has no project-wide language selector");
      const programme = owner.locator('[data-studio-block="TIMELINE"]');
      await programme.getByRole("button", { name: "Программа дня", exact: true }).click();
      assert.equal(await programme.getByRole("button", { name: "Добавить событие", exact: true }).count(), 1);
      assert.equal(await programme.getByRole("button", { name: "Отдельный план для команды", exact: true }).count(), 0);
      await top("guests").click();
      await desc.waitFor();
      dayUrl();

      await top("design").click();
      await owner.locator('[data-design-tab="cover"]').click();
      await owner.getByTestId("cover-photo-input").setInputFiles({ name: "crew-test.png", mimeType: "image/png", buffer: pixel });
      await owner.getByText("Обложка сохранена.", { exact: true }).waitFor();
      await top("publish").click();
      await owner.getByRole("button", { name: "Опубликовать приглашение", exact: true }).click();
      const publicLink = owner.locator(".publish-result > a");
      await publicLink.waitFor();
      const publicUrl = fixtureUrl(await publicLink.getAttribute("href"));

      const guest = await openPage(390);
      try {
        const publicPage = await guest.goto(publicUrl);
        assert.equal(publicPage.status(), 200);
        await guest.locator("article[data-edition=duet] [data-vowly-block=\"TIMELINE\"]").waitFor();
        const publicHtml = await publicPage.text();
        for (const internal of [first, contact]) {
          assert.ok(!publicHtml.includes(internal), "Guest HTML and RSC payload omit private crew text");
          assert.equal(await guest.getByText(internal, { exact: true }).count(), 0);
        }
        assert.equal(await guest.locator('a[href*="/crew"]').count(), 0, "A general invitation has no crew links");
        const privateRoute = await guest.request.get(organizerUrl);
        assert.equal(privateRoute.status(), 404, "Without the owner session, the internal crew page stays closed");
        assert.ok(!(await privateRoute.text()).includes(first));

        const plan = await owner.context().newPage();
        try {
          await plan.goto(organizerUrl);
          const share = plan.getByRole("link", { name: "Проверить ссылку для команды" });
          await share.waitFor();
          const teamUrl = fixtureUrl(await share.getAttribute("href"));
          const publishedTeam = await guest.request.get(teamUrl);
          assert.equal(publishedTeam.status(), 200);
          assert.ok((await publishedTeam.text()).includes(first), "The separate team link receives the published technical plan");

          await top("guests").click();
          await sub("day").click();
          const secondSaved = saved(second);
          await desc.fill(second);
          await desc.press("Tab");
          await secondSaved;
          await owner.reload();
          assert.equal(await desc.inputValue(), second);
          const ownerHtml = (await readPlan()).html;
          assert.ok(ownerHtml.includes(second), "Only the owner draft has the new timing");
          const teamHtml = await (await guest.request.get(teamUrl)).text();
          assert.ok(teamHtml.includes(first) && !teamHtml.includes(second), "Unpublished timing changes stay out of the team snapshot");
        } finally { await plan.close(); }
      } finally { await guest.context().close(); }
      if (width === 320) {
        const fromProgram = day.getByRole("button", { name: "Добавить из программы" });
        await fromProgram.click();
        const picker = owner.getByRole("dialog", { name: "События приглашения" });
        await picker.getByRole("checkbox").first().check();
        const persisted = owner.waitForResponse(r => r.url().endsWith("/content") && r.ok() &&
          r.request().method() === "PATCH" && r.request().postDataJSON().crewTimings?.length === 2);
        await picker.getByRole("button", { name: /Добавить в план/ }).click();
        await persisted;
        await owner.reload();
        await fromProgram.click();
        assert.ok(await picker.getByRole("checkbox").first().isDisabled(), "No duplicate tasks");
        await owner.keyboard.press("Escape");
        assert.equal(await desc.first().inputValue(), second);
        const name = "Анна Орлова";
        await sub("add").click();
        const form = owner.locator("#guest-add");
        await form.getByLabel("Имя гостя", { exact: true }).fill(name);
        await form.getByText("Семья", {exact:true}).click();
        await form.getByRole("button", { name: "Добавить гостя", exact: true }).click();
        await owner.getByRole("group", {name:"Фильтр по тегу"}).getByText("Семья").click();
        const row = owner.locator("#guest-list article").filter({hasText:name});
        await owner.evaluate(() => Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async text => { window.qaCopied = text; } },
        }));
        await row.locator("[data-guest-copy-link]").click();
        const personal = await owner.evaluate(() => window.qaCopied);
        assert.ok(personal && personal !== publicUrl);
        await row.locator("button[aria-expanded]").click();
        await row.getByText("Скопировать с личной ссылкой").click();
        const message = await owner.evaluate(() => window.qaCopied);
        assert.ok(message.includes(name) && message.endsWith(personal));
        assert.equal(await row.getByRole("combobox",{name:/Язык/}).count(),0);
        await owner.reload();
        await row.locator("button[aria-expanded]").click();
        assert.equal(await row.getByText("Русский",{exact:true}).count(),0);
        console.log("PASS guest saved without a language selector");
      }
      console.log("PASS private crew editor, old route and separate published team plan at " + width + "px");
    } finally { await owner.context().close(); }
  }
} finally { await browser.close(); }
