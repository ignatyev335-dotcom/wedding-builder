import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const component = new URL("../src/app/dashboard/project-actions.tsx", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (context.parentURL === component.href) {
      if (name === "./dashboard.module.css") {
        return { shortCircuit: true, url: "data:text/javascript,export default {sharing:'sharing',primary:'primary',textAction:'textAction'}" };
      }
      if (name === "next/navigation") return { shortCircuit: true, url: "data:text/javascript,export const useRouter=()=>({})" };
      if (name === "next/link") {
        const link = "import { createElement } from 'react'; export default function Link({prefetch,...props}){return createElement('a',props)}";
        return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(link.replace("'react'", JSON.stringify(next("react", context).url))) };
      }
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (url !== component.href) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(component, "utf8"), {
      fileName: component.pathname,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});
const { ProjectActions } = await import(component);

function sharing(stage, coverRequired = false) {
  return renderToStaticMarkup(createElement(ProjectActions, {
    siteId: "test-site", slug: "test-wedding", stage, coverRequired, publishedFilter: false,
  }));
}
const primaryCopy = /<button[^>]+class="primary"[^>]*>.*?Скопировать ссылку<\/button>/s;

test("copying the current guest link is the primary action for every verified live invitation", () => {
  for (const [stage, coverRequired, hint] of [
    ["clean", false, /Правки появляются на сайте после сохранения/],
    ["dirty", false, /появятся, когда вы измените само приглашение/],
    ["dirty", true, /Гости видят прежнюю версию.+Добавьте фото/],
  ]) {
    const html = sharing(stage, coverRequired);
    assert.match(html, primaryCopy);
    assert.match(html, hint);
    assert.match(html, /href="\/wedding\/test-wedding"/);
    assert.match(html, /Публикация и PIN/);
    assert.match(html, /Снять с публикации/);
    assert.doesNotMatch(html, /Обновить публикацию|href="[^"]+preview=1"/);
    if (coverRequired) assert.match(html, /href="\/builder\/test-site\?tab=design&amp;section=cover"[^>]*>Добавить фото/);
    else assert.doesNotMatch(html, /tab=design/);
  }
});

test("no guest copy action until first or repeated explicit publication is verified", () => {
  for (const [stage, cta] of [
    ["draft", "К публикации"], ["archived", "Опубликовать снова"], ["unverified", "Проверить публикацию"],
  ]) {
    const html = sharing(stage);
    assert.match(html, new RegExp('class="primary" href="/builder/test-site\\?tab=publish">' + cta));
    assert.match(html, /href="\/wedding\/test-wedding\?preview=1"/);
    assert.doesNotMatch(html, /Скопировать ссылку/);
  }
  assert.match(sharing("draft", true), /class="primary" href="\/builder\/test-site\?tab=design&amp;section=cover">Добавить фото/);
});
