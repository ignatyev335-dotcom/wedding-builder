import assert from "node:assert/strict";
import test from "node:test";

const { capturePreviewOffset, restorePreviewOffset, previewScrollTop } = await import("../src/features/studio/preview-scroll.ts");

test("changing device width keeps the same relative position within the same chapter", () => {
  const offset = capturePreviewOffset(650, 400, 500);
  assert.equal(restorePreviewOffset(offset, 900, 800), 1300);
});

test("above-the-fold lead-in keeps its pixel gap, even if the chapter becomes twice as tall", () => {
  const offset = capturePreviewOffset(360, 400, 500);
  assert.equal(restorePreviewOffset(offset, 800, 1000), 760);
});

test("an explicit chapter jump still starts at the top and the browser end stays bounded", () => {
  assert.equal(restorePreviewOffset(null, 600, 800), 600);
  assert.equal(previewScrollTop(-25, 1000, 340), 0);
  assert.equal(previewScrollTop(800, 1000, 340), 660);
  assert.equal(previewScrollTop(500, 300, 340), 0);
});
