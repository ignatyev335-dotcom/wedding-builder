import assert from "node:assert/strict";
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
const { useWeddingStore: store } = await import("@/features/constructor/model/wedding-store");
const { editorContent } = await import("@/features/constructor/lib/persist-site-extras");
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { makeEditorialDemo } = await import("@/features/onboarding/lib/editorial-demo");

test("changing a layout only replaces the template, never the explicit palette, photos, controls or guest answers", () => {
  const draft = makeEditorialDemo(editorialThemes[0]);
  assert.equal(draft.designTheme, null);
  const guests = [{ name: "Ольга", status: "ACCEPTED" }];
  store.getState().initialize({
    ...draft, guests, siteId: "illustrated-switch",
    coverPhoto: null, heroImageDesktop: "/wide.jpg", heroImageMobile: "/portrait.jpg",
    coverFocusMobile: { x: .1, y: .2, width: .3, height: .4 },
    designTheme: { id: "custom", name: "Бирюза" }, coverFont: "CAVEAT",
    coverLayout: "BELOW", timerStyle: "FLIP", calendarStyle: "STRIP", hiddenBlocks: ["WELCOME"],
  });
  const before = editorContent(store.getState());
  for (const currentTheme of ["PORCELAIN", "BOTANICAL", "CINEMA", "CLASSIC"]) {
    store.getState().setCurrentTheme(currentTheme);
    assert.deepEqual(editorContent(store.getState()), { ...before, currentTheme });
    assert.equal(store.getState().guests, guests);
  }
  store.getState().setDesignTheme(null);
  assert.equal(editorContent(store.getState()).designThemeId, null);
});

test("the current proof stays photo-free until an upload exists; examples never enter the editor payload", async () => {
  const { designProof } = await import("@/features/studio/design-proof");
  const demo = makeEditorialDemo(editorialThemes[0]);
  const draft = { ...demo, heroImageDesktop: null, heroImageMobile: null, coverPhoto: null, coverLayout: "AUTO" };
  for (const data of [demo, draft]) {
    const before = editorContent(data);
    assert.equal(designProof(data, "CLASSIC", "draft").photo, null);
    assert.equal(designProof(data, "EDITORIAL", "catalog").photo, "/vowly/editorial-couple.webp");
    assert.equal(designProof(data, "EDITORIAL", "catalog").coverLayout, undefined);
    assert.equal(designProof(data, "BOTANICAL", "catalog").photo, null);
    assert.deepEqual(editorContent(data), before);
  }
});

test("comparison respects device photos, the matching face area, art-only designs and the after-wedding cover", async () => {
  const { designProof } = await import("@/features/studio/design-proof");
  const desktop = { x: .1, y: .2, width: .3, height: .4 };
  const mobile = { x: .2, y: .1, width: .4, height: .3 };
  const draft = {
    ...makeEditorialDemo(editorialThemes[1]), designPolicy: undefined, heroImageDesktop: "/wide.jpg", heroImageMobile: "/phone.jpg",
    coverFocusDesktop: desktop, coverFocusMobile: mobile, coverFont: "CAVEAT", coverLayout: "BELOW",
  };
  const left = designProof(draft, "EDITORIAL", "draft");
  const right = designProof(draft, "CINEMA", "catalog");
  for (const proof of [left, right]) {
    assert.equal(proof.photo, "/phone.jpg");
    assert.equal(proof.coverFocusDesktop, mobile);
    assert.equal(proof.coverLayout, "BELOW");
    assert.equal(proof.coverFont, "CAVEAT");
  }
  const wide = designProof(draft, "ROMANTIC", "catalog", "desktop");
  assert.equal(wide.photo, "/wide.jpg");
  assert.equal(wide.coverFocusDesktop, desktop);
  assert.equal(designProof(draft, "PORCELAIN", "draft").photo, null);
  const after = designProof({ ...draft, postWeddingMode: true, postWeddingHeroImage: "/after.jpg" }, "BOHO", "draft");
  assert.equal(after.photo, "/after.jpg");
  assert.equal(after.coverFocusDesktop, null);
  assert.equal(after.postWedding, true);
});

test("old and new countdowns and calendars survive the persisted invitation extras", async () => {
  const { countdownStyleCodes, calendarStyleCodes } = await import("@/entities/wedding/model");
  const { parseSiteExtras } = await import("@/features/constructor/lib/site-extras");
  assert.deepEqual(countdownStyleCodes.slice(0,8), ["AUTO","MINIMAL","TILES","FLIP","CRYSTAL","FILM","CARVED","DIAL"]);
  assert.deepEqual(calendarStyleCodes.slice(0,8), ["AUTO","MONTH","DATE","STRIP","FILM","CARVED","TICKET","ORBIT"]);
  for (const timerStyle of countdownStyleCodes) for (const calendarStyle of calendarStyleCodes) {
    const restored = parseSiteExtras(JSON.stringify({ timerStyle, calendarStyle, countdownStyle:timerStyle }));
    assert.equal(restored.timerStyle,timerStyle);
    assert.equal(restored.calendarStyle,calendarStyle);
    assert.equal(restored.countdownStyle,timerStyle);
  }
  const legacy = parseSiteExtras(JSON.stringify({ timerStyle:"bogus", calendarStyle:"bogus", countdownStyle:"TILES" }));
  assert.equal(legacy.timerStyle,undefined);
  assert.equal(legacy.calendarStyle,"AUTO");
  assert.equal(legacy.countdownStyle,"TILES");
});
