import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// Keep the real preview, adapter, public controls and registry. Only replace the browser store.
const root = new URL("../src/", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name === "@/features/constructor/model/wedding-store") {
      const fixture = "let data; export const setDraft=d=>{data=d}; export const useWeddingStore=(get=d=>d)=>get(data)";
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(fixture) };
    }
    if (name.endsWith(".css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
    if (name === "next/link" || name === "next/image") {
      const file = next(name + ".js", context).url;
      const source = `import component from "${file}"; export default component.default ?? component;`;
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(source) };
    }
    if (name.startsWith("@/") || (context.parentURL?.startsWith(root.href) && name.startsWith("."))) {
      const file = name.startsWith("@/") ? new URL(name.slice(2), root) : new URL(name, context.parentURL);
      return { shortCircuit: true, url: file.href + (existsSync(new URL(file.href + ".ts")) ? ".ts" : ".tsx") };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.startsWith(root.href) || !url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { setDraft } = await import("@/features/constructor/model/wedding-store");
const { InvitationPreview } = await import("@/features/constructor/ui/invitation-preview");
const { editorialThemes, selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { showcase } = await import("@/features/onboarding/lib/demo-content");
const { ProgramIcon } = await import("@/invitations/program-icon");
const { eventIconCodes } = await import("@/entities/wedding/model");
const theme = editorialThemes.find(item => item.slug === "do-vstrechi");
const demo = showcase(theme);
const owner = {
  ...demo, siteId: "vow-fixture", partnerOneName: "Антон", partnerTwoName: "Лена", blockHeadings: {},
  coordinatorPhone: "+7 (900) 000-00-00", photoComposer: { ...demo.photoComposer, vowLines: ["Шёл дождь", "Я взял зонт"] },
};

function render(data, options = {}) {
  setDraft(data);
  return renderToStaticMarkup(createElement(InvitationPreview, { isPublic: true, initial: data, ...options }));
}
const blocks = html => [...html.matchAll(/data-vowly-block="([^"]+)"/g)].map(match => match[1]);
const images = html => [...html.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)].map(match => match[1]);
function chapter(html, code) {
  const contents = html.match(new RegExp(`<section[^>]*data-vowly-block="${code}"[^>]*>(.*?)</section>`, "s"))?.[1];
  assert.ok(contents, "missing " + code);
  return contents;
}

test("public links start with the actual chapters, photos and greeting, not a catalogue thumbnail", async () => {
  const { PublicInvitation } = await import("@/features/constructor/ui/public-invitation");
  const guest = { name: "Наталья", salutation: "Наташа, привет!", personalLetter: "Мы очень ждём тебя!", magicToken: "test-guest" };
  const page = (initialData, personalizedGuest = null) => {
    setDraft({ ...owner, partnerOneName: "Чужой черновик" });
    return renderToStaticMarkup(createElement(PublicInvitation, { initialData, personalizedGuest }));
  };
  for (const design of selectableEditorialThemes) {
    const data = { ...showcase(design), siteId: "published", postWeddingAutoEnabled: false };
    const first = page(data, guest);
    const ready = render(data, { personalizedGuest: guest });
    assert.deepEqual(blocks(first), blocks(ready), design.slug);
    assert.deepEqual(images(chapter(first,"HERO")), images(chapter(ready,"HERO")), design.slug);
    assert.ok(chapter(first, "WELCOME").includes(guest.personalLetter), design.slug);
    assert.doesNotMatch(first, /Чужой черновик|test-guest/);
    const shared = page(data);
    assert.ok(!shared.includes(guest.personalLetter), design.slug);
    const thanks = page(showcase(design, {}, true));
    assert.deepEqual(blocks(thanks), ["POST_WEDDING"], design.slug);
    assert.doesNotMatch(thanks, /rsvp-form/);
  }
});

test("VOW demo opens with all guest chapters and keeps contact actions illustrative", () => {
  const html = render({ ...demo, coordinatorPhone: owner.coordinatorPhone });
  assert.match(html, /data-edition="vow"/);
  assert.deepEqual(blocks(html), ["HERO", "WELCOME", "CALENDAR", "TIMELINE", "MAP", "TRANSFER", "DRESS_CODE",
    "GALLERY", "WISHLIST", "COORDINATOR", "RSVP", "FAQ", "COUNTDOWN", "FOOTER"]);
  assert.deepEqual(images(chapter(html, "HERO")), [demo.coverPhoto, ...demo.stripPhotos]);
  assert.ok(chapter(html, "CALENDAR").includes(demo.weddingDate));
  assert.equal(chapter(html, "MAP").match(/data-map-route/g)?.length, 1);
  assert.match(chapter(html, "RSVP"), /<input/);
  assert.match(chapter(html, "COUNTDOWN"), /role="timer"/);
  assert.match(chapter(html, "COORDINATOR"), /Позвонить координатору/);
  assert.doesNotMatch(html, /href="(?:tel|sms):/);
  for (const src of [...images(html), ...demo.galleryPhotos]) {
    assert.ok(existsSync(new URL("../public" + src, import.meta.url)), src);
  }
});

test("VOW covers show zero to three chosen prints; the dialogue belongs to three only", () => {
  for (let count = 0; count <= 3; count++) {
    const photos = ["/one.jpg", "/two.jpg", "/three.jpg"].slice(0, count);
    const html = render({
      ...owner, coverPhoto: photos[0] ?? null, heroImageDesktop: null, heroImageMobile: null, stripPhotos: photos.slice(1),
    });
    const cover = chapter(html, "HERO");
    assert.deepEqual(images(cover), photos);
    assert.match(cover, /Антон.*Лена/s);
    for (const line of owner.photoComposer.vowLines) assert.equal(cover.includes(line), count === 3);
    for (const line of demo.photoComposer.vowLines) assert.ok(!html.includes(line));
    if (count === 3) assert.match(cover, /Шёл дождь.*Лена.*Я взял зонт.*Антон/s);
  }
  const noLines = render({ ...owner, photoComposer: { ...owner.photoComposer, vowLines: undefined } });
  assert.doesNotMatch(chapter(noLines, "HERO"), /<blockquote/);
});

test("VOW honours saved order and hidden sections in the workshop and for guests", () => {
  const data = {
    ...owner, blockOrder: [...owner.blockOrder].reverse(), hiddenBlocks: ["WELCOME", "GALLERY", "FOOTER"],
    moduleVisibility: { ...owner.moduleVisibility, MAP: false, TRANSFER: false, RSVP: false },
  };
  for (const options of [{}, { isPublic: false, previewMode: "mobile" }, { isPublic: false, previewMode: "desktop" }]) {
    const html = render(data, options);
    assert.deepEqual(blocks(html), ["HERO", "COUNTDOWN", "FAQ", "COORDINATOR", "WISHLIST", "DRESS_CODE", "TIMELINE", "CALENDAR"]);
    assert.ok(!html.includes(data.invitationText) && !html.includes(data.storyText));
    if (options.previewMode) continue;
    const target = chapter(html, "HERO").match(/href="#([^"]+)"/)?.[1];
    assert.match(target, /COUNTDOWN$/);
    assert.ok(html.includes('id="' + target + '"'));
  }
  const rehearsal = render(data, { isPublic: false, rehearsalLanguage: "RU" });
  assert.deepEqual(blocks(rehearsal), ["RSVP"]);
  assert.match(rehearsal, /data-rsvp-hidden/);
});

test("VOW addresses a couple, shows their individual choices in rehearsal and keeps a text-only story", () => {
  const personalizedGuest = { id: "guest", name: "Олег", partnerName: "Ева", salutation: "Наши друзья!",
    isCouple: true, status: "PENDING", magicToken: "fixture-only" };
  const html = render({ ...owner, galleryPhotos: [], storyText: "Мы встретились в мае." }, { personalizedGuest });
  assert.match(chapter(html, "WELCOME"), /Наши друзья!/);
  // Public replies must wait for saved selections. Rehearsal uses the same component without a request.
  assert.match(chapter(html, "RSVP"), /role="status"/);
  assert.ok(!html.includes(personalizedGuest.magicToken));
  const rehearsal = render(owner, { personalizedGuest, isPublic: false, rehearsalLanguage: "RU" });
  assert.match(chapter(rehearsal, "RSVP"), /aria-label="Олег".*aria-label="Ева"/s);
  assert.match(chapter(html, "GALLERY"), /Мы встретились в мае/);
  assert.deepEqual(images(chapter(html, "GALLERY")), []);
  for (const scheme of ["tel", "sms"]) assert.ok(chapter(html, "COORDINATOR").includes(scheme + ":+79000000000"));
});

test("VOW programme and picker share all illustrations, explicit choices override automatic matching", () => {
  const symbols = [...eventIconCodes, undefined];
  const timelineEvents = symbols.map((icon, i) => ({ id: String(i), time: "16:00", title: "Ужин", icon }));
  const programme = chapter(render({ ...owner, timelineEvents }), "TIMELINE");
  const shape = html => [...html.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)].map(match => match[1]).join("|");
  const rows = [...programme.matchAll(/<li\b[^>]*>(.*?)<\/li>/gs)].map(match => shape(match[1]));
  const picker = symbols.map(icon => shape(renderToStaticMarkup(createElement(ProgramIcon, { theme: "vow", title: "Ужин", icon }))));
  assert.deepEqual(rows, picker);
  assert.equal(new Set(rows.filter(Boolean)).size, eventIconCodes.length - 1);
  assert.equal(rows[symbols.indexOf("none")], "");
  assert.equal(rows.at(-1), rows[symbols.indexOf("dinner")]);
});

test("VOW gratitude uses only the new portrait and its album; the demo has a separate series", () => {
  const data = { ...owner, postWeddingMode: true, postWeddingThankYouText: "Спасибо за вечер!",
    postWeddingHeroImage: null, postWeddingPhotoUrl: "https://example.org/album" };
  const plain = render(data);
  assert.deepEqual(blocks(plain), ["POST_WEDDING"]);
  assert.match(plain, /Спасибо за вечер!/);
  assert.deepEqual(images(plain), []);
  assert.ok(!plain.includes(data.postWeddingPhotoUrl));
  const live = render({ ...data, postWeddingHeroImage: "/after.jpg" });
  assert.deepEqual(images(live), ["/after.jpg"]);
  assert.ok(live.includes(data.postWeddingPhotoUrl));
  const after = showcase(theme, {}, true);
  const sample = render(after);
  assert.deepEqual(blocks(sample), ["POST_WEDDING"]);
  assert.deepEqual(images(sample), [after.postWeddingHeroImage, ...after.galleryPhotos]);
  const before = new Set([...images(render(demo)), ...demo.galleryPhotos]);
  for (const src of images(sample)) {
    assert.ok(!before.has(src), src);
    assert.ok(existsSync(new URL("../public" + src, import.meta.url)), src);
  }
});

test("VOW keeps the introduction unless the couple chooses their visible story, without repeating it", () => {
  const data = { ...owner, invitationText: "Приходите на наш праздник!", storyText: "Мы встретились в трамвае." };
  assert.match(chapter(render(data), "WELCOME"), /Приходите на наш праздник/);
  const shared = { ...data, photoComposer: { ...owner.photoComposer, vowStoryIntro: true } };
  for (const galleryPhotos of [[], owner.galleryPhotos]) {
    const html = render({ ...shared, galleryPhotos });
    assert.match(chapter(html, "WELCOME"), /Мы встретились в трамвае/);
    assert.equal(html.split(shared.storyText).length, 2);
    assert.ok(!html.includes(data.invitationText));
    assert.equal(blocks(html).includes("GALLERY"), !!galleryPhotos.length);
    if (galleryPhotos.length) assert.ok(images(chapter(html, "GALLERY")).length > 0);
  }
  for (const overrides of [{ hiddenBlocks: ["GALLERY"] }, { storyText: "  " }]) {
    const html = render({ ...shared, ...overrides });
    assert.ok(chapter(html, "WELCOME").includes(data.invitationText));
    assert.ok(!html.includes(data.storyText));
  }
});

test("VOW letters are personal, keep paragraphs and leave the album story for the recipient", () => {
  const data = { ...owner, galleryPhotos: [], storyText: "У города есть наш секрет.",
    photoComposer: { ...owner.photoComposer, vowStoryIntro: true } };
  const invited = { id: "guest", name: "Ольга", salutation: "Оля!", isCouple: false, status: "PENDING" };
  const personalLetter = "Ты познакомила нас.\n\nСпасибо <Оля>!";
  const options = { personalizedGuest: { ...invited, personalLetter } };
  const html = render(data, options);
  assert.match(chapter(html, "WELCOME"), /Оля!.*Ты познакомила нас\.\n\nСпасибо &lt;Оля&gt;!/s);
  assert.match(html, /data-long="true"[^>]+data-vowly-block="WELCOME"/);
  assert.ok(chapter(html, "GALLERY").includes(data.storyText));
  assert.equal(html.split(data.storyText).length, 2);
  const noLetter = render(data, { personalizedGuest: invited });
  assert.match(chapter(noLetter, "WELCOME"), /Оля!.*У города есть наш секрет/s);
  const hidden = render({ ...data, hiddenBlocks: ["WELCOME"] }, options);
  assert.ok(chapter(hidden, "GALLERY").includes(data.storyText));
  for (const view of [hidden, noLetter, render(data), render({ ...data, postWeddingMode: true }, options)]) {
    assert.ok(!view.includes("Ты познакомила нас"));
  }
});

for (const design of selectableEditorialThemes) {
  test(design.slug + ": only the addressed invitation replaces its introduction", () => {
    const data = { ...showcase(design), siteId: "letters-test", blockHeadings: {},
      invitationText: "Будем праздновать вместе!", hiddenBlocks: [] };
    const invited = { id: "guest", name: "Ольга", partnerName: "Иван", salutation: "Оля и Ваня!",
      isCouple: true, status: "PENDING" };
    const personalLetter = "Очень ждём вас обоих!\n\nДо скорой встречи.";
    const options = { personalizedGuest: { ...invited, personalLetter } };
    const personal = render(data, options);
    // Designs may accent words and wrap each paragraph in its own element.
    const visible = personal.replace(/<[^>]*>/g, "").replace(/\s+/g, "");
    assert.ok(visible.includes(invited.salutation.replaceAll(" ", "")), "custom greeting");
    assert.equal(visible.split(personalLetter.replace(/\s+/g, "")).length, 2, "one complete letter");
    assert.ok(!personal.includes(data.invitationText));
    const other = render(data, { personalizedGuest: { ...invited, id: "other", name: "Елена",
      isCouple: false, salutation: "Лена!" } });
    assert.ok(other.includes("Лена!") && other.includes(data.invitationText));
    const shared = render(data);
    assert.ok(shared.includes(data.invitationText) && !shared.includes(invited.salutation));
    for (const html of [other, shared, render({ ...data, hiddenBlocks: ["WELCOME"] }, options),
      render({ ...data, postWeddingMode: true }, options)]) {
      assert.ok(!html.includes("Очень ждём вас обоих!"));
    }
  });
}

const tableTheme = editorialThemes.find(item => item.slug === "vashe-mesto");
const tableDemo = showcase(tableTheme);
const tableOwner = {
  ...tableDemo, siteId: "table-fixture", partnerOneName: "Сергей", partnerTwoName: "Юлия",
  blockHeadings: {}, coordinatorPhone: "+7 (900) 000-00-00",
};

test("TABLE completes one timed fold after one trigger without more scrolling", async (t) => {
  const { foldAt, playFold } = await import("@/invitations/table/fold");
  const frames = new Map();
  let id = 0;
  globalThis.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  globalThis.cancelAnimationFrame = key => frames.delete(key);
  t.after(() => { delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame; });
  const poses = [];
  playFold(pose => poses.push(pose));
  for (const ms of [0, 60, 170, 375, 640, 810, 1050, 1130]) {
    assert.equal(frames.size, 1);
    const [[key, frame]] = frames;
    frames.delete(key);
    frame(3800 + ms);
  }
  assert.equal(frames.size, 0);
  assert.deepEqual(poses[0], {opening:0,turn:0,bend:0,reveal:0,done:false});
  assert.deepEqual(poses.at(-1), {opening:1,turn:1,bend:0,reveal:1,done:true});
  assert.deepEqual(poses.at(-1), foldAt(5000));
  assert.ok(poses[4].bend > 0 && poses[4].reveal < 1);
  for (let i=1;i<poses.length;i++) {
    for (const key of ["opening","turn","reveal"]) assert.ok(poses[i][key] >= poses[i-1][key]);
  }
  const cancel = playFold(assert.fail);
  cancel();
  assert.equal(frames.size, 0);
});

test("TABLE renders the public sample with a working itinerary and illustrative contacts", () => {
  const html = render({ ...tableDemo, coordinatorPhone: tableOwner.coordinatorPhone });
  assert.match(html, /data-edition="table"/);
  assert.deepEqual(blocks(html), ["HERO", ...tableDemo.blockOrder, "FOOTER"]);
  assert.deepEqual(new Set(images(chapter(html, "HERO"))), new Set([tableDemo.coverPhoto]));
  assert.equal(chapter(html, "MAP").match(/data-map-route/g)?.length, 1);
  assert.ok(chapter(html, "TRANSFER").includes(tableDemo.transferMeetingPoint));
  for (const { title } of tableDemo.timelineEvents) assert.ok(chapter(html, "TIMELINE").includes(title));
  assert.deepEqual(images(chapter(html, "DRESS_CODE")), tableDemo.dressMoodboard);
  assert.match(chapter(html, "GALLERY"), /aria-haspopup="dialog"/);
  assert.match(chapter(html, "COORDINATOR"), /Позвонить координатору/);
  assert.doesNotMatch(html, /href="(?:tel|sms):/);
  assert.match(chapter(html, "RSVP"), /<input/);
  assert.equal(chapter(html, "FAQ").match(/<summary\b/g)?.length, tableDemo.faqItems.length);
  for (const src of [...images(html), ...tableDemo.galleryPhotos]) {
    assert.ok(existsSync(new URL("../public" + src, import.meta.url)), src);
  }
});

test("TABLE keeps the letter first and respects the saved order and hidden controls on all surfaces", () => {
  const data = {
    ...tableOwner, coverPhoto: null, heroImageDesktop: null, heroImageMobile: null,
    blockOrder: [...tableOwner.blockOrder].reverse(), hiddenBlocks: ["GALLERY", "FOOTER"],
    moduleVisibility: { ...tableOwner.moduleVisibility, MAP: false, TRANSFER: false, RSVP: false },
  };
  for (const options of [{}, { isPublic: false, previewMode: "mobile" }, { isPublic: false, previewMode: "desktop" }]) {
    const html = render(data, options);
    assert.deepEqual(blocks(html), ["HERO", "WELCOME", "COUNTDOWN", "FAQ", "COORDINATOR", "WISHLIST",
      "DRESS_CODE", "TIMELINE", "CALENDAR"]);
    assert.deepEqual(images(chapter(html, "HERO")), []);
    assert.match(chapter(html, "HERO"), /Сергей.*Юлия/s);
    assert.ok(!html.includes(data.storyText) && !html.includes(data.venueAddress));
    for (const scheme of ["tel", "sms"]) assert.ok(chapter(html, "COORDINATOR").includes(scheme + ":+79000000000"));
  }
  const rehearsal = render(data, { isPublic: false, rehearsalLanguage: "RU" });
  assert.deepEqual(blocks(rehearsal), ["RSVP"]);
  assert.match(rehearsal, /data-rsvp-hidden/);
});

test("TABLE only puts the private letter in the addressed invitation and keeps the shared story once", () => {
  const data = {
    ...tableOwner, galleryPhotos: [], storyText: "Сначала мы делили один зонт.",
    invitationText: "Ждём вас в саду!", photoComposer: { ...tableOwner.photoComposer, vowStoryIntro: true },
  };
  const guest = { id: "pair", name: "Марта", partnerName: "Леонид", salutation: "Марта и Лёня!",
    isCouple: true, status: "PENDING", magicToken: "private-token", personalLetter: "Вы нас познакомили.\n\nСпасибо <вам>!" };
  const addressed = render(data, { personalizedGuest: guest });
  assert.match(chapter(addressed, "WELCOME"), /Марта и Лёня!.*Вы нас познакомили\.\n\nСпасибо &lt;вам&gt;!/s);
  assert.ok(chapter(addressed, "GALLERY").includes(data.storyText));
  assert.equal(addressed.split(data.storyText).length, 2);
  assert.deepEqual(images(chapter(addressed, "GALLERY")), []);
  assert.match(chapter(addressed, "RSVP"), /role="status"/);
  assert.ok(!addressed.includes(guest.magicToken));
  const rehearsal = render(data, { isPublic: false, rehearsalLanguage: "RU", personalizedGuest: guest });
  assert.match(chapter(rehearsal, "RSVP"), /aria-label="Марта".*aria-label="Леонид"/s);

  const shared = render(data);
  assert.ok(chapter(shared, "WELCOME").includes(data.storyText));
  assert.equal(shared.split(data.storyText).length, 2);
  assert.ok(!blocks(shared).includes("GALLERY"));
  const hidden = render({ ...data, hiddenBlocks: ["WELCOME"] }, { personalizedGuest: guest });
  assert.ok(!blocks(hidden).includes("WELCOME"));
  assert.ok(chapter(hidden, "GALLERY").includes(data.storyText));
  const fallback = render({ ...data, hiddenBlocks: ["GALLERY"] });
  assert.ok(chapter(fallback, "WELCOME").includes(data.invitationText));
  for (const html of [shared, hidden, fallback, render({ ...data, postWeddingMode: true }, { personalizedGuest: guest })]) {
    assert.doesNotMatch(html, /Вы нас познакомили|private-token/);
  }
});

test("TABLE can show the date and timer independently and never rolls an invalid date into March", () => {
  const data = { ...tableOwner, weddingDate: "2028-02-29", ceremonyTime: "16:00" };
  const date = chapter(render(data), "CALENDAR");
  assert.match(date, /<time\b[^>]*datetime="2028-02-29"[^>]*>29 февраля 2028/i);
  assert.match(date, /aria-current="date"[^>]*>29</);
  assert.doesNotMatch(date, /Сохранить дату/);
  const noTime = render({ ...data, ceremonyTime: "25:61" });
  assert.doesNotMatch(chapter(noTime, "CALENDAR"), /Сохранить дату/);
  assert.ok(!blocks(noTime).includes("COUNTDOWN"));
  const timer = render({ ...data, hiddenBlocks: ["CALENDAR"] });
  assert.match(chapter(timer, "COUNTDOWN"), /role="timer"/);
  assert.ok(!blocks(timer).includes("CALENDAR"));
  const invalid = blocks(render({ ...data, weddingDate: "2027-02-29" }));
  assert.ok(!invalid.includes("CALENDAR") && !invalid.includes("COUNTDOWN"));
});

test("TABLE replaces all guest chapters with gratitude and only the wedding album", () => {
  const data = { ...tableOwner, postWeddingThankYouText: "Спасибо за этот ужин!",
    postWeddingHeroImage: null, postWeddingPhotoUrl: "https://example.org/album" };
  const preview = render(data, { isPublic: false, previewAfterWedding: true });
  assert.deepEqual(blocks(preview), ["POST_WEDDING"]);
  assert.ok(preview.includes(data.postWeddingThankYouText));
  assert.deepEqual(images(preview), []);
  assert.ok(!preview.includes(data.postWeddingPhotoUrl));
  const published = render({ ...data, postWeddingMode: true, postWeddingHeroImage: "/after.jpg" });
  assert.deepEqual(blocks(published), ["POST_WEDDING"]);
  assert.deepEqual(images(published), ["/after.jpg"]);
  assert.ok(published.includes(data.postWeddingPhotoUrl));
  const example = showcase(tableTheme, {}, true);
  const album = images(render(example));
  assert.deepEqual(album, [example.postWeddingHeroImage, ...example.galleryPhotos]);
  for (const src of album) assert.ok(existsSync(new URL("../public" + src, import.meta.url)), src);
});

const windowsTheme = editorialThemes.find(item => item.slug === "okna-naprotiv");
const windowsDemo = showcase(windowsTheme);
const windowsOwner = {
  ...windowsDemo, siteId: "windows-fixture", partnerOneName: "Саша", partnerTwoName: "Ева",
  blockHeadings: {}, coordinatorPhone: "+7 (900) 000-00-00",
};

test("WINDOWS sample carries the couple, photographs, directions and programme without live contact links", () => {
  const html = render({ ...windowsDemo, coordinatorPhone: windowsOwner.coordinatorPhone });
  assert.match(html, /data-edition="windows"/);
  assert.deepEqual(blocks(html), ["HERO", ...windowsDemo.blockOrder, "FOOTER"]);
  const hero = chapter(html, "HERO");
  assert.match(hero, /data-picture="true"/);
  assert.ok(hero.includes(windowsDemo.partnerOneName) && hero.includes(windowsDemo.partnerTwoName));
  assert.ok(images(hero).includes(windowsDemo.coverPhoto));
  assert.match(chapter(html, "GALLERY"), /aria-haspopup="dialog"/);
  assert.ok(images(chapter(html, "GALLERY")).includes(windowsDemo.galleryPhotos[0]));
  assert.deepEqual(images(chapter(html, "DRESS_CODE")), windowsDemo.dressMoodboard);
  assert.ok(chapter(html, "MAP").includes(windowsDemo.venueAddress));
  assert.doesNotMatch(chapter(html, "MAP"), /data-map-route/);
  assert.match(chapter(render(windowsOwner), "MAP"), /data-map-route/);
  for (const text of [windowsDemo.transferTime, windowsDemo.transferMeetingPoint, windowsDemo.transferDescription]) {
    assert.ok(chapter(html, "TRANSFER").includes(text));
  }
  for (const { title } of windowsDemo.timelineEvents) assert.ok(chapter(html, "TIMELINE").includes(title));
  const faq = chapter(html, "FAQ");
  for (const { question, answer } of windowsDemo.faqItems) {
    assert.ok(faq.includes(question) && faq.includes(answer));
  }
  assert.ok(chapter(html, "COORDINATOR").includes(windowsDemo.coordinatorName));
  assert.doesNotMatch(html, /href="(?:tel|sms):/);
  for (const src of [...images(html), ...windowsDemo.galleryPhotos]) {
    assert.ok(existsSync(new URL("../public" + src, import.meta.url)), src);
  }
});

test("WINDOWS keeps the saved chapter order and optional cover across the public and studio views", () => {
  const data = {
    ...windowsOwner, coverPhoto: null, heroImageDesktop: null, heroImageMobile: null,
    blockOrder: [...windowsOwner.blockOrder].reverse(), hiddenBlocks: ["GALLERY", "FOOTER"],
    moduleVisibility: { ...windowsOwner.moduleVisibility, MAP: false, TRANSFER: false, RSVP: false },
  };
  for (const options of [{}, { isPublic: false, previewMode: "mobile" }, { isPublic: false, previewMode: "desktop" }]) {
    const html = render(data, options);
    assert.deepEqual(blocks(html), ["HERO", "WELCOME", "COUNTDOWN", "FAQ", "COORDINATOR", "WISHLIST",
      "DRESS_CODE", "TIMELINE", "CALENDAR"]);
    assert.ok(!images(html).includes(windowsDemo.coverPhoto));
    const cover = chapter(html, "HERO");
    assert.match(cover, /data-picture="false"/);
    assert.deepEqual(images(cover), []);
    assert.ok(cover.includes(data.partnerOneName) && cover.includes(data.partnerTwoName));
    assert.ok(!html.includes(data.storyText) && !html.includes(data.venueAddress));
    assert.match(chapter(html, "COORDINATOR"), /href="tel:/);
  }
  const rehearsal = render(data, { isPublic: false, rehearsalLanguage: "RU" });
  assert.deepEqual(blocks(rehearsal), ["RSVP"]);
  assert.match(rehearsal, /data-rsvp-hidden/);
});

test("WINDOWS personal letters leave one shared story and never follow a different guest or a hidden greeting", () => {
  const data = {
    ...windowsOwner, invitationText: "Приходите на наш праздник!", storyText: "Мы встретились на набережной.",
    galleryPhotos: [], photoComposer: { ...windowsOwner.photoComposer, vowStoryIntro: true },
  };
  const guest = { id: "guest-one", name: "Катя", salutation: "Милая Катя!", isCouple: false, status: "PENDING",
    magicToken: "fixture-private-link", personalLetter: "Помнишь тот вечер?\n\nСпасибо <тебе>!" };
  const addressed = render(data, { personalizedGuest: guest });
  assert.match(chapter(addressed, "WELCOME"), /Милая Катя!.*Помнишь тот вечер\?\n\nСпасибо &lt;тебе&gt;!/s);
  assert.ok(chapter(addressed, "GALLERY").includes(data.storyText));
  assert.equal(addressed.split(data.storyText).length, 2);
  assert.deepEqual(images(chapter(addressed, "GALLERY")), []);
  assert.ok(!addressed.includes(guest.magicToken));
  const shared = render(data);
  const other = render(data, { personalizedGuest: { ...guest, id: "guest-two", name: "Сева", salutation: "Сева!",
    personalLetter: "", magicToken: "fixture-private-link-two" } });
  assert.match(chapter(other, "WELCOME"), /Сева!/);
  for (const html of [shared, other]) {
    assert.ok(chapter(html, "WELCOME").includes(data.storyText));
    assert.ok(!blocks(html).includes("GALLERY"));
  }
  const hidden = render({ ...data, hiddenBlocks: ["WELCOME"] }, { personalizedGuest: guest });
  assert.ok(!blocks(hidden).includes("WELCOME"));
  assert.ok(chapter(hidden, "GALLERY").includes(data.storyText));
  const fallback = render({ ...data, hiddenBlocks: ["GALLERY"] });
  assert.ok(chapter(fallback, "WELCOME").includes(data.invitationText));
  for (const html of [shared, other, hidden, fallback, render({ ...data, postWeddingMode: true }, { personalizedGuest: guest })]) {
    assert.doesNotMatch(html, /Помнишь тот вечер|fixture-private-link/);
  }
});

test("WINDOWS exposes a single answer per guest and keeps published personal answers behind loading", () => {
  const open = chapter(render(windowsOwner), "RSVP");
  assert.match(open, /autocomplete="name"/i);
  assert.equal(open.match(/aria-pressed="false"/g)?.length, 2);
  const pair = { id: "pair", name: "Галя", partnerName: "Андрей", isCouple: true, status: "PENDING", magicToken: "private-fixture" };
  const live = chapter(render(windowsOwner, { personalizedGuest: pair }), "RSVP");
  assert.match(live, /role="status"/);
  assert.doesNotMatch(live, /private-fixture|aria-pressed/);
  const rehearsal = render(windowsOwner, { isPublic: false, rehearsalLanguage: "RU", personalizedGuest: pair });
  assert.deepEqual(blocks(rehearsal), ["RSVP"]);
  assert.match(rehearsal, /aria-label="Галя".*aria-label="Андрей"/s);
  assert.equal(rehearsal.match(/aria-pressed="false"/g)?.length, 3);
  assert.doesNotMatch(rehearsal, /private-fixture|autocomplete="name"|aria-pressed="true"/i);
});

test("WINDOWS calendar and timer are independent and ignore impossible dates", () => {
  const data = { ...windowsOwner, weddingDate: "2028-02-29", ceremonyTime: "16:30" };
  const noTime = blocks(render({ ...data, ceremonyTime: "25:61" }));
  assert.ok(noTime.includes("CALENDAR") && !noTime.includes("COUNTDOWN"));
  const timer = blocks(render({ ...data, hiddenBlocks: ["CALENDAR"] }));
  assert.ok(timer.includes("COUNTDOWN") && !timer.includes("CALENDAR"));
  const invalid = blocks(render({ ...data, weddingDate: "2027-02-29" }));
  assert.ok(!invalid.includes("CALENDAR") && !invalid.includes("COUNTDOWN"));
});

test("WINDOWS after the wedding replaces the invitation with thanks and the designated wedding album", () => {
  const data = { ...windowsOwner, postWeddingThankYouText: "Спасибо, что были у нас!",
    postWeddingHeroImage: null, postWeddingPhotoUrl: "https://example.org/our-wedding" };
  const preview = render(data, { isPublic: false, previewAfterWedding: true });
  assert.deepEqual(blocks(preview), ["POST_WEDDING"]);
  assert.ok(preview.includes(data.postWeddingThankYouText));
  assert.deepEqual(images(preview), []);
  assert.ok(!preview.includes(data.postWeddingPhotoUrl));
  const live = render({ ...data, postWeddingMode: true, postWeddingHeroImage: "/morning.jpg" });
  assert.deepEqual(blocks(live), ["POST_WEDDING"]);
  assert.deepEqual(images(live), ["/morning.jpg"]);
  assert.ok(live.includes(data.postWeddingPhotoUrl));
  const sample = showcase(windowsTheme, {}, true);
  const album = images(render(sample));
  assert.deepEqual(album, [sample.postWeddingHeroImage, ...sample.galleryPhotos]);
  for (const src of album) assert.ok(existsSync(new URL("../public" + src, import.meta.url)), src);
});

const kissTheme = editorialThemes.find(item => item.slug === "gorko");
const kiss = showcase(kissTheme, {count:0});

test("KISS keeps the poster, calendar, full programme and reply accessible before the first tap", () => {
  const view = render(kiss);
  assert.match(view, /data-edition="kiss"/);
  assert.deepEqual(blocks(view), ["HERO", ...kiss.blockOrder, "FOOTER"]);
  const poster=chapter(view, "HERO");
  assert.match(poster, /aria-label="Горько!"/);
  assert.match(poster, /data-picture="false" data-pose="still"/);
  assert.deepEqual(images(poster), ["dance","turn","swing","kiss"].map(x=>"/invitations/kiss/"+x+".webp"));
  assert.ok(images(poster).every(path=>existsSync("public"+path)));
  assert.match(chapter(view,"CALENDAR"), /aria-current="date">17<\/td>/);
  assert.doesNotMatch(chapter(view,"RSVP")+poster, /17\.07\.2027|17 июля/);
  assert.ok(chapter(view,"RSVP").includes("Придёте на свадьбу?"));
  assert.doesNotMatch(view,/href="(?:tel|sms):|data-map-route/);
  for(const event of kiss.timelineEvents) assert.ok(chapter(view, "TIMELINE").includes(event.title));
});

test("KISS changes poses on its own clock, then returns to the cover", async () => {
  const {poseAt,end}=await import("@/invitations/kiss/celebration");
  assert.deepEqual([-1,0,255,488,640,850,2980,3300,end,end+5000].map(poseAt),
    ["still","dance","turn","swing","dance","kiss","kiss","dance","still","still"]);
});

test("KISS carries the crop through the studio, isolates the personal message and replaces the whole poster after the wedding", () => {
  const portrait=showcase(kissTheme,{count:1});
  const data={...portrait,siteId:"kiss-fixture",blockOrder:[...kiss.blockOrder].reverse(),hiddenBlocks:["FOOTER"],moduleVisibility:{...portrait.moduleVisibility,TRANSFER:false},
    photoComposer:{...portrait.photoComposer,vowStoryIntro:true}};
  const guest={id:"two",name:"Таня",partnerName:"Гриша",salutation:"Мои дорогие!",isCouple:true,status:"PENDING",
    magicToken:"fixture-two",personalLetter:"Спасибо, что познакомили нас!"};
  for(const options of [{},{isPublic:false,previewMode:"mobile"},{isPublic:false,previewMode:"desktop"}]){
    const html=render(data,options);
    const hero=chapter(html,"HERO");
    assert.ok(images(hero).includes(portrait.coverPhoto));
    assert.deepEqual(blocks(html),["HERO","WELCOME",...data.blockOrder.filter(x=>!["WELCOME","TRANSFER"].includes(x))]);
    assert.ok(!html.includes(guest.personalLetter));
  }
  const addressed=render(data,{personalizedGuest:guest});
  assert.ok(chapter(addressed,"WELCOME").includes(guest.personalLetter));
  assert.ok(chapter(addressed,"GALLERY").includes(data.storyText));
  assert.match(chapter(addressed,"RSVP"),/role="status"/);
  const rehearsal=render(data,{isPublic:false,rehearsalLanguage:"RU",personalizedGuest:guest});
  assert.match(chapter(rehearsal,"RSVP"),/aria-label="Таня".*aria-label="Гриша"/s);
  const shared=render(data);
  assert.equal(shared.split(data.storyText).length,2);
  const thanks=render(showcase(kissTheme,{},true),{previewAfterWedding:true,isPublic:false});
  assert.deepEqual(blocks(thanks),["POST_WEDDING"]);
  assert.ok(images(thanks).includes("/invitations/kiss/after.webp"));
  assert.doesNotMatch(thanks,/data-cel|aria-label="Горько!"|rsvp-form/);
});

const lakeTheme = editorialThemes.find(item => item.slug === "dva-lebedya");
const lake = showcase(lakeTheme, {count:0});

test("LAKE keeps the lake, calendar, full programme and reply accessible before the first tap", () => {
  const view = render(lake);
  assert.match(view, /data-edition="lake"/);
  assert.deepEqual(blocks(view), ["HERO", ...lake.blockOrder, "FOOTER"]);
  const poster=chapter(view, "HERO");
  assert.match(poster, /aria-label="Коснитесь воды"/);
  assert.match(poster, /data-picture="false" data-together="false"/);
  assert.match(poster, /data-swan="left".*data-swan="right"/s);
  assert.deepEqual(images(poster), []);
  for(const name of ["shore","water","left","left-wave","right","right-wave"]) {
    assert.ok(existsSync("public/invitations/lake/"+name+".webp"));
  }
  assert.match(chapter(view,"CALENDAR"), /aria-current="date">21<\/td>/);
  assert.doesNotMatch(chapter(view,"CALENDAR"), /Сохранить дату/);
  assert.doesNotMatch(chapter(view,"RSVP")+poster, /21\.08\.2027|21 августа/);
  assert.ok(chapter(view,"RSVP").includes("Придёте на свадьбу?"));
  assert.doesNotMatch(view,/href="(?:tel|sms):|data-map-route/);
  for(const event of lake.timelineEvents) assert.ok(chapter(view, "TIMELINE").includes(event.title));
});

test("LAKE carries the crop through the studio, isolates the personal message and replaces the water scene after the wedding", () => {
  const portrait=showcase(lakeTheme,{count:1});
  const data={...portrait,siteId:"lake-fixture",blockOrder:[...lake.blockOrder].reverse(),hiddenBlocks:["FOOTER"],moduleVisibility:{...portrait.moduleVisibility,TRANSFER:false},
    photoComposer:{...portrait.photoComposer,vowStoryIntro:true}};
  const guest={id:"two",name:"Таня",partnerName:"Гриша",salutation:"Мои дорогие!",isCouple:true,status:"PENDING",
    magicToken:"fixture-two",personalLetter:"Спасибо, что познакомили нас!"};
  for(const options of [{},{isPublic:false,previewMode:"mobile"},{isPublic:false,previewMode:"desktop"}]){
    const html=render(data,options);
    const hero=chapter(html,"HERO");
    assert.deepEqual(images(hero),Array(4).fill(portrait.coverPhoto));
    assert.doesNotMatch(hero, /data-swan=/);
    assert.equal(hero.includes("Коснитесь воды"), options.isPublic !== false);
    assert.deepEqual(blocks(html),["HERO","WELCOME",...data.blockOrder.filter(x=>!["WELCOME","TRANSFER"].includes(x))]);
    assert.ok(!html.includes(guest.personalLetter));
  }
  const addressed=render(data,{personalizedGuest:guest});
  assert.ok(chapter(addressed,"WELCOME").includes(guest.personalLetter));
  assert.ok(chapter(addressed,"GALLERY").includes(data.storyText));
  assert.match(chapter(addressed,"RSVP"),/role="status"/);
  const rehearsal=render(data,{isPublic:false,rehearsalLanguage:"RU",personalizedGuest:guest});
  assert.match(chapter(rehearsal,"RSVP"),/aria-label="Таня — Буду".*aria-label="Гриша — Не смогу"/s);
  const shared=render(data);
  assert.equal(shared.split(data.storyText).length,2);
  const thanks=render(showcase(lakeTheme,{},true),{previewAfterWedding:true,isPublic:false});
  assert.deepEqual(blocks(thanks),["POST_WEDDING"]);
  assert.ok(images(thanks).includes("/invitations/lake/after.webp"));
  assert.doesNotMatch(thanks,/data-swan|aria-label="Коснитесь воды"|rsvp-form/);
});

const bloomTheme=editorialThemes.find(item=>item.slug==="v-tsvetu");
const bloom=showcase(bloomTheme,{count:0});

test("BLOOM needs no tap, offers a flower in three chapters and a keepsake independent of RSVP",async()=>{
  const html=render(bloom);
  assert.deepEqual(blocks(html),["HERO",...bloom.blockOrder,"FOOTER"]);
  const cover=chapter(html,"HERO");
  assert.match(cover,/data-picture="false"/);
  assert.doesNotMatch(cover,/<button|12 июня|12\.06/);
  assert.match(cover,/Миша.*Варя/s);
  assert.match(chapter(html,"CALENDAR"),/aria-current="date">12<\/td>/);
  for(const [i,name] of ["WELCOME","GALLERY","DRESS_CODE"].entries()){
    assert.ok(chapter(html,name).includes('data-pick="'+i+'"'));
  }
  assert.match(html,/<footer[^>]*data-vowly-block="FOOTER".*<canvas.*Посмотреть открытку/s);
  assert.match(chapter(html,"RSVP"),/Придёте на свадьбу/);
  const {stops}=await import("@/invitations/bloom/garden");
  assert.deepEqual(stops(["MAP","DRESS_CODE","GALLERY","FAQ"]),["DRESS_CODE","GALLERY"]);
  const noForm=render({...bloom,moduleVisibility:{...bloom.moduleVisibility,RSVP:false}});
  assert.doesNotMatch(noForm,/data-vowly-block="RSVP"/);
  assert.match(noForm,/Посмотреть открытку/);
  for(const name of ["sky","bouquet","daisy","poppy","buttercup","cosmos","bow","stems"]){
    assert.ok(existsSync("public/invitations/bloom/"+name+".webp"));
  }
});

test("BLOOM honors the edited crop, disabled footer, optional letter, guest choices and album",()=>{
  const portrait=showcase(bloomTheme,{count:1});
  const data={...portrait,siteId:"bloom-fixture",blockOrder:[...bloom.blockOrder].reverse(),
    hiddenBlocks:["FOOTER"],moduleVisibility:{...portrait.moduleVisibility,TRANSFER:false},
    photoComposer:{...portrait.photoComposer,vowStoryIntro:true}};
  const guest={id:"two",name:"Таня",partnerName:"Гриша",salutation:"Мои дорогие!",isCouple:true,
    magicToken:"fixture-two",status:"PENDING",personalLetter:"Спасибо, что познакомили нас!"};
  for(const options of [{},{isPublic:false,previewMode:"mobile"},{isPublic:false,previewMode:"desktop"}]){
    const html=render(data,options);
    assert.ok(images(chapter(html,"HERO")).includes(portrait.coverPhoto));
    assert.deepEqual(blocks(html),["HERO","WELCOME",...data.blockOrder.filter(x=>!["WELCOME","TRANSFER"].includes(x))]);
    assert.doesNotMatch(html,/data-pick|Посмотреть открытку/);
    assert.ok(!html.includes(guest.personalLetter));
  }
  const addressed=render(data,{personalizedGuest:guest});
  assert.ok(chapter(addressed,"WELCOME").includes(guest.personalLetter));
  assert.ok(chapter(addressed,"GALLERY").includes(data.storyText));
  const rehearsal=render(data,{isPublic:false,rehearsalLanguage:"RU",personalizedGuest:guest});
  assert.match(chapter(rehearsal,"RSVP"),/Будем вдвоём.*Придёт Таня.*Придёт Гриша.*В этот раз не сможем/s);
  const thanks=render(showcase(bloomTheme,{},true),{previewAfterWedding:true,isPublic:false});
  assert.deepEqual(blocks(thanks),["POST_WEDDING"]);
  assert.ok(images(thanks).includes("/invitations/bloom/after.webp"));
  assert.doesNotMatch(thanks,/data-pick|rsvp-form|<canvas/);
});

test("LUNA opens on the painting and preserves the authored order, photo and reply state", () => {
  const theme = editorialThemes.find(item => item.slug === "do-luny-i-obratno");
  const plain = showcase(theme, { count: 0 });
  const html = render(plain);
  assert.match(html, /data-edition="luna"/);
  assert.deepEqual(blocks(html), ["HERO", ...plain.blockOrder, "FOOTER"]);
  const hero = chapter(html, "HERO");
  assert.ok(hero.includes("Лёва") && hero.includes("Алиса"));
  assert.ok(!hero.includes("/invitations/luna/couple.webp"));
  assert.match(chapter(html, "RSVP"), /Придёте на свадьбу/);

  const portrait = showcase(theme, { count: 1 });
  const edited = {
    ...portrait, siteId: "luna-fixture", blockOrder: [...portrait.blockOrder].reverse(),
    hiddenBlocks: ["FOOTER"], moduleVisibility: { ...portrait.moduleVisibility, TRANSFER: false },
  };
  for (const options of [{}, { isPublic: false, previewMode: "mobile" }, { isPublic: false, previewMode: "desktop" }]) {
    const view = render(edited, options);
    assert.ok(chapter(view, "HERO").includes(portrait.coverPhoto));
    assert.deepEqual(blocks(view), ["HERO", "WELCOME", ...edited.blockOrder.filter(x => !["WELCOME", "TRANSFER"].includes(x))]);
  }
  const guest = { id: "two", name: "Таня", partnerName: "Гриша", salutation: "Мои дорогие!",
    isCouple: true, magicToken: "fixture-two", status: "PENDING", personalLetter: "Вы нас познакомили!" };
  const addressed = render(edited, { personalizedGuest: guest });
  assert.ok(chapter(addressed, "WELCOME").includes(guest.personalLetter));
  const rehearsal = render(edited, { isPublic: false, rehearsalLanguage: "RU", personalizedGuest: guest });
  assert.deepEqual(blocks(rehearsal), ["RSVP"]);
  const form = chapter(rehearsal, "RSVP");
  assert.ok(form.includes(guest.name) && form.includes(guest.partnerName));
  const after = render(showcase(theme, {}, true), { previewAfterWedding: true, isPublic: false });
  assert.deepEqual(blocks(after), ["POST_WEDDING"]);
  assert.ok(after.includes("/invitations/luna/after.webp"));
  assert.doesNotMatch(after, /rsvp-form/);
});

test("The six illustrated invitations keep the date, one attendance question and the couple’s own words", () => {
  const pair = { id: "pair", name: "Анастасия", partnerName: "Константин", isCouple: true,
    magicToken: "fixture-pair", status: "PENDING" };
  const invited = { isPublic: false, rehearsalLanguage: "RU", personalizedGuest: pair };
  const moon = editorialThemes.find(item => item.slug === "do-luny-i-obratno");
  for (const design of [tableTheme, windowsTheme, kissTheme, lakeTheme, bloomTheme, moon]) {
    const example = showcase(design);
    const date = chapter(render(example), "CALENDAR");
    assert.match(date, /aria-current="date"/);
    assert.doesNotMatch(date, /Сохранить дату|Добавить в календарь/);
    const data = { ...example, siteId: "invitation-fixture", blockHeadings: {} };
    const form = chapter(render(data, invited), "RSVP");
    assert.equal(form.match(/Придёте на свадьбу\?/g)?.length, 1, design.slug);
    assert.doesNotMatch(form, /Кто придёт\?|>Участие<|R·S·V·P|>RSVP<|autocomplete="name"/i);
    for (const name of [pair.name, pair.partnerName]) assert.ok(form.includes(name));
    const single = chapter(render(data, { ...invited, personalizedGuest: { ...pair, isCouple: false, partnerName: "" } }), "RSVP");
    assert.doesNotMatch(single, /Будем вдвоём|Константин|autocomplete="name"/i);
    const personal = { ...data, rsvpQuestionSettings: { ...data.rsvpQuestionSettings,
      labels: { attendance: "Потанцуем вместе?", couple: "Отметьте свой вариант" } } };
    const custom = chapter(render(personal, invited), "RSVP");
    assert.match(custom, /Потанцуем вместе\?.*Отметьте свой вариант/s);
    assert.doesNotMatch(custom, /Придёте на свадьбу/);
  }
});

test("Every listed design honours both editors and asks a couple only once", () => {
  const guest = { id:"pair", name:"Ирина", partnerName:"Павел", status:"PENDING", isCouple:true, magicToken:"" };
  const invited = { isPublic:false, rehearsalLanguage:"RU", personalizedGuest:guest };
  for (const design of selectableEditorialThemes) {
    const example = showcase(design);
    const data = { ...example, siteId:"fixture", blockHeadings:{},
      rsvpQuestionSettings:{ ...example.rsvpQuestionSettings, labels:{} } };
    const form = v => chapter(render(v, invited), "RSVP").replace(/<\/?i>/g, "");
    const standard = form(data);
    assert.equal(standard.match(/Придёте на свадьбу\?/g)?.length, 1, design.slug);
    assert.doesNotMatch(standard,/Кто сможет быть с нами|Кто придёт\?|autoComplete="name"/i, design.slug);
    for (const name of [guest.name,guest.partnerName]) assert.ok(standard.includes(name), design.slug);
    const labels = { attendance:"Приедете к нам в мае?", couple:"Ответьте до 12 апреля" };
    const settings = { ...data, rsvpQuestionSettings:{ ...data.rsvpQuestionSettings, labels } };
    assert.match(form(settings), /Приедете к нам в мае\?.*Ответьте до 12 апреля/s, design.slug);
    const previous = form({ ...settings, blockHeadings:{ RSVP:"Будете на ужине?" } });
    assert.match(previous, /Будете на ужине\?/, design.slug);
    assert.doesNotMatch(previous, /Приедете к нам в мае/, design.slug);
    if (!["do-vstrechi","vashe-mesto","okna-naprotiv","gorko","dva-lebedya"].includes(design.slug)) {
      assert.match(standard,/Будем вдвоём.*Придёт Ирина.*Придёт Павел.*В этот раз не сможем/s, design.slug);
    }
  }
});
