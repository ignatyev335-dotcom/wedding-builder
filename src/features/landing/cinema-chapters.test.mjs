import { test } from "node:test";
import assert from "node:assert/strict";
import { chapterAt, playChapter, seekChapter } from "./cinema-chapters.ts";

test("chapter anchors remain reliable with mixed-height content and a long footer", () => {
  const anchors = [0, 680, 1380, 2060, 2780];
  assert.equal(chapterAt(680, anchors), 1);
  assert.equal(chapterAt(1379.5, anchors), 2);
  assert.equal(chapterAt(2060, anchors), 3);
  assert.equal(chapterAt(4235, anchors), 4);
  assert.equal(chapterAt(-20, anchors), 0);
});

test("one chapter animates to its keyframe from time alone", () => {
  const clip = seekChapter(0, 1, 5, 400);
  assert.equal(playChapter(clip, 399).frame, 0);
  assert.ok(playChapter(clip, 600).frame > 0);
  assert.ok(playChapter(clip, 600).frame < .25);
  assert.deepEqual(playChapter(clip, 1800), { frame: .25, playing: false });
});

test("reverse and interruptions start from the last rendered frame", () => {
  const forward = seekChapter(.25, 2, 5, 0);
  const mid = playChapter(forward, 270).frame;
  const reverse = seekChapter(mid, 1, 5, 270);
  assert.equal(playChapter(reverse, 270).frame, mid);
  assert.ok(playChapter(reverse, 480).frame < mid);
  assert.deepEqual(playChapter(reverse, 2000), { frame: .25, playing: false });
  assert.deepEqual(playChapter(seekChapter(.25, 1, 5, 200), 200), { frame: .25, playing: false });
});
