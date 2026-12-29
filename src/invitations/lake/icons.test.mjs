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
const { LakeEvent } = await import("./icons.tsx");
function event(icon, title = "", size = 26, layout) {
  return renderToStaticMarkup(createElement(ProgramIcon, { theme: "lake", icon, title, size, layout }));
}

test("Every selectable LAKE motif scales from the picker to its own editable programme layer", () => {
  const keys = eventIconCodes.filter(code => code !== "none");
  const marks = new Set();
  for (const icon of keys) {
    for (const size of [26, 64]) {
      const expected = renderToStaticMarkup(createElement(LakeEvent, { icon, size }));
      assert.match(expected, /viewBox="0 0 48 48" aria-hidden="true"/);
      assert.ok(expected.includes('width="' + size + '" height="' + size + '"'));
      assert.equal(event(icon, "", size), expected);
      const editable = event(icon, "", size, {});
      assert.ok(editable.includes('data-layer="' + icon + '"'));
      assert.ok(editable.includes(expected));
      marks.add(expected);
    }
  }
  assert.equal(marks.size, keys.length * 2);
});

test("LAKE respects overrides, title inference and disabled artwork", () => {
  assert.equal(event(undefined, "Обмен клятвами"), event("vows"));
  assert.equal(event(undefined, "Первый танец"), event("dance"));
  assert.equal(event(undefined, "На закате"), event("neutral"));
  assert.equal(event("flowers", "Первый танец"), event("flowers"));
  assert.equal(event("none", "Банкет", 42, {}), "");
});
