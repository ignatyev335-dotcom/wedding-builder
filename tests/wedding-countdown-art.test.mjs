import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/"))
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    return next(name, context);
  },
  load(url, context, next) {
    if (url.endsWith("/countdown-art.module.css"))
      return { shortCircuit: true, format: "module", source: "export default new Proxy({}, {get: (_, name) => name})" };
    if (!url.endsWith("/countdown-art.tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});
const { CountdownArt } = await import("../src/features/constructor/ui/theme/countdown-art.tsx");
const { weddingCopy } = await import("@/features/wedding/lib/wedding-copy");
const styles = ["LETTER", "BOTANICAL", "ARCH", "RIBBON", "VOWS", "SEAL", "PETALS", "PEARL"];
const render = (style, props) => renderToStaticMarkup(createElement(CountdownArt, { style, ...props }));
const drawing = markup => Array.from(markup.matchAll(/<svg\b.*?<\/svg>/gs), m => m[0]).filter(svg => !svg.includes("<defs>")).join("");

test("each wedding timer uses its own engraving, also visible on the picker without a second live clock", () => {
  const designs = new Set();
  for (const style of styles) {
    const full = render(style);
    const sample = render(style, { compact: true });
    assert.match(full, /role="timer"/);
    assert.match(sample, /^<span[^>]*aria-hidden="true"/);
    assert.doesNotMatch(sample, /role="timer"|data-countdown-style|<div/);
    const art = drawing(full);
    assert.match(art, /<path /, style);
    assert.equal(drawing(sample), art, style);
    assert.doesNotMatch(art, /\bid=|<image\b/, "inline art can repeat on the page without shared IDs or external assets");
    designs.add(art);
  }
  assert.equal(designs.size, styles.length);
});

test("ornaments never replace or truncate actual values and translated units", () => {
  const units = ["days", "hours", "minutes", "seconds"];
  for (const style of [...styles, "CARVED", "FILM", "FLIP"]) {
    for (const language of ["RU", "EN", "ZH"]) {
      for (const values of [[1234567, 23, 59, 9], [0, 0, 0, 0]]) {
        const html = render(style, { language, values });
        const cells = [...html.matchAll(/<strong[^>]*data-countdown-value="(\w+)"[^>]*>(\d+)<\/strong>/g)];
        assert.deepEqual(cells.map(([, unit]) => unit), units);
        assert.deepEqual(cells.map(([, , n]) => n), values.map(n => String(n).padStart(2, "0")));
        const captions = [...html.matchAll(/<small[^>]*>([^<]+)<\/small>/g)];
        assert.deepEqual(captions.map(([, label]) => label), units.map(unit => weddingCopy[language][unit]));
      }
    }
  }
});

test("layered finishes use locally scoped paint and keep old carved and film art unchanged", () => {
  const finishes = [...styles, "CRYSTAL", "DIAL"];
  const group = renderToStaticMarkup(createElement("div", {},
    [...finishes, ...finishes, "CARVED", "FILM", "FLIP"].map((style, index) =>
      createElement(CountdownArt, { key: index, style, compact: index < finishes.length })),
  ));
  const ids = [...group.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
  assert.ok(ids.length >= 2 * finishes.length, "each finish needs its own non-flat paint");
  assert.equal(new Set(ids).size, ids.length, "proofs must never reuse the live clock's paint");
  const references = [...group.matchAll(/url\(#([^\)]+)\)/g)].map(([, id]) => id);
  assert.equal(references.length, ids.length);
  assert.deepEqual(new Set(references), new Set(ids));
  for (const style of ["CARVED", "FILM", "FLIP"])
    assert.doesNotMatch(render(style), /Gradient|<defs>/, style);
});
