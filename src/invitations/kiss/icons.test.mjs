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
const { KissEvent } = await import("./icons.tsx");
const render = (icon, title = "", layout) =>
  renderToStaticMarkup(createElement(ProgramIcon, { theme: "kiss", icon, size: 26, title, layout }));

test("KISS uses its own distinct stamp for each event in the picker and the editable programme", () => {
  const keys = eventIconCodes.filter(code => code !== "none");
  const stamps = keys.map(icon => {
    const stamp = render(icon);
    assert.equal(stamp, renderToStaticMarkup(createElement(KissEvent, { icon, size: 26 })));
    assert.match(stamp, /<svg width="26" height="26".*aria-hidden="true"/);
    const editable = render(icon, "", {});
    assert.ok(editable.includes('data-layer="' + icon + '"') && editable.includes(stamp));
    return stamp;
  });
  assert.equal(new Set(stamps).size, keys.length);
});

test("KISS respects automatic, explicit and hidden programme icons", () => {
  assert.equal(render(undefined, "Сбор гостей"), render("welcome"));
  assert.equal(render(undefined, "Торт"), render("cake"));
  assert.equal(render("photo", "Торт"), render("photo"));
  assert.equal(render(undefined, "Свободное время"), render("neutral"));
  assert.equal(render("none", "Торт", {}), "");
});
