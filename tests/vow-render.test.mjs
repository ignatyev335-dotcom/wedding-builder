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
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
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
