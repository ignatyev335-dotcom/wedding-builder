import { test } from "node:test";
import assert from "node:assert/strict";
import { themeCodes } from "../src/entities/wedding/model.ts";
import { editorialThemes, getEditorialTheme } from "../src/features/onboarding/lib/editorial-themes.ts";

test("the collection has ten distinct slug and storage code pairs", () => {
  assert.equal(editorialThemes.length, 10);
  assert.equal(new Set(editorialThemes.map(t => t.slug)).size, 10);
  assert.equal(new Set(editorialThemes.map(t => t.code)).size, 10);
  assert.deepEqual(new Set(editorialThemes.map(t => t.code)), new Set(themeCodes));
  assert.deepEqual(editorialThemes.slice(0, 3).map(t => t.slug), ["letter", "in-frame", "garden-plan"]);
  for (const t of editorialThemes) {
    assert.equal(getEditorialTheme(t.slug)?.code, t.code);
    assert.equal(getEditorialTheme("vowly-" + t.slug)?.code, t.code);
  }
  assert.equal(getEditorialTheme("not-a-theme"), undefined);
});
