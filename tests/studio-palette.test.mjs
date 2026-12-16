import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({ resolve(id, context, next) {
  return next(id === "./photo-composer" ? id + ".ts" : id, context);
}});
const theme = await import("../src/features/constructor/lib/design-theme-style.ts");
const { photoPaletteCodes, photoPalettes, defaultPhotoComposer } =
  await import("../src/features/constructor/lib/photo-composer.ts");

test("Photo Studio chrome borrows the same palette as the invitation, without recoloring authored or legacy chrome", () => {
  assert.equal(typeof theme.getPhotoStudioColorStyle, "function");
  assert.equal(theme.getPhotoStudioColorStyle(), undefined);
  for (const palette of photoPaletteCodes) {
    const paper = theme.getPhotoStudioColorStyle(palette);
    const invitation = theme.getInvitationDesignStyle(null, null, { ...defaultPhotoComposer, palette });
    assert.equal(paper["--studio-photo-accent"], invitation["--theme-accent"]);
    assert.equal(paper["--studio-photo-surface"], invitation["--theme-bg"]);
    assert.equal(paper["--studio-photo-ink"], invitation["--theme-ink"]);
    assert.equal(paper["--studio-photo-accent"], photoPalettes[palette].accent);
  }
});
