import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({ resolve(id, context, next) {
  return next(id === "./photo-composer" ? id + ".ts" : id, context);
}});
const theme = await import("../src/features/constructor/lib/design-theme-style.ts");
const { photoPaletteCodes, photoPalettes, defaultPhotoComposer } =
  await import("../src/features/constructor/lib/photo-composer.ts");

test("the selected wedding colors populate invitation tokens, not workspace tokens", () => {
  assert.equal(theme.getInvitationDesignStyle(null, null), undefined);
  for (const palette of photoPaletteCodes) {
    const invitation = theme.getInvitationDesignStyle(null, null, { ...defaultPhotoComposer, palette });
    const { accent, surface, silk, ink } = photoPalettes[palette];
    assert.equal(invitation["--theme-accent"], accent);
    assert.equal(invitation["--theme-bg"], surface);
    assert.ok(invitation["--chapter-silk"]);
    assert.equal(invitation["--chapter-silk"], silk);
    assert.equal(invitation["--theme-ink"], ink);
    assert.ok(Object.keys(invitation).every(key => !key.startsWith("--studio") && key !== "--wine"));
  }
});
