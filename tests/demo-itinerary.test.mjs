import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const src = new URL("../src/", import.meta.url);
registerHooks({resolve(specifier, context, next) {
  return specifier.startsWith("@/")
    ? { url: new URL(specifier.slice(2) + ".ts", src).href, shortCircuit: true }
    : next(specifier, context);
}});
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { makeEditorialDemo } = await import("@/features/onboarding/lib/editorial-demo");

test("all demonstrations have an ordered programme and the countdown targets the ceremony, not arrival", () => {
  for (const theme of editorialThemes) {
    const demo = makeEditorialDemo(theme);
    const times = demo.timelineEvents.map(entry => entry.time);
    assert.ok(times.every((time, i) => i === 0 || time > times[i-1]), theme.slug + " has an implausible programme");
    assert.equal(demo.ceremonyTime, times[1], theme.slug + " mismatched ceremony time");
  }
});

test("the shared picker keeps Photo Studio and Red Window first and offers Minimal Whisper", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const { catalogThemes } = await import("@/features/onboarding/lib/design-cues");
  assert.deepEqual(catalogThemes.map(({ code, slug, name }) => [code, slug, name]), [
    ["EDITORIAL", "in-frame", "Фотостудия"],
    ["FOLK", "red-window", "Красное окно"],
    ["WHISPER", "minimal-whisper", "Minimal Whisper"],
    ["VILLA_TOSCANA", "villa-toscana", "Villa Toscana"],
    ["FIREBIRD", "firebird", "Жар-птица"],
  ]);
  assert.equal(selectableEditorialThemes, catalogThemes);
  assert.ok(catalogThemes.every((theme) => editorialThemes.includes(theme)));
});

test("archiving a picker entry preserves the original design on direct links and saved drafts", async () => {
  const { getEditorialTheme } = await import("@/features/onboarding/lib/editorial-themes");
  const { blankDraft } = await import("@/app/create/draft");
  assert.equal(blankDraft().theme, "in-frame");
  assert.equal(editorialThemes.length, 22);
  for (const theme of editorialThemes) {
    for (const link of [theme.slug, "vowly-" + theme.slug]) {
      assert.equal(getEditorialTheme(link), theme);
      assert.equal(blankDraft(link).theme, theme.slug);
    }
    assert.equal(makeEditorialDemo(theme).currentTheme, theme.code);
  }
});

test("archived Russian designs remain independent, not aliases of Red Window", async () => {
  const { isPhotoTheme, isFolkCollectionTheme } = await import("@/features/onboarding/lib/editorial-themes");
  const { themeCodes } = await import("@/entities/wedding/model");
  const expected = ["red-window","lacquer-roses","silver-frost","linen-vow"];
  const collection = editorialThemes.filter(({code})=>isFolkCollectionTheme(code));
  assert.deepEqual(collection.map(({slug})=>slug),expected);
  const pages=collection.map(makeEditorialDemo);
  for(const entry of collection) assert.ok(themeCodes.includes(entry.code)&&isPhotoTheme(entry.code));
  assert.equal(new Set(pages.map(page=>page.coverPhoto)).size,4);
  assert.equal(new Set(pages.map(page=>page.partnerOneName + page.partnerTwoName)).size,4);
});
