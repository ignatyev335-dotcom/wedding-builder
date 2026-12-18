import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const root = new URL("../", import.meta.url);
const liveEditor = new URL("src/features/admin/ui/visual-editor-client.tsx", root).href;
const demoProjects = new URL("src/features/admin/demo/projects.tsx", root).href;
const demoState = new URL("src/features/admin/demo/state.ts", root).href;
const modules = new Set([liveEditor, demoProjects]);

registerHooks({
  resolve(name, context, next) {
    if (modules.has(context.parentURL)) {
      if (name.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
      if (name === "./state") return { shortCircuit: true, url: demoState };
      if (name === "next/link") return next(name + ".js", context);
      if (name === "next/navigation") return { shortCircuit: true, url: "data:text/javascript,export const useRouter=()=>({push(){},replace(){}})" };
      if (name.startsWith("@/")) return { shortCircuit: true, url: new URL("src/" + name.slice(2) + ".ts", root).href };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!modules.has(url)) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: "editor.tsx", compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { VisualEditorClient, AdminEditorAppearance } = await import(liveEditor);
const { DemoClients, DemoEditor, DemoProjects, demoClients } = await import(demoProjects);
const { contentBlockCodes, optionalModules } = await import("../src/entities/wedding/model.ts");

const sample = {
  id: "editor-site", slug: "editor-fixture", owner: "owner@example.test", draftVersion: "2026-12-16T00:00:00.001Z",
  partnerOneName: "Степан", partnerTwoName: "Варвара", weddingDate: "2030-07-14", ceremonyTime: "16:00",
  venueName: "", venueAddress: "", invitationText: "", countdownTitle: "Осталось", transferDescription: "",
  transferTime: "", transferMeetingPoint: "", wishlistText: "", noFlowersEnabled: false, noFlowersText: "",
  postWeddingThankYouText: "", postWeddingPhotoUrl: "", coordinatorName: "", coordinatorRole: "", coordinatorPhone: "",
  fontCode: "MARCK", cardStyle: "PLAIN", designThemeId: null, blockOrder: [...contentBlockCodes],
  moduleVisibility: Object.fromEntries(optionalModules.map(code => [code, false])),
};
const render = (component, props) => renderToStaticMarkup(createElement(component, props));
const plans = /премиум|vip|бесплатный|тариф|своих заявок/iu;

test("admin editor names are consistent, and a draft iframe is not confused with the public URL", () => {
  const page = render(VisualEditorClient, { sites: [{ ...sample, label: "Степан и Варвара" }], selectedSite: sample,
    appearance: { kind: "legacy", designThemes: [] }, allBlocks: [...contentBlockCodes] });
  assert.match(page, /Имя жениха<\/span><input[^>]*value="Степан"/u);
  assert.match(page, /Имя невесты<\/span><input[^>]*value="Варвара"/u);
  assert.doesNotMatch(page, /Первое имя|Второе имя|<span>Время начала<\/span>|<span>Карточки<\/span>/u);
  assert.match(page, /<span>Раздел приглашения<\/span><select/u);
  assert.match(page, /<button[^>]*aria-pressed="true"[^>]*>[^]*Телефон<\/button>/u);
  assert.match(page, /src="\/wedding\/editor-fixture\?editorPreview=0"/u);
  assert.match(page, /Предпросмотр черновика/u);
  assert.match(page, /Сохранить черновик/u);
  assert.equal((page.match(/<iframe/gu) || []).length, 1);
});

test("demo uses the same labels; names match the fresh fixture, and editor never shows plans", () => {
  const page = render(DemoEditor, { projectId: "p1" });
  assert.match(page, /Имя жениха<\/span><input[^>]*value="Степан"/u);
  assert.match(page, /Имя невесты<\/span><input[^>]*value="Варвара"/u);
  assert.match(page, /Степан и Варвара/u);
  assert.match(page, /Сравнить с публикацией/u);
  assert.doesNotMatch(page, plans);
  const missing = render(DemoEditor, { projectId: "not-an-id" });
  assert.doesNotMatch(missing, /Степан|Варвара/u);
});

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

test("template-managed designs show their actual template and no ineffective legacy controls", () => {
  for (const [name, customizable] of [["Фотоприглашение", true], ["Минимализм", false], ["Русская свадьба", false], ["Красное окно", false], ["Villa Toscana", false]]) {
    const page = render(AdminEditorAppearance, {
      draft: { ...sample, designThemeId: "dormant-theme-id" }, appearance: { kind: "template", name, customizable },
      updateDraft() {},
    });
    assert.ok(page.includes(name));
    assert.doesNotMatch(page, /<select|<input|dormant-theme-id|Карточки|Шрифт/u);
  }
  const legacy = render(AdminEditorAppearance, {
    draft: sample, appearance: { kind: "legacy", designThemes: [{ id: "legacy-theme", name: "Ретро" }] },
    updateDraft() {},
  });
  assert.equal(legacy.match(/<select/g)?.length, 3);
  assert.match(legacy, /Ретро/u);
});
