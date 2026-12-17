import { test } from "node:test";
import assert from "node:assert/strict";
import { filmSegment } from "./cinema-film.ts";

test("the envelope changes direction from its current frame without a jump", () => {
  assert.deepEqual(filmSegment(0, "open"), { direction:"forward", start:0, end:1, target:1 });
  assert.deepEqual(filmSegment(.25, "closed"), { direction:"reverse", start:.75, end:1, target:0 });
  assert.deepEqual(filmSegment(.5, "open"), { direction:"forward", start:.5, end:1, target:1 });
  assert.equal(filmSegment(0, "closed"), null);
  assert.equal(filmSegment(1, "open"), null);
});
