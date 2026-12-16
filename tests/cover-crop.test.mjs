import assert from "node:assert/strict";
import { test } from "node:test";
import * as photo from "../src/features/constructor/lib/photo-composer.ts";

const center = { x: .5, y: .5 };
const whole = { ...center, fit: "CONTAIN", zoom: 1 };
const still = { x: 0, y: 0 };

test("legacy crops remain pixel-compatible and are not rewritten on read", () => {
  const legacy = { ...photo.defaultPhotoComposer, cropDesktop: { x: 0, y: .75 } };
  assert.deepEqual(photo.photoComposerSchema.parse(legacy), legacy);
  for (const value of [legacy.cropDesktop, legacy.cropMobile, null, photo.centeredCrop]) {
    assert.equal(photo.cropFit(value), "cover");
    assert.equal(photo.cropZoom(value), 1);
  }
  assert.equal(photo.cropPosition(legacy.cropDesktop), "0% 75%");
});

test("device-specific framing survives JSON transport without extending caption points", () => {
  const data = {
    ...photo.defaultPhotoComposer,
    cropMobile: { x: .15, y: 0, fit: "CONTAIN", zoom: 1.05 },
    cropDesktop: { x: 1, y: .3, fit: "COVER", zoom: 3 },
    mobile: center, desktop: center,
  };
  const parsed = photo.photoComposerSchema.parse(JSON.parse(JSON.stringify({
    ...data, mobile: whole, desktop: { ...center, zoom: 3 },
  })));
  assert.deepEqual(parsed, data);
  assert.equal(photo.cropFit(parsed.cropMobile), "contain");
  assert.equal(photo.cropZoom(parsed.cropDesktop), 3);
});

test("invalid positions, fit names and zoom cannot enter either saved crop", () => {
  for (const key of ["cropMobile", "cropDesktop"]) {
    for (const bad of [{ x: -.01 }, { y: 1.01 }, { fit: "fill" }, { fit: null },
      { zoom: .99 }, { zoom: 3.01 }, { zoom: "1.5" }, { zoom: NaN }, { zoom: Infinity }]) {
      const result = photo.photoComposerSchema.safeParse({
        ...photo.defaultPhotoComposer, [key]: { ...whole, ...bad },
      });
      assert.equal(result.success, false, key + ": " + JSON.stringify(bad));
    }
  }
});

test("a new photo is entirely visible at 100% in either orientation, even on odd frame sizes", () => {
  assert.deepEqual(photo.wholePhotoCrop, whole);
  for (const [w, h] of [[390, 844], [1440, 900], [319.375, 713.625], [1024, 1024]]) {
    for (const [iw, ih] of [[1600, 900], [800, 1200], [1, 1], [3024, 4032], [4032, 3024]]) {
      assert.deepEqual(photo.cropOverflow(w, h, iw, ih, whole), still);
    }
  }
});

test("panning uses the scaled image overflow, not the frame or unscaled dimensions", () => {
  // Landscape photo on a phone: at 2x contain, only the horizontal axis overflows.
  assert.deepEqual(photo.cropOverflow(390, 844, 1600, 900, { ...whole, zoom: 2 }), { x: 390, y: 0 });
  // Portrait photo on a desktop: at 1.5x contain, only the vertical axis overflows.
  assert.deepEqual(photo.cropOverflow(1440, 900, 800, 1200, { ...whole, zoom: 1.5 }), { x: 0, y: 450 });
  assert.deepEqual(photo.cropOverflow(360, 800, 1600, 1000, center), { x: 920, y: 0 });
  assert.deepEqual(photo.cropOverflow(360, 800, 1600, 1000, { ...center, fit: "COVER", zoom: 1.5 }),
    { x: 1560, y: 400 });
  assert.deepEqual(photo.cropOverflow(1440, 900, 800, 1200, { x: 0, y: 1, zoom: 2 }),
    { x: 1440, y: 3420 });
});

test("pending image loads and hidden frames have no panning overflow", () => {
  for (const invalid of [0, -1, NaN, Infinity]) {
    for (let i = 0; i < 4; i++) {
      const dimensions = [390, 844, 1600, 900];
      dimensions[i] = invalid;
      assert.deepEqual(photo.cropOverflow(...dimensions, center), still);
    }
  }
});

const frame = { width: 200, height: 400, naturalWidth: 200, naturalHeight: 400 };
const at = (x, y) => ({ x, y });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " != " + b);

test("pinching out keeps the touched photo point between the fingers, including when the midpoint moves", () => {
  const next = photo.moveCoverCrop(whole, frame, at(50, 120), at(60, 100), 2);
  assert.equal(next.fit, "CONTAIN");
  assert.equal(next.zoom, 2);
  near(next.x, .2);
  near(next.y, .35);
  const panned = photo.moveCoverCrop(next, frame, at(60, 100), at(50, 144));
  near(panned.x, .25);
  near(panned.y, .24);
  assert.equal(panned.zoom, 2);
});

test("letterbox axes remain centered until the image fills that axis", () => {
  const landscape = { width: 400, height: 300, naturalWidth: 800, naturalHeight: 400 };
  const zoom = scale => photo.moveCoverCrop(whole, landscape, at(150, 140), at(130, 150), scale);
  assert.equal(zoom(1.25).y, .5);
  near(zoom(2).x, .425);
  near(zoom(2).y, .3);
  assert.deepEqual(photo.moveCoverCrop(zoom(2), landscape, at(130, 150), at(150, 140), .5), whole);
});

test("panning and pinching never expose a blank crop edge or exceed the saved zoom bounds", () => {
  const zoomed = photo.moveCoverCrop(whole, frame, at(100, 200), at(-1000, 1000), 9);
  assert.deepEqual(zoomed, { x: 1, y: 0, fit: "CONTAIN", zoom: 3 });
  assert.deepEqual(photo.moveCoverCrop(zoomed, frame, at(0, 0), at(0, 0), 0), whole);
  const legacy = { x: .25, y: .5 };
  const wide = { ...frame, naturalWidth: 400 };
  assert.deepEqual(photo.moveCoverCrop(legacy, wide, at(100, 200), at(50, 200)), center);
  assert.deepEqual(photo.moveCoverCrop(legacy, wide, at(100, 200), at(100, 200)), legacy);
  assert.deepEqual(photo.moveCoverCrop(whole, { ...frame, naturalWidth: 0 }, at(0, 0), at(20, 20), 2), whole);
});
