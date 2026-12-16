import { test } from "node:test";
import assert from "node:assert/strict";
import { filmAjar, filmSegment, filmUrls, stageFilmOpacity } from "./cinema-film.ts";

test("the wide tap and the close-up are different destinations in one take", () => {
  assert.deepEqual(filmSegment(0, "ajar"), { direction: "forward", start: 0, end: filmAjar, target: filmAjar });
  assert.deepEqual(filmSegment(filmAjar, "open"), { direction: "forward", start: filmAjar, end: 1, target: 1 });
});
test("reverse uses a forward-playing mirror of the same take", () => {
  assert.deepEqual(filmSegment(1, "ajar"), { direction: "reverse", start: 0, end: 1 - filmAjar, target: filmAjar });
  assert.deepEqual(filmSegment(filmAjar, "closed"), { direction: "reverse", start: 1 - filmAjar, end: 1, target: 0 });
  assert.equal(filmSegment(0, "closed"), null);
});
test("the photographed film has no coverage beyond the transition to the catalog", () => {
  assert.equal(stageFilmOpacity(0), 1);
  assert.equal(stageFilmOpacity(.25), 1);
  assert.ok(stageFilmOpacity(.35) < 1 && stageFilmOpacity(.35) > 0);
  assert.equal(stageFilmOpacity(.5), 0);
  assert.match(filmUrls.open, /^\/vowly\/landing\/film\//);
});
