import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

registerHooks({
  resolve(name, context, next) {
    if (name === "@/features/constructor/model/wedding-store")
      return { shortCircuit: true,
        url: "data:text/javascript,export function useWeddingStore() { return globalThis.__photoCoverTestState; }" };
    if (name === "@/features/constructor/ui/theme/photo-composer-cover")
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".tsx", import.meta.url).href };
    if (name.startsWith("@/"))
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    if (name === "./cover-placement") return next(name + ".tsx", context);
    if (["./invitation-time", "./photo-composer", "./studio-cover-device", "./design-proof"].includes(name))
      return next(name + ".ts", context);
    if (name === "next/image") return { shortCircuit: true,
      url: "data:text/javascript,export default function Image() { return null; }" };
    return next(name, context);
  },
  load(url, context, next) {
    if (/\/(photo-(composer-cover|composer-editor|hero)|studio)\.module\.css$/.test(url))
      return { shortCircuit: true, format: "module", source: "export default new Proxy({}, {get: (_, name) => name})" };
    if (!/\/(photo-composer-(cover|editor)|cover-placement)\.tsx$/.test(url)) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { PhotoComposerCover } = await import("../src/features/constructor/ui/theme/photo-composer-cover.tsx");
const { PhotoComposerEditor } = await import("../src/features/studio/photo-composer-editor.tsx");
const { defaultPhotoComposer, wholePhotoCrop } = await import("@/features/constructor/lib/photo-composer");
const { designProof } = await import("@/features/studio/design-proof");
const photo = "/my-test-cover.jpg";
const crop = { ...wholePhotoCrop, zoom: 1.8 };
const scene = { slug: "in-frame", first: "Мария", second: "Глеб", weddingDate: "2030-07-14",
  device: "mobile", photo };

test("modern photo cover draws text directly on the photo without disturbing its crop, gradient or caption coordinates", () => {
  for (const caption of ["PLAIN", "PAPER", "GLASS"]) {
    const settings = { ...defaultPhotoComposer, caption, lettering: "CLASSIC", overlay: "DEEP",
      mobile: { x: .25, y: .75 }, cropMobile: crop, kicker: "Наш день" };
    const legacy = renderToStaticMarkup(createElement(PhotoComposerCover, { ...scene, settings }));
    assert.match(legacy, new RegExp(`data-composer-caption="${caption}"`));

    const modern = renderToStaticMarkup(createElement(PhotoComposerCover, { ...scene, settings, plainCaption: true }));
    assert.equal(modern, legacy.replace(`data-composer-caption="${caption}"`, 'data-composer-caption="PLAIN"'));
    assert.match(modern, /data-composer-shade="DEEP"/);
    assert.match(modern, /data-composer-align="left"/);
    assert.match(modern, /data-composer-y="0.75"/);
    assert.match(modern, /--composer-crop-zoom:1.8/);
    assert.match(modern, /Наш день/);
    assert.equal(settings.caption, caption, "the archived caption still lives in the editable JSON");
  }
});

test("photo template proofs flag the current free edition only, not archived designs", () => {
  const draft = { currentTheme: "EDITORIAL", partnerOneName: "Лев", partnerTwoName: "Яна",
    weddingDate: "2030-07-14", language: "RU", heroImageDesktop: photo,
    photoComposer: { ...defaultPhotoComposer, caption: "PAPER" },
  };
  for (const surface of ["catalog", "draft"]) {
    const current = designProof({ ...draft, designPolicy: "TEMPLATE_TIERS" }, "EDITORIAL", surface);
    assert.equal(current.plainCaption, true);
    assert.equal(current.photoComposer.caption, "PAPER");
    assert.equal(Boolean(designProof(draft, "EDITORIAL", surface).plainCaption), false);
    assert.equal(Boolean(designProof({ ...draft, designPolicy: "TEMPLATE_TIERS" }, "FOLK", surface).plainCaption), false);
  }
});

test("the cover editor offers only three gradient choices when a photo exists and no caption box options", () => {
  const settings = { ...defaultPhotoComposer, lettering: "CLASSIC", caption: "PAPER" };
  const fixture = { designPolicy: "TEMPLATE_TIERS", currentTheme: "EDITORIAL", language: "RU",
    partnerOneName: "Лев", partnerTwoName: "Яна", weddingDate: "2030-07-14",
    moduleVisibility: { MAP: true }, platformContent: { mapEnabled: true },
  };
  for (const heroImageDesktop of [photo, null]) {
    globalThis.__photoCoverTestState = { ...fixture, heroImageDesktop };
    const markup = renderToStaticMarkup(createElement(PhotoComposerEditor, { slug: "in-frame", settings }));
    assert.doesNotMatch(markup, /data-composer-caption-style|Подложка надписи|data-composer-caption="PAPER"/);
    assert.match(markup, /data-composer-caption="PLAIN"/);
    assert.equal((markup.match(/data-composer-overlay=/g) ?? []).length, heroImageDesktop ? 3 : 0);
  }
});

test("names-only gets its own headline layout instead of cramming a full pair into the details row", () => {
  const choice = { ...defaultPhotoComposer, lettering: "AIR", cropMobile: crop, scaleMobile: 1.45 };
  const render = (textMode, names = {}, extra = {}) => renderToStaticMarkup(createElement(PhotoComposerCover, {
    ...scene, ...names, plainCaption: true, settings: { ...choice, textMode, ...extra },
  }));
  const details = render("DETAILS", {first: "Михаил", second: "София"});
  const namesOnly = render("NAMES", {first: "Михаил", second: "София"});
  assert.match(details, /data-flow="row"/);
  assert.match(namesOnly, /data-names-focus="" data-flow="stack"/);
  assert.match(namesOnly, /--letter-size:1.45/);
  assert.doesNotMatch(namesOnly, /data-photo-kicker|data-photo-meta|<time/);
  assert.match(namesOnly, /Михаил/);
  assert.match(namesOnly, /София/);
  assert.match(render("NAMES", {first: "Лев", second: "Яна"}), /data-names-focus="" data-flow="row"/);
  assert.doesNotMatch(render("NAMES", {}, {lettering: undefined}), /data-names-focus/);
  assert.doesNotMatch(render("CUSTOM", {}, {customText: "Солнечный август"}), /data-names-focus/);
});
