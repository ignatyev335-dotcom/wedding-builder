import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const root = new URL("../", import.meta.url);
const demoProjects = new URL("src/features/admin/demo/projects.tsx", root).href;
const demoState = new URL("src/features/admin/demo/state.ts", root).href;
const modules = new Set([demoProjects]);

registerHooks({
  resolve(name, context, next) {
    if (modules.has(context.parentURL)) {
      if (name.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
      if (name === "./state") return { shortCircuit: true, url: demoState };
      if (name === "next/link") return next(name + ".js", context);
      if (name.startsWith("@/")) return { shortCircuit: true, url: new URL("src/" + name.slice(2) + ".ts", root).href };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!modules.has(url)) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: "directory.tsx", compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { DemoClients, DemoProjects, demoClients } = await import(demoProjects);
const render = (component, props) => renderToStaticMarkup(createElement(component, props));

test("demo clients are a searchable read-only directory pointing only to exact demo owner routes", () => {
  const page = render(DemoClients);
  assert.match(page, /Поиск клиентов/u);
  assert.match(page, /<table/u);
  assert.match(page, /<th[^>]*>Клиент<\/th>/u);
  assert.match(page, /<th[^>]*>Приглашения<\/th>/u);
  assert.match(page, /Найдено: 3 из 3/u);
  assert.deepEqual([...page.matchAll(/href="([^"]+)"/g)].map(([,href]) => href.replaceAll("&amp;", "&")), [
    "/admin/demo?section=projects&owner=c1",
    "/admin/demo?section=projects&owner=c2",
    "/admin/demo?section=projects&owner=c3",
  ]);
  assert.doesNotMatch(page, /<select|<textarea|<form|оплат|премиум|vip|бесплатный|тариф/iu);
  assert.ok(demoClients.every(client => !("plan" in client)));
});

test("an owner-scoped demo project list never degrades to all projects", () => {
  const page = render(DemoProjects, { ownerId: "c2" });
  assert.match(page, /Михаил и Таисия/u);
  assert.match(page, /Найдено: 1 из 1/u);
  assert.match(page, /Все приглашения/u);
  assert.doesNotMatch(page, /Степан и Варвара|Глеб и Лада|Создать приглашение/u);
  const missing = render(DemoProjects, { ownerId: "not-an-owner" });
  assert.match(missing, /Нет такого клиента/u);
  assert.doesNotMatch(missing, /Степан|Варвара|Михаил|Таисия|Глеб|Лада/u);
});
