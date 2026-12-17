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
        return { shortCircuit: true, url: "data:text/javascript,export default {sharing:'sharing',primary:'primary',copy:'copy',textAction:'textAction'}" };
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
function assertEditFirst(html) {
  assert.match(html, /<a class="primary" href="\/builder\/test-site">.*?Редактировать<\/a>/s);
  assert.equal(html.match(/class="primary"/g)?.length, 1);
  assert.match(html, /href="\/wedding\/test-wedding\?preview=1"/);
  assert.ok(html.indexOf("Редактировать") < html.indexOf("Предпросмотр"));
}

test("edit comes first and the guest link has its own secondary action for live invitations", () => {
  for (const [stage, coverRequired] of [["clean", false], ["dirty", false], ["dirty", true]]) {
    const html = sharing(stage, coverRequired);
    assertEditFirst(html);
    assert.match(html, /<button[^>]+class="copy"[^>]*>.*?Скопировать ссылку<\/span><\/button>/s);
    assert.ok(html.indexOf("Предпросмотр") < html.indexOf("Ссылка для гостей"));
    if (stage === "dirty") assert.match(html, /Гости видят прежнюю версию/);
    assert.match(html, /href="\/wedding\/test-wedding"/);
    assert.match(html, /Публикация и PIN/);
    assert.match(html, /Снять с публикации/);
    assert.doesNotMatch(html, /Обновить публикацию/);
    if (coverRequired) assert.match(html, /href="\/builder\/test-site\?tab=design&amp;section=cover"[^>]*>Добавить фото/);
    else assert.doesNotMatch(html, /tab=design/);
  }
});

test("no guest copy action until first or repeated explicit publication is verified", () => {
  for (const [stage, cta] of [
    ["draft", "К публикации"], ["archived", "Опубликовать снова"], ["unverified", "Проверить публикацию"],
  ]) {
    const html = sharing(stage);
    assertEditFirst(html);
    assert.match(html, new RegExp('class="textAction" href="/builder/test-site\\?tab=publish">' + cta));
    assert.doesNotMatch(html, /Скопировать ссылку/);
  }
  assert.match(sharing("draft", true), /href="\/builder\/test-site\?tab=design&amp;section=cover">Добавить фото/);
});
