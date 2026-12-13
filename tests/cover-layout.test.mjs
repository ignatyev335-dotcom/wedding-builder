import { test } from "node:test";
import assert from "node:assert/strict";
import { placeCover } from "../src/features/constructor/lib/cover-layout.ts";

const phone = {
  frame: { width: 390, height: 844 },
  image: { width: 1000, height: 1250 },
  caption: { width: 390, height: 260 },
  layout: "AUTO",
};
const desktop = {
  ...phone, frame: { width: 1440, height: 900 }, caption: { width: 630, height: 425 },
};
const high = { x: .33, y: .04, width: .3, height: .33 };
const low = { ...high, y: .6 };
const entire = { x: 0, y: 0, width: 1, height: 1 };

test("unmarked uploads and explicit clear layout never risk an overlay", () => {
  assert.equal(placeCover(phone).placement, "BELOW");
  assert.equal(placeCover(desktop).placement, "BESIDE");
  assert.equal(placeCover({ ...phone, focus: high, layout: "BELOW" }).placement, "BELOW");
  assert.equal(placeCover({ ...desktop, focus: entire }).placement, "BESIDE");
  assert.equal(placeCover({ ...phone, image: { width: 0, height: 0 } }).placement, "BELOW");
});

test("a requested placement yields to the protected area; an explicit unmarked overlay is respected", () => {
  for (const layout of ["TOP", "BOTTOM", "LEFT", "RIGHT"]) {
    assert.equal(placeCover({ ...desktop, layout }).placement, layout);
    assert.equal(placeCover({ ...phone, layout, focus: entire }).placement, "BELOW");
  }
  assert.equal(placeCover({ ...phone, layout: "TOP", focus: high }).placement, "BOTTOM");
  assert.equal(placeCover({ ...phone, layout: "BOTTOM", focus: low }).placement, "TOP");
  // A longer caption from a different font, language or a wrapped venue cannot cover the marked area.
  assert.equal(placeCover({ ...phone, caption: { width: 390, height: 615 }, focus: high }).placement, "BELOW");
});

test("off-centre couples are brought into view, and a wide group cannot lose anyone to a phone crop", () => {
  const edge = placeCover({ ...phone, focus: { x: .74, y: .12, width: .26, height: .29 } });
  assert.equal(edge.placement, "BOTTOM");
  assert.equal(edge.cropX, 1);
  assert.equal(placeCover({ ...phone, image: { width: 1920, height: 1080 }, focus: high }).placement, "BELOW");
  const centered = { x: .64, y: .28, width: .3, height: .48 };
  const wide = { ...desktop, image: { width: 1440, height: 900 } };
  assert.equal(placeCover({ ...wide, focus: centered }).placement, "LEFT");
  assert.equal(placeCover({ ...wide, focus: { ...centered, x: .04 } }).placement, "RIGHT");
});

test("all overlay crops keep the full marked rectangle on-screen and separate from the caption", () => {
  const seen = new Set();
  for (const view of [phone, desktop]) {
    const { frame, caption } = view;
    for (const image of [phone.image, desktop.frame, { width: 1920, height: 1080 }, { width: 540, height: 1920 }]) {
      for (const layout of ["TOP", "BOTTOM", "LEFT", "RIGHT", "AUTO"]) {
        for (const x of [0, .13, .33, .6, .84]) for (const y of [0, .22, .45, .67, .84]) {
          const focus = { x, y, width: .16, height: .16 };
          const result = placeCover({ ...view, image, layout, focus });
          if (["BELOW", "BESIDE"].includes(result.placement)) continue;
          seen.add(result.placement);
          const { cropX, cropY } = result;
          assert.ok(cropX >= 0 && cropX <= 1 && cropY >= 0 && cropY <= 1);
          // Project CSS object-fit:cover and object-position onto the actual visible rectangle.
          const scale = Math.max(frame.width / image.width, frame.height / image.height);
          const left = frame.width * cropX + image.width * scale * (x - cropX);
          const top = frame.height * cropY + image.height * scale * (y - cropY);
          const right = left + image.width * scale * focus.width;
          const bottom = top + image.height * scale * focus.height;
          assert.ok(left >= -.001 && right <= frame.width + .001 && top >= -.001 && bottom <= frame.height + .001);
          assert.ok({
            TOP: top > caption.height + 54, BOTTOM: bottom < frame.height - caption.height,
            LEFT: left > caption.width, RIGHT: right < frame.width - caption.width,
          }[result.placement]);
        }
      }
    }
  }
  assert.deepEqual(seen, new Set(["TOP", "BOTTOM", "LEFT", "RIGHT"]));
});
