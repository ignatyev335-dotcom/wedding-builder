import assert from "node:assert/strict";
import { test } from "node:test";
import * as photo from "../src/features/constructor/lib/photo-composer.ts";

test("thirty-one named cover compositions round-trip without changing legacy points or crops", () => {
  const old = {
    ...photo.defaultPhotoComposer, desktop: { x: .2, y: 1 },
    cropDesktop: { x: .4, y: .5, zoom: 1.8, fit: "COVER" },
  };
  assert.deepEqual(photo.photoComposerSchema.parse(old), old);
  assert.equal(photo.photoLetteringCodes.length, 31);
  const groups = Object.values(photo.letteringGroups);
  assert.equal(groups.length, 5);
  assert.ok(groups.every(group => group.length === 6 || group.length === 7));
  assert.deepEqual(groups.flat().sort(), [...photo.photoLetteringCodes].sort());
  const labels = new Set(), fonts = new Set(), signatures = new Set();
  for (const lettering of photo.photoLetteringCodes) {
    const style = photo.photoLetterings[lettering];
    labels.add(style.label);
    fonts.add(style.font);
    signatures.add([style.font, style.flow, style.join].join("/"));
    const next = { ...old, lettering, scaleMobile: .65, scaleDesktop: 1.45, kicker: "" };
    assert.deepEqual(photo.photoComposerSchema.parse(JSON.parse(JSON.stringify(next))), next);
  }
  assert.equal(labels.size, 31);
  assert.equal(fonts.size, 7);
  assert.equal(signatures.size, 31);
  const oldStyles = ["CLASSIC", "SIGNATURE", "VOGUE", "AIR", "VOWS", "INK", "LACE", "DUET", "SUNDAY", "MONOGRAM", "SERENADE", "ALBUM", "RIBBON", "NOCTURNE", "SONNET"];
  assert.deepEqual(photo.photoLetteringCodes.slice(0, 15), oldStyles);
  const newStyles = ["CAMEO", "POSTCARD", "LETTERPRESS", "BOUQUET", "SOLSTICE", "VERSE"];
  assert.deepEqual(photo.photoLetteringCodes.slice(15, 21), newStyles);
  assert.equal(new Set(newStyles.map(key => photo.photoLetterings[key].join)).size, 6);
});

test("unknown styles, overlong headlines and out-of-range scales are rejected, not silently discarded", () => {
  for (const bad of [{ lettering: "FAKE" }, { kicker: "я".repeat(81) }, { kicker: null },
    { scaleMobile: .64 }, { scaleDesktop: 1.46 }, { scaleMobile: "1" }, { scaleDesktop: NaN }]) {
    assert.equal(photo.photoComposerSchema.safeParse({ ...photo.defaultPhotoComposer, ...bad }).success, false);
  }
});

test("caption alignment follows the dragged position, with a forgiving center and no side effects", () => {
  const point = { x: .5, y: 0 };
  for (const x of [0, .1, .32]) assert.equal(photo.photoTextAlignment({ ...point, x }), "left");
  for (const x of [.4, .5, .6]) assert.equal(photo.photoTextAlignment({ ...point, x }), "center");
  for (const x of [.68, .9, 1]) assert.equal(photo.photoTextAlignment({ ...point, x }), "right");
  assert.equal(photo.photoTextAlignment(null), "center");
  assert.deepEqual(point, { x: .5, y: 0 });
});
