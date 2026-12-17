import assert from "node:assert/strict";
import test from "node:test";
import { coverSources } from "../src/features/constructor/lib/cover-sources.ts";
const desk = { x: .25, y: .2, width: .3, height: .3 };
const phone = { x: .3, y: .3, width: .5, height: .4 };
const config = { heroImageDesktop: "desktop", heroImageMobile: "mobile", coverFocusDesktop: desk, coverFocusMobile: phone };
test("the correct source and rectangle travel together in a guest link and device-specific editor preview", () => {
  assert.deepEqual(coverSources(config), {
    photo: "desktop", mobilePhoto: "mobile", coverFocusDesktop: desk, coverFocusMobile: phone,
  });
  assert.deepEqual(coverSources(config, "mobile"), {
    photo: "mobile", mobilePhoto: null, coverFocusDesktop: phone, coverFocusMobile: null,
  });
  assert.deepEqual(coverSources(config, "desktop"), {
    photo: "desktop", mobilePhoto: null, coverFocusDesktop: desk, coverFocusMobile: null,
  });
});
test("an isolated phone shot provides both breakpoints; duplicate and legacy sources keep their own marks", () => {
  for (const device of [undefined, "mobile", "desktop"]) {
    const mobileOnly = coverSources({ ...config, heroImageDesktop: null }, device);
    assert.equal(mobileOnly.photo, "mobile");
    assert.equal(mobileOnly.coverFocusDesktop, phone);
    const duplicate = coverSources({ ...config, heroImageMobile: "desktop" }, device);
    assert.equal(duplicate.photo, "desktop");
    assert.equal(duplicate.coverFocusDesktop, desk);
  }
  assert.equal(coverSources({ ...config, heroImageDesktop: null, coverPhoto: "legacy" }).photo, "legacy");
});

test("Firebird keeps each crop with its own image across device preview and publication", () => {
  const casketCrop = { x: .6, y: .5, zoom: 1.15 };
  const casketMobileCrop = { x: .2, y: .4, zoom: 1.8, fit: "CONTAIN" };
  const data = { ...config, casketCrop, casketMobileCrop };
  const both = coverSources(data);
  assert.equal(both.casketCrop, casketCrop);
  assert.equal(both.casketMobileCrop, casketMobileCrop);
  assert.equal(coverSources(data, "mobile").casketCrop, casketMobileCrop);
  assert.equal(coverSources(data, "desktop").casketCrop, casketCrop);
  for (const device of [undefined, "mobile", "desktop"]) {
    assert.equal(coverSources({...data, heroImageDesktop:null}, device).casketCrop, casketMobileCrop);
    assert.equal(coverSources({...data, heroImageMobile:null}, device).casketCrop, casketCrop);
    assert.equal(coverSources({...data, heroImageMobile:"desktop"}, device).casketMobileCrop, undefined);
  }
});
