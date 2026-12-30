import assert from "node:assert/strict";
import { createRequire } from "node:module";

const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(origin.protocol === "http:" && ["127.0.0.1", "localhost"].includes(origin.hostname)
  && process.env.VOWLY_DISPOSABLE_DB === "1", "Use a disposable loopback database");

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ executablePath: process.env.VOWLY_CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
try {
  const organizer = await browser.newContext({ baseURL: origin.origin, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await organizer.addInitScript(() => localStorage.setItem("vowly-cookie-consent", "accepted"));
  const page = await organizer.newPage();
  await page.goto("/create?theme=in-frame");
  await page.locator('[data-create-ready="true"]').waitFor();
  await page.locator('input[name="partnerOneName"]').fill("Лада");
  await page.locator('input[name="partnerTwoName"]').fill("Юрий");
  await page.locator('input[name="weddingDate"]').fill("2031-07-14");
  await page.locator('input[name="acceptedTerms"]').check();
  const creation = page.waitForResponse(r => r.url().endsWith("/api/wedding-sites") && r.request().method() === "POST");
  await page.getByTestId("create-invitation").click();
  const created = await creation;
  assert.equal(created.status(), 201);
  await page.waitForURL(/\/builder\//);
  const id = new URL(page.url()).pathname.split("/").at(-1);
  assert.ok(id);
  const api = "/api/wedding-sites/" + id;
  await page.locator("[data-studio-next]").click();
  await page.getByTestId("cover-photo-input").setInputFiles("public/vowly/landing/cover-2027.webp");
  await page.getByText("Обложка сохранена.", { exact: true }).waitFor();
  await page.locator("[data-save-state=saved]").waitFor();
  const { slug } = await page.evaluate(async path => (await fetch(path)).json(), api);
  assert.ok(slug);
  const response = await page.evaluate(async path => {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Гость Тест" }) });
    return { status:res.status, data:await res.json() };
  }, api + "/guests");
  assert.equal(response.status, 201, JSON.stringify(response.data));
  const { guest } = response.data;

  const showGuestPanel = async () => {
    await page.goto("/builder/" + id + "?tab=guests&section=list");
    await page.locator("[data-vowly-studio=ready]").waitFor();
    await page.locator("[data-guest-copy-link]").waitFor();
  };
  await showGuestPanel();
  assert.ok(await page.locator("[data-guest-copy-link]").isDisabled());
  await page.getByRole("button",{name:"Написать письмо: Гость Тест"}).click();
  const letter = page.getByLabel("Текст личного письма");
  await letter.waitFor();
  await page.locator("[data-guest-letter]").getByRole("button",{name:"Подобрать текст"}).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Обращение").selectOption("На вы");
  const selected = await dialog.locator("[data-ready-text]").first().textContent();
  await dialog.getByRole("radio").first().check();
  await dialog.getByRole("button",{name:"Вставить текст"}).click();
  assert.equal(await letter.inputValue(), selected);
  await page.getByRole("button",{name:"Отменить вставку"}).click();
  assert.equal(await letter.inputValue(),"");
  const personal = "Очень ждём вас обоих! Будем обниматься.";
  await letter.fill(personal);
  await page.getByRole("region",{name:"Список гостей"}).getByLabel("Обращение в личном приглашении").selectOption("custom");
  await page.getByLabel("Текст обращения").fill("Любимые мама и папа!");
  const save = page.waitForResponse(r=>r.url().endsWith(api+"/guests") && r.request().method()==="PATCH");
  await page.getByRole("button",{name:"Сохранить письмо"}).click();
  assert.equal((await save).status(),200);
  await page.locator("[data-guest-publication-note]").waitFor();
  const publishStep = page.getByRole("button", { name: "К публикации", exact: true });
  assert.equal(await publishStep.count(), 1);
  await publishStep.click();
  await page.locator('[data-studio-page="publish"]').waitFor();
  assert.equal(await page.getByRole("switch",{name:"Скрыть подпись Vowly",includeHidden:true}).count(),0);
  assert.equal(await page.getByText("Подпись Vowly",{exact:true}).count(),0);
  const publish = page.getByRole("button", { name: "Опубликовать приглашение", exact: true });
  const primary = await publish.evaluate(button => {
    const text = button.querySelector("span");
    const label = getComputedStyle(text ?? button);
    const surface = getComputedStyle(button);
    const rgb = color => color.match(/[\d.]+/g).slice(0, 3).map(Number);
    const lightness = color => rgb(color).map(c => {
      const component = c / 255;
      return component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, channel, index) => sum + channel * [.2126,.7152,.0722][index], 0);
    const values = [lightness(label.color), lightness(surface.backgroundColor)].sort((a,b)=>a-b);
    const rect = button.getBoundingClientRect();
    return { contrast:(values[1]+.05)/(values[0]+.05), bottom:rect.bottom, height:innerHeight };
  });
  assert.ok(primary.contrast >= 4.5, "publication CTA needs readable text");
  assert.ok(primary.bottom <= primary.height, "publication CTA belongs on the first mobile screen");
  await publish.click();
  await page.locator(".publish-result > a").waitFor();
  await page.locator('[data-studio-tab="guests"]').click();
  await page.locator("[data-guest-copy-link]").waitFor();
  assert.ok(await page.locator("[data-guest-copy-link]").isEnabled());
  assert.equal(await page.locator("[data-guest-publication-note]").count(), 0);

  const visitor = await browser.newContext({ baseURL: origin.origin });
  const invite = "/wedding/" + encodeURIComponent(slug) + "?guest=" + encodeURIComponent(guest.magicToken);
  assert.equal((await visitor.request.get(invite)).status(), 200);
  const guestPage = await visitor.newPage();
  await guestPage.goto(invite);
  await guestPage.locator('[data-vowly-block="WELCOME"]').getByText("Любимые мама и папа!",{exact:true}).waitFor();
  assert.ok((await guestPage.locator('[data-vowly-block="WELCOME"]').innerText()).includes(personal));
  await guestPage.goto("/wedding/"+encodeURIComponent(slug));
  const welcome = guestPage.locator('[data-vowly-block="WELCOME"]');
  await welcome.waitFor();
  assert.match(await welcome.innerText(),/Дорогие гости/i);
  assert.doesNotMatch(await welcome.innerText(),/Любимые мама и папа/);
  assert.ok(!(await guestPage.content()).includes(personal));
  await page.goto("/dashboard?project="+encodeURIComponent(id));
  await page.getByText("Настройки приглашения",{exact:true}).click();
  assert.equal(await page.getByRole("checkbox",{name:"Скрыть подпись Vowly",includeHidden:true}).count(),0);
  await page.getByRole("button",{name:"Снять с публикации",exact:true}).click();
  const archive = page.waitForResponse(r => r.url().endsWith(api) && r.request().method()==="PATCH");
  await page.getByRole("button",{name:"Скрыть от гостей",exact:true}).click();
  assert.equal((await archive).status(),200);
  await showGuestPanel();
  assert.ok(await page.locator("[data-guest-copy-link]").isDisabled());
  assert.equal((await visitor.request.get(invite)).status(), 404);

  await visitor.close();
  await organizer.close();
} finally { await browser.close(); }
console.log("PASS guest sharing disabled before publication and after archive; published personalized link opens in another browser");
