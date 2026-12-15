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
    if (name === "./countdown-atelier" || name === "./countdown-sculpture") return next(name + ".tsx", context);
    return next(name, context);
  },
  load(url, context, next) {
    if (/\/countdown-(art|atelier|sculpture)\.module\.css$/.test(url))
      return { shortCircuit: true, format: "module", source: "export default new Proxy({}, {get: (_, name) => name})" };
    if (!/\/countdown-(art|atelier|sculpture)\.tsx$/.test(url)) return next(url, context);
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
const drawing = markup => Array.from(markup.matchAll(/<svg\b.*?<\/svg>/gs), m => m[0]).filter(svg => !svg.startsWith('<svg class="paintDefs"')).join("");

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

test("the Photo Studio chooses a distinct print composition without changing any saved style or timer value", () => {
  const finishes = ["MINIMAL", ...styles, "TILES", "CRYSTAL", "DIAL"];
  const compositions = new Set();
  for (const style of finishes) {
    const actual = render(style, { collection: true, values: [43210, 4, 8, 24] });
    const mini = render(style, { collection: true, compact: true, values: [43210, 4, 8, 24] });
    assert.match(actual, /data-countdown-edition="atelier"/, style);
    assert.match(actual, new RegExp(`data-countdown-style="${style}"`), style);
    assert.match(mini, /data-countdown-edition="atelier"/, style);
    const art = drawing(actual).replace(/clock-[a-zA-Z0-9_-]+/g, "ink");
    assert.ok(art.length > 100, style);
    compositions.add(art);
    const values = [...actual.matchAll(/data-countdown-value="\w+"[^>]*>(\d+)<\/strong>/g)].map(([, value]) => value);
    assert.deepEqual(values, ["43210", "04", "08", "24"]);
    assert.doesNotMatch(render(style), /data-countdown-edition/, style);
  }
  assert.equal(compositions.size, finishes.length);
  for (const style of ["CARVED", "FILM", "FLIP"])
    assert.equal(render(style, { collection: true }), render(style), style);
});

test("every interactive Photo Studio object has independently authored depth planes", () => {
  for (const style of ["MINIMAL", ...styles, "TILES", "CRYSTAL", "DIAL"]) {
    for (const compact of [false, true]) {
      const actual = render(style, { collection: true, compact, values: [43210, 4, 8, 24] });
      for (const plane of ["base", "body", "bezel", "glint"])
        assert.equal((actual.match(new RegExp(`data-clock-plane="${plane}"`, "g")) ?? []).length, 1, style + ":" + plane);
      const artwork = drawing(actual);
      assert.match(artwork, /data-clock-volume=/, style);
      assert.match(artwork, /data-clock-facet=/, style);
      const surfaces = new Set([...artwork.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id));
      for (const [, ref] of artwork.matchAll(/url\(#([^\)]+)\)/g)) assert.ok(surfaces.has(ref), style + ":" + ref);
      assert.equal((actual.match(/data-countdown-value=/g) ?? []).length, 4, style);
    }
    assert.doesNotMatch(render(style), /data-clock-plane|data-clock-volume/, style);
  }
});
