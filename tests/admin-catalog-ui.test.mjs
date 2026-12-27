import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const files = [
  "features/admin/ui/catalog-layout.tsx", "features/admin/ui/catalog-workspace.tsx",
  "features/admin/ui/content-catalog-panel.tsx", "features/admin/demo/catalog.tsx",
];
const location = file => new URL("../src/" + file, import.meta.url).href;
registerHooks({
  resolve(name, context, next) {
    if (name.endsWith(".module.css")) {
      return { shortCircuit: true, url: "data:text/javascript,export default new Proxy({}, {get: (_, key) => String(key)})" };
    }
    if (name.endsWith("/invitation-cover") || name.endsWith("/editorial-demo")) {
      const source = name.endsWith("/invitation-cover")
        ? "export const InvitationCover = () => 'Обложка'"
        : "export const makeEditorialDemo = () => ({})";
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(source) };
    }
    if (name === "next/link") return next(name + ".js", context);
    if (name.startsWith("@/")) return { shortCircuit: true, url: location(name.slice(2) + ".ts") };
    if (name.startsWith(".") && !/\.[mc]?[jt]sx?$/.test(name) && context.parentURL?.includes("/src/features/admin/")) {
      const match = files.find(file => location(file) === new URL(name + ".tsx", context.parentURL).href);
      return { shortCircuit: true, url: new URL(name + (match ? ".tsx" : ".ts"), context.parentURL).href };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!files.map(location).includes(url)) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: "catalog.tsx", compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

test("one catalog switcher exposes just the two current areas", async () => {
  const { CatalogLayout } = await import(location(files[0]));
  const html = renderToStaticMarkup(createElement(CatalogLayout, { active: "texts", onChange() {} }, createElement(Fragment)));
  assert.match(html, /Каталог материалов/);
  assert.match(html, /aria-pressed="true"[^>]*>.*?Тексты<\/button>/s);
  assert.match(html, /aria-pressed="false"[^>]*>.*?Дизайны<\/button>/s);
  assert.doesNotMatch(html, /Шрифты|Палитры|Музыка|Медиа|Квиз|Legacy/ui);
});

test("catalog shows only current designs; demo cards never link out", async () => {
  const { CatalogDesigns } = await import(location(files[0]));
  for (const mode of ["live", "demo"]) {
    const html = renderToStaticMarkup(createElement(CatalogDesigns, { mode }));
    assert.deepEqual([...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map(([,name]) => name), ["Вдвоём","Море на двоих","Оранжерея","Вспышка","Свет","Ещё кадр","На повторе","Сладко!","Бархатный сезон","Синий час","Голубая гортензия","Майская сирень","Свадебная вечеринка","Белое тиснение","Резной терем","Алый платок"]);
    assert.equal((html.match(/Обложка/g) || []).length, 16);
    assert.equal((html.match(/<article\b/g) || []).length, 16);
    assert.doesNotMatch(html, /Фотостудия|Красное окно|Villa Toscana|Фарфор(?![а-яё])|План сада|Legacy/ui);
    if (mode === "live") {
      assert.deepEqual([...html.matchAll(/href="\/demo\/([^"]+)"/g)].map(([,slug]) => slug), ["in-frame","more-na-dvoih","oranzhereya","vspyshka","svet","eshche-kadr","na-povtore","sladko","barhatny-sezon","siniy-chas","golubaya-gortenziya","mayskaya-siren","svadebnaya-vecherinka","beloe-tisnenie","reznoy-terem","alyy-platok"]);
    } else assert.doesNotMatch(html, /\bhref=|\bsrc=|\/api\//u);
  }
});

test("live and demo text library render only their own editable text flows", async () => {
  const { CatalogWorkspace } = await import(location(files[1]));
  const { DemoCatalog } = await import(location(files[3]));
  const row = { id: "lake", category: "warm", title: "Приглашение у озера", content: "Ждём вас на нашем празднике!" };
  const seed = "Дорогие гости! Приглашаем вас на торжество в честь свадьбы {partnerOne} и {partnerTwo}. Для нас будет большой радостью провести этот день рядом с вами.";
  const admin = renderToStaticMarkup(createElement(CatalogWorkspace, { templates: [
    row,
    { ...row, id: "seed", title: "Точное совпадение", content: " " + seed + " " },
    { ...row, id: "customized", title: "Отредактированный вариант", content: seed + " Празднуем у озера." },
  ] }));
  assert.doesNotMatch(admin, /Точное совпадение/);
  assert.match(admin, /Отредактированный вариант/);
  assert.match(admin, /Приглашение у озера/);
  assert.match(admin, /Стиль текста/);
  assert.match(admin, /Добавить текст/);
  assert.match(admin, /Удалить Приглашение у озера/);
  assert.doesNotMatch(admin, /MP3|Шрифты|Палитры|Медиа|Квиз|Legacy/ui);
  const demo = renderToStaticMarkup(createElement(DemoCatalog));
  assert.match(demo, /Добавить материал/);
  assert.match(demo, /Тёплое письмо/);
  assert.match(demo, /Изменить/);
  assert.match(demo, /Отключить/);
  assert.doesNotMatch(demo, /href=|src=|\/api\/|MP3|Промокоды|Квиз|Legacy/ui);
});
