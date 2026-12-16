import { test } from "node:test";
import assert from "node:assert/strict";
import { createCoverPreviewFeed } from "../src/features/constructor/lib/cover-preview-feed.ts";

test("isolated cover gestures mirror the last value until discarded, without retaining past drags", () => {
  const feed = createCoverPreviewFeed();
  const otherProject = createCoverPreviewFeed();
  const seen = [];
  const unsubscribe = feed.subscribe(() => seen.push(feed.getSnapshot()));
  const crop = { device: "desktop", patch: { cropDesktop: { x: .3, y: .5, zoom: 2 } } };
  const lettering = { device: "mobile", patch: { mobile: { x: .15, y: .2 } } };
  feed.set(crop);
  assert.equal(feed.getSnapshot(), crop);
  feed.set(lettering);
  assert.equal(otherProject.getSnapshot(), null);
  feed.set(null);
  unsubscribe();
  feed.set(crop);
  assert.deepEqual(seen, [crop, lettering, null]);
});
