import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { eventIconCodes } from "../../entities/wedding/model.ts";

const source = new URL("../../", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name.endsWith(".css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
    if (name === "next/image") return next(name + ".js", context);
    if (name.startsWith("@/") || (context.parentURL?.startsWith(source.href) && name.startsWith(".") && !/\.tsx?$/.test(name))) {
      const file = name.startsWith("@/") ? new URL(name.slice(2), source) : new URL(name, context.parentURL);
      return next(file.href + (existsSync(new URL(file.href + ".ts")) ? ".ts" : ".tsx"), context);
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { ProgramIcon } = await import("../program-icon.tsx");
const { BloomEvent } = await import("./icons.tsx");
function symbol(icon, title = "Танец", size = 24, layout) {
  return renderToStaticMarkup(createElement(ProgramIcon, { theme: "bloom", icon, title, size, layout }));
}

test("BLOOM prints the same independent two-ink drawing in the picker, phone and wide programme", () => {
  const motifs = new Set();
  for (const icon of eventIconCodes.filter(code => code !== "none")) {
    const picker = symbol(icon);
    assert.deepEqual(new Set(picker.match(/#[0-9a-f]{6}/g)), new Set(["#234ac6", "#dc3432"]));
    assert.match(picker, /aria-hidden="true"/);
    motifs.add(picker);
    for (const size of [24, 44, 62, 64]) {
      const expected = renderToStaticMarkup(createElement(BloomEvent, { icon, size }));
      assert.equal(symbol(icon, "Новый заголовок", size), expected);
      assert.equal(expected, picker.replace('width="24" height="24"', 'width="' + size + '" height="' + size + '"'));
      const studio = symbol(icon, "Салют", size, {});
      assert.ok(studio.includes('data-layer="' + icon + '"') && studio.includes(expected));
    }
  }
  assert.equal(motifs.size, 11);
});

test("BLOOM infers the artwork only for auto and respects an explicit blank layer", () => {
  for (const [title, icon] of Object.entries({
    "Церемония": "vows", "Встреча в саду": "welcome", "Первый танец": "dance",
    "Фото пары": "photo", "Ужин": "dinner", "Торт": "cake", "Букет": "flowers",
    "Салют": "party", "Отъезд": "travel", "Сюрприз": "neutral",
  })) {
    assert.equal(symbol(undefined, title), symbol(icon));
    assert.equal(symbol("heart", title), symbol("heart"));
    assert.equal(symbol("none", title, 44, {}), "");
  }
});
