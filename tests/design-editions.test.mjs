import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      return { shortCircuit: true, url: new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url).href };
    }
    return next(specifier, context);
  },
});
const { calendarStyleCodes, countdownStyleCodes } = await import("@/entities/wedding/model");
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { makeEditorialDemo } = await import("@/features/onboarding/lib/editorial-demo");
const { defaultPhotoComposer } = await import("@/features/constructor/lib/photo-composer");
const { resolveCalendarStyle, resolveCountdownStyle } = await import("@/features/constructor/ui/theme/guest-flow");
const { designProof } = await import("@/features/studio/design-proof");
const { effectiveDesign, isAuthorDesign, isUniversalDesign, universalCalendar, universalTimer } =
  await import("@/features/constructor/lib/design-editions");

const policy = "TEMPLATE_TIERS";
test("the public Photo Studio demo plays the new score with the same date pair as the preset", () => {
  const demo = effectiveDesign(makeEditorialDemo(editorialThemes.find(({ code }) => code === "EDITORIAL")));
  assert.equal(demo.musicTrackUrl, "/vowly/audio/encore/journal-promise.mp3");
  assert.equal(demo.calendarStyle, "VERANDA");
  assert.equal(demo.timerStyle, "SONATA");
});

test("active demos pair distinct recordings with their catalog titles", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const { weddingTracks, recordingEdition } = await import("@/features/constructor/lib/wedding-tracks");
  const urls = new Set();
  const recordings = new Set();
  for (const theme of selectableEditorialThemes) {
    const demo = effectiveDesign(makeEditorialDemo(theme));
    const track = weddingTracks.find(item => recordingEdition(item.id, demo.musicTrackUrl));
    assert.ok(track, theme.slug);
    assert.equal(demo.musicTrackTitle, track.title);
    const edition = theme.slug === "v-tsvetu" || theme.slug === "do-luny-i-obratno" ? "sunrise" : "encore";
    assert.equal(recordingEdition(track.id, demo.musicTrackUrl), edition, theme.slug);
    const audio = readFileSync(new URL("../public" + demo.musicTrackUrl, import.meta.url));
    recordings.add(createHash("sha256").update(audio).digest("hex"));
    urls.add(demo.musicTrackUrl);
  }
  assert.equal(urls.size, selectableEditorialThemes.length);
  assert.equal(recordings.size, selectableEditorialThemes.length);
});

const custom = Object.freeze({
  ...makeEditorialDemo(editorialThemes.find(({ code }) => code === "EDITORIAL")),
  designPolicy: undefined,
  designTheme: { id: "chosen" }, customFont: { family: "Favourite" }, decorativeAsset: { id: "ribbon" },
  photoComposer: { ...defaultPhotoComposer, customText: "Свой текст", textMode: "CUSTOM" },
  coverFont: "CAVEAT", fontCode: "MARCK", coverLayout: "LEFT", photoMask: "ARCH", cardStyle: "AURORA",
  heroImageDesktop: "/wide.jpg", heroImageMobile: "/phone.jpg",
  coverFocusDesktop: { x: .1, y: .2, width: .3, height: .4 },
  coverFocusMobile: { x: .2, y: .1, width: .4, height: .3 },
  timerStyle: "TILES", calendarStyle: "TICKET", countdownStyle: "DIAL",
  musicTrack: "personal", customMusicDataUrl: "data:audio/mpeg;base64,AAA=", customMusicName: "Свой трек",
});

test("invitations without the policy keep every explicit setting, including audio and carved mix-ins", () => {
  for (const { code } of editorialThemes.filter(({code})=>code !== "VILLA_TOSCANA" && code !== "FIREBIRD")) {
    const old = { ...custom, currentTheme: code, timerStyle: "CARVED", calendarStyle: "CARVED" };
    assert.equal(isAuthorDesign(code, old.designPolicy), false);
    assert.equal(isUniversalDesign(code, old.designPolicy), false);
    assert.equal(effectiveDesign(old), old);
    assert.equal(designProof(old, code, "draft").coverFont, "CAVEAT");
  }
});

test("Firebird retains the author look and music even when chosen from a legacy draft", () => {
  const view = effectiveDesign(custom, "FIREBIRD");
  assert.equal(isAuthorDesign("FIREBIRD"), true);
  assert.equal(view.photoComposer, undefined);
  assert.equal(view.customMusicDataUrl, null);
  assert.equal(view.musicTrackUrl, "/vowly/firebird/firebird-dawn.mp3");
  assert.equal(view.coverFocusDesktop, custom.coverFocusDesktop);
  assert.equal(custom.customMusicName, "Свой трек");
});

test("Photo Studio keeps independent neutral choices but a legacy carved choice becomes its own AUTO", () => {
  assert.ok(isUniversalDesign("EDITORIAL", policy));
  assert.equal(isAuthorDesign("EDITORIAL", policy), false);
  for (const timer of [...countdownStyleCodes, undefined]) {
    for (const calendar of [...calendarStyleCodes, undefined]) {
      const expectedTimer = !timer || timer === "CARVED" ? "AUTO" : timer;
      const expectedCalendar = !calendar || calendar === "CARVED" ? "AUTO" : calendar;
      const rendered = effectiveDesign({
        ...custom, designPolicy: policy, timerStyle: timer, calendarStyle: calendar, countdownStyle: "CARVED",
      });
      assert.equal(universalTimer(timer), expectedTimer);
      assert.equal(universalCalendar(calendar), expectedCalendar);
      assert.equal(rendered.timerStyle, expectedTimer);
      assert.equal(rendered.calendarStyle, expectedCalendar);
      assert.equal(resolveCountdownStyle("EDITORIAL", rendered.timerStyle, rendered.countdownStyle),
        expectedTimer === "AUTO" ? "FLIP" : timer);
      assert.equal(resolveCalendarStyle("EDITORIAL", rendered.calendarStyle),
        expectedCalendar === "AUTO" ? "DATE" : calendar);
      assert.equal(rendered.photoComposer, custom.photoComposer);
      assert.equal(rendered.coverFont, custom.coverFont);
      assert.equal(rendered.customMusicDataUrl, null);
      assert.equal(rendered.musicTrackUrl, null);
    }
  }
  assert.deepEqual(effectiveDesign({ ...custom, designPolicy: policy, photoComposer: undefined }).photoComposer,
    defaultPhotoComposer);
});

test("opting into Photo Studio silences old global styling but keeps the landing font, crop and caption", () => {
  const composer = { ...custom.photoComposer, cropDesktop: { x: .12, y: .9 }, cropMobile: { x: .8, y: .5 } };
  const draft = Object.freeze({ ...custom, photoComposer: composer, designPolicy: policy });
  const result = effectiveDesign(draft);
  for (const key of ["designTheme", "customFont", "decorativeAsset"]) {
    assert.equal(result[key], null, key);
    assert.ok(draft[key]);
  }
  assert.equal(result.fontCode, "PLAYFAIR");
  assert.equal(result.cardStyle, "PLAIN");
  assert.equal(result.photoMask, "RECTANGLE");
  assert.equal(result.coverFont, "CAVEAT");
  assert.equal(result.photoComposer, composer);
  assert.equal(result.heroImageMobile, draft.heroImageMobile);
  assert.equal(result.heroImageDesktop, draft.heroImageDesktop);
  assert.deepEqual(effectiveDesign(result), result);
});

test("author templates own all visual tokens, timer, calendar and soundtrack without modifying the draft", () => {
  const draft = Object.freeze({ ...custom, designPolicy: policy });
  for (const { code, music } of editorialThemes.filter(({ code }) => code !== "EDITORIAL")) {
    assert.ok(isAuthorDesign(code, policy));
    assert.equal(isUniversalDesign(code, policy), false);
    const author = effectiveDesign(draft, code);
    assert.equal(author.currentTheme, code);
    for (const field of ["designTheme", "customFont", "coverFont", "decorativeAsset", "customMusicDataUrl", "customMusicName", "musicTrack"]) {
      assert.equal(author[field], null, field);
    }
    assert.equal(author.fontCode, "PLAYFAIR");
    assert.equal(author.photoMask, "RECTANGLE");
    assert.equal(author.cardStyle, "PLAIN");
    assert.equal(author.photoComposer, undefined);
    assert.equal(author.coverLayout, code === "WHISPER" ? undefined : "AUTO");
    assert.equal(author.calendarStyle, "AUTO");
    assert.equal(author.timerStyle, "AUTO");
    assert.equal(author.musicTrackUrl, music.url);
    assert.equal(author.musicTrackTitle, music.title);
    for (const key of ["heroImageDesktop", "heroImageMobile", "coverFocusDesktop", "coverFocusMobile", "colorPalette",
      "guests", "moduleVisibility", "blockOrder", "weddingDate", "invitationText", "countdownTitle"]) {
      assert.equal(author[key], draft[key], key);
    }
    if (code === "FOLK") {
      assert.equal(resolveCountdownStyle(code, author.timerStyle, author.countdownStyle), "CARVED");
      assert.equal(resolveCalendarStyle(code, author.calendarStyle), "CARVED");
    }
    assert.deepEqual(effectiveDesign(author), author);
  }
  const back = effectiveDesign(draft);
  assert.equal(back.coverFont, "CAVEAT");
  assert.equal(back.photoComposer, draft.photoComposer);
  assert.equal(back.timerStyle, "TILES");
  assert.equal(back.calendarStyle, "TICKET");
  assert.equal(draft.customMusicName, "Свой трек");
});

test("comparison uses the target template and preserves the matching device portrait, never the source style", () => {
  const draft = { ...custom, designPolicy: policy };
  for (const surface of ["catalog", "draft"]) {
    const author = designProof(draft, "FOLK", surface, "mobile");
    assert.equal(author.coverFont, null);
    assert.equal(author.coverLayout, "AUTO");
    assert.equal(author.photoComposer, undefined);
    assert.equal(author.photo, "/phone.jpg");
    assert.equal(author.coverFocusDesktop, draft.coverFocusMobile);
    const free = designProof({ ...draft, currentTheme: "FOLK" }, "EDITORIAL", surface, "desktop");
    assert.equal(free.coverFont, draft.coverFont);
    assert.equal(free.photoComposer, draft.photoComposer);
    assert.equal(free.photo, "/wide.jpg");
    assert.equal(free.coverFocusDesktop, draft.coverFocusDesktop);
  }
});


test("Minimal Whisper owns its palette while preserving the explicit arched composition", () => {
  const author = effectiveDesign({...custom, currentTheme:"WHISPER", designPolicy:policy, coverLayout:"BELOW"});
  assert.equal(author.coverLayout,"BELOW");
  assert.equal(author.photoComposer,undefined);
  assert.equal(author.designTheme,null);
  assert.equal(resolveCountdownStyle("WHISPER",author.timerStyle),"MINIMAL");
});

test("Photo Studio shares audio only after an explicit selection and never overrides the author's soundtrack", () => {
  const draft = { ...custom, designPolicy: policy, photoComposer: { ...custom.photoComposer, soundtrack: true } };
  assert.equal(effectiveDesign(draft).customMusicDataUrl, custom.customMusicDataUrl);
  assert.equal(effectiveDesign(draft, "VILLA_TOSCANA").customMusicDataUrl, null);
  const catalog = { ...draft, customMusicDataUrl: null, musicTrackUrl: "/music.mp3" };
  assert.equal(effectiveDesign(catalog).musicTrackUrl, "/music.mp3");
  assert.equal(effectiveDesign({ ...catalog, photoComposer: defaultPhotoComposer }).musicTrackUrl, null);
});

for (const [slug, edition, renderer] of [
  ["bumazhnaya-skazka", "PAPER", "paper"],
  ["veter", "WIND", "wind"],
  ["reznoy-terem", "TEREM", "terem"],
]) test(edition + " still renders saved invitations outside the catalog", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const { photoComposerSchema } = await import("@/features/constructor/lib/photo-composer");
  const { fixedSlug, rendererFor, editionForSlug } = await import("@/invitations/registry");
  const theme = editorialThemes.find(t => t.slug === slug);
  assert.ok(theme);
  assert.ok(!selectableEditorialThemes.includes(theme));
  const demo = makeEditorialDemo(theme);
  const saved = photoComposerSchema.parse(JSON.parse(JSON.stringify(demo.photoComposer)));
  assert.equal(editionForSlug(theme.slug), edition);
  assert.equal(fixedSlug(saved.edition), theme.slug);
  assert.equal(rendererFor({...demo, photoComposer:saved}), renderer);
  assert.equal(rendererFor({...demo, photoComposer:{...saved, edition:"DUET"}}), "duet");
  assert.ok(demo.galleryPhotos.length >= 2 && !demo.galleryPhotos.includes(demo.coverPhoto));
});
