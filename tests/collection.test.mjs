import { test } from "node:test";
import assert from "node:assert/strict";
import { themeCodes } from "../src/entities/wedding/model.ts";
import { registerHooks } from "node:module";
const src = new URL("../src/", import.meta.url);
registerHooks({resolve(specifier, context, next) {
  return specifier.startsWith("@/")
    ? { url:new URL(specifier.slice(2) + ".ts",src).href,shortCircuit:true }
    : next(specifier,context);
}});
const { editionForSlug } = await import('../src/invitations/registry.ts');
const { editorialThemes, getEditorialTheme, isPhotoTheme, requiresCoverPhoto } = await import("../src/features/onboarding/lib/editorial-themes.ts");

test("distinct design slugs can share an editorial storage code", () => {
  assert.equal(editorialThemes.length, 52);
  assert.equal(new Set(editorialThemes.map(t => t.slug)).size, 52);
  assert.equal(new Set(editorialThemes.map(t => t.code)).size, 22);
  assert.deepEqual(new Set(editorialThemes.map(t => t.code)), new Set(themeCodes));
  assert.deepEqual(editorialThemes.slice(0, 3).map(t => t.slug), ["letter", "in-frame", "evening-fields"]);
  for (const t of editorialThemes) {
    assert.equal(getEditorialTheme(t.slug)?.code, t.code);
    assert.equal(getEditorialTheme("vowly-" + t.slug)?.code, t.code);
  }
  assert.equal(getEditorialTheme("not-a-theme"), undefined);
});

test("Optional cover designs permit portraits but publish without one", () => {
  const without = editorialThemes.filter(theme => !isPhotoTheme(theme.code)).map(theme => theme.slug);
  assert.deepEqual(without, ["garden-plan", "porcelain"]);
  assert.equal(editorialThemes.filter(theme => isPhotoTheme(theme.code)).length, 50);
  assert.deepEqual(editorialThemes.filter(theme => !requiresCoverPhoto(theme.code, editionForSlug(theme.slug))).map(theme => theme.slug),
    ["oranzhereya", "veter", "svet", "eshche-kadr", "na-povtore", "sladko", "barhatny-sezon", "siniy-chas", "golubaya-gortenziya", "mayskaya-siren", "svadebnaya-vecherinka", "beloe-tisnenie", "reznoy-terem", "alyy-platok", "do-vstrechi", "vashe-mesto", "okna-naprotiv", "gorko", "dva-lebedya", "v-tsvetu", "do-luny-i-obratno", "garden-plan", "porcelain", "minimal-whisper", "villa-toscana"]);
});

test("every photo design has its own existing example portrait", async () => {
  const { demoPortraitFor } = await import("../src/features/onboarding/lib/demo-portraits.ts");
  const { readFile } = await import("node:fs/promises");
  const { createHash } = await import("node:crypto");
  const files = editorialThemes.filter((item) => requiresCoverPhoto(item.code))
    .map((item) => demoPortraitFor(item.code,item.slug));
  assert.equal(new Set(files).size, files.length);
  assert.equal(demoPortraitFor("BOTANICAL"), null);
  assert.equal(demoPortraitFor("PORCELAIN"), null);
  assert.equal(demoPortraitFor("WHISPER"), null);
  const bytes = await Promise.all(files.map((file) => readFile(new URL("../public" + file, import.meta.url))));
  const hashes = bytes.map((value) => createHash("sha256").update(value).digest("hex"));
  assert.equal(new Set(hashes).size, files.length);
});
