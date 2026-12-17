import assert from "node:assert/strict";
import { test } from "node:test";

const { defaultPhotoComposer, studioPaletteCodes, photoPaletteCodes, photoPalettes, photoComposerSchema } =
  await import("../src/features/constructor/lib/photo-composer.ts");

function luminance(hex) {
  const values = hex.slice(1).match(/../g).map(pair => parseInt(pair, 16) / 255)
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return values.reduce((sum, component, i) => sum + component * [.2126, .7152, .0722][i], 0);
}

test("current and archived Photo Studio palettes preserve plain JSON and maintain readable ink on paper", () => {
  assert.equal(new Set(studioPaletteCodes).size, 8);
  assert.ok(studioPaletteCodes.every(code => photoPaletteCodes.includes(code)));
  assert.equal(photoPaletteCodes.length, 17);
  assert.deepEqual(Object.keys(photoPalettes), [...photoPaletteCodes]);
  assert.equal(new Set(Object.values(photoPalettes).map(tone => tone.accent)).size, photoPaletteCodes.length);
  for (const palette of photoPaletteCodes) {
    const tone = photoPalettes[palette];
    assert.deepEqual(photoComposerSchema.parse({ ...defaultPhotoComposer, palette }).palette, palette);
    assert.ok((luminance(tone.surface) + .05) / (luminance(tone.ink) + .05) >= 7, palette);
    assert.ok((luminance(tone.surface) + .05) / (luminance(tone.accent) + .05) >= 4.5, palette);
  }
});
