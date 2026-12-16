import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// Render the actual shared invitation tree. Supply only the owner's fixture
// instead of a browser store, and resolve TSX / CSS as the other art tests do.
const root = new URL("../src/", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name === "@/features/constructor/model/wedding-store") {
      return { shortCircuit: true, url: "data:text/javascript,export const useWeddingStore=()=>globalThis.__chapterDraft" };
    }
    if (name.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
    if (name === "next/link" || name === "next/image") {
      const file = next(name + ".js", context).url;
      const source = `import component from "${file}"; export default component.default ?? component;`;
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(source) };
    }
    if (name.startsWith("@/") || (context.parentURL?.startsWith(root.href) && name.startsWith("."))) {
      const file = name.startsWith("@/") ? new URL(name.slice(2), root) : new URL(name, context.parentURL);
      const url = file.href + (existsSync(new URL(file.href + ".ts")) ? ".ts" : ".tsx");
      return { shortCircuit: true, url };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.startsWith(root.href) || !url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { InvitationPreview } = await import("@/features/constructor/ui/invitation-preview");
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { makeEditorialDemo } = await import("@/features/onboarding/lib/editorial-demo");
const { defaultPhotoComposer } = await import("@/features/constructor/lib/photo-composer");
const { PhotoChapterPicker } = await import("@/features/studio/photo-chapter-picker");

const packs = ["INK", "CUTOUT", "RELIEF", "PORCELAIN", "ETCHING"];

function render({ theme = "EDITORIAL", pack, free = true, published = true, postWedding = false } = {}) {
  const demo = makeEditorialDemo(editorialThemes.find(({ code }) => code === theme));
  globalThis.__chapterDraft = {
    ...demo, designPolicy: free ? "TEMPLATE_TIERS" : undefined, postWeddingMode: postWedding, postWeddingAutoEnabled: false,
    photoComposer: { ...defaultPhotoComposer, chapterIcons: pack },
    moduleVisibility: { ...demo.moduleVisibility, TRANSFER: true },
    hiddenBlocks: [], galleryPhotos: ["/portrait.jpg"], coordinatorName: "Ева", coordinatorPhone: "+79991234567",
    faqItems: [{ id: "q", question: "Где встречаемся?", answer: "У пруда" }],
    wishlistText: "Будем рады видеть вас",
  };
  return renderToStaticMarkup(createElement(InvitationPreview, { isPublic: published }));
}

test("an existing free draft previews the new edition without changing an older live invitation", () => {
  const live = render();
  assert.ok(live.includes("data-invitation-links="));
  assert.ok(!live.includes("data-photo-chapters="));
  const preview = render({ published: false });
  assert.ok(!preview.includes("data-invitation-links="));
  assert.ok(preview.includes('data-photo-chapters="INK"'));
  for (const edition of [{ free: false, pack: "PORCELAIN" }, { theme: "FOLK", pack: "ETCHING" }, { theme: "CLASSIC", pack: "RELIEF" }]) {
    const other = render(edition);
    assert.ok(!other.includes("data-photo-chapters="));
    assert.ok(!other.includes("data-photo-icon="));
    assert.equal(other.includes("data-invitation-links="), edition.theme !== "FOLK");
  }
});

test("each Photo Studio pack illustrates the actual visible chapters, including post-wedding, with local paint", () => {
  const drawings = new Set();
  for (const pack of packs) {
    const before = render({ pack });
    const after = render({ pack, postWedding: true });
    assert.ok(!before.includes("data-invitation-links="));
    assert.ok(before.includes('href="tel:+79991234567"'));
    assert.ok(before.includes('href="sms:+79991234567"'));
    assert.ok(before.includes("data-location-actions"));
    assert.ok(!after.includes('data-photo-icon="RSVP"'));
    const chapters = [...before.matchAll(/data-photo-icon="(\w+)"/g)].map(([, chapter]) => chapter).sort();
    assert.deepEqual(chapters, ["COORDINATOR", "COUNTDOWN", "DRESS_CODE", "FAQ", "GALLERY", "MAP", "RSVP", "TIMELINE", "TRANSFER", "WELCOME", "WISHLIST"]);
    const icons = Array.from(before.matchAll(/<svg [^>]*data-photo-icon="\w+"[^>]*>.*?<\/svg>/gs), m => m[0]);
    const thankYou = after.match(/<svg [^>]*data-photo-icon="POST_WEDDING"[^>]*>.*?<\/svg>/s)?.[0];
    assert.equal(icons.length, 11);
    assert.ok(thankYou);
    const paint = new Set();
    for (const icon of [...icons, thankYou]) {
      assert.ok(icon.includes('data-photo-pack="' + pack + '"'));
      assert.ok(icon.includes('aria-hidden="true"'));
      const ids = [...icon.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
      for (const [, ref] of icon.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref));
      if (icon !== thankYou) for (const id of ids) {
        assert.ok(!paint.has(id));
        paint.add(id);
      }
      drawings.add([...icon.matchAll(/ d="([^"]+)"/g)].map(([, path]) => path).join(" "));
    }
  }
  assert.equal(drawings.size, 60);
});

test("the chooser shows five collections of real guest icons and reflects the saved selection", () => {
  for (const chosen of ["PORCELAIN", "ETCHING"]) {
    const markup = renderToStaticMarkup(createElement(PhotoChapterPicker, {
      settings: { ...defaultPhotoComposer, chapterIcons: chosen },
      onChange: () => { throw new Error("rendering must not overwrite saved settings"); },
    }));
    const choices = [...markup.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*data-chapter-icons-choice="([^"]+)"[^>]*>(.*?)<\/button>/g)];
    assert.deepEqual(choices.map(([, , pack]) => pack), packs);
    for (const [, pressed, pack, body] of choices) {
      assert.equal(pressed, String(pack === chosen));
      const sample = [...body.matchAll(/data-photo-icon="([^"]+)" data-photo-pack="([^"]+)"/g)];
      assert.deepEqual(sample.map(([, chapter]) => chapter), ["COUNTDOWN", "TIMELINE", "RSVP"]);
      assert.ok(sample.every(([, , selectedPack]) => selectedPack === pack));
    }
  }
});
