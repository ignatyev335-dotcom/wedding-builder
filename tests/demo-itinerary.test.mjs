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

test("all demonstrations have an ordered wedding programme and the cover announces the ceremony, not arrival", () => {
  for (const theme of editorialThemes) {
    const demo = makeEditorialDemo(theme);
    const times = demo.timelineEvents.map(entry => entry.time);
    assert.ok(times.every((time, i) => i === 0 || time > times[i-1]), theme.slug + " has an implausible programme");
    assert.equal(demo.ceremonyTime, times[1], theme.slug + " mismatched ceremony time");
  }
});

test("the public catalog shows one photo studio, five signature photo themes and two illustrations", async () => {
  const { selectableEditorialThemes, isPhotoTheme } = await import("@/features/onboarding/lib/editorial-themes");
  const { catalogThemes } = await import("@/features/onboarding/lib/design-cues");
  assert.deepEqual(catalogThemes.map(({ code }) => code), [
    "EDITORIAL", "CITRUS", "FOLK", "FOLK_BLOOM", "FOLK_FROST", "FOLK_LINEN", "BOTANICAL", "PORCELAIN",
  ]);
  assert.deepEqual(selectableEditorialThemes, catalogThemes);
  assert.equal(catalogThemes[0].slug, "in-frame");
  assert.equal(catalogThemes[0].name, "Фотостудия");
  assert.equal(catalogThemes.filter(({code})=>isPhotoTheme(code)).length, 6);
  assert.ok(catalogThemes.every((theme) => editorialThemes.includes(theme)));
});

test("the Russian collection adds three independent photo themes, not aliases of Red Window", async () => {
  const { isPhotoTheme, isFolkCollectionTheme } = await import("@/features/onboarding/lib/editorial-themes");
  const { themeCodes } = await import("@/entities/wedding/model");
  const { catalogThemes } = await import("@/features/onboarding/lib/design-cues");
  const expected = ["red-window","lacquer-roses","silver-frost","linen-vow"];
  const collection = catalogThemes.filter(({code})=>isFolkCollectionTheme(code));
  assert.deepEqual(collection.map(({slug})=>slug),expected);
  const pages=collection.map(makeEditorialDemo);
  for(const entry of collection) assert.ok(themeCodes.includes(entry.code)&&isPhotoTheme(entry.code));
  assert.equal(new Set(pages.map(page=>page.coverPhoto)).size,4);
  assert.equal(new Set(pages.map(page=>page.partnerOneName + page.partnerTwoName)).size,4);
});
