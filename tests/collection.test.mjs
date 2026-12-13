import { test } from "node:test";
import assert from "node:assert/strict";
import { themeCodes } from "../src/entities/wedding/model.ts";
import { editorialThemes, getEditorialTheme, isPhotoTheme } from "../src/features/onboarding/lib/editorial-themes.ts";

test("the collection has fifteen distinct slug and storage code pairs", () => {
  assert.equal(editorialThemes.length, 15);
  assert.equal(new Set(editorialThemes.map(t => t.slug)).size, 15);
  assert.equal(new Set(editorialThemes.map(t => t.code)).size, 15);
  assert.deepEqual(new Set(editorialThemes.map(t => t.code)), new Set(themeCodes));
  assert.deepEqual(editorialThemes.slice(0, 3).map(t => t.slug), ["letter", "in-frame", "garden-plan"]);
  for (const t of editorialThemes) {
    assert.equal(getEditorialTheme(t.slug)?.code, t.code);
    assert.equal(getEditorialTheme("vowly-" + t.slug)?.code, t.code);
  }
  assert.equal(getEditorialTheme("not-a-theme"), undefined);
});

test("only Garden Plan and Porcelain are face-free", () => {
  const without = editorialThemes.filter(theme => !isPhotoTheme(theme.code)).map(theme => theme.slug);
  assert.deepEqual(without, ["garden-plan", "porcelain"]);
  assert.equal(editorialThemes.filter(theme => isPhotoTheme(theme.code)).length, 13);
});
