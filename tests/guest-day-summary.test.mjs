import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const src = new URL("../src/", import.meta.url);
const view = new URL("features/constructor/ui/guest-day-summary.tsx", src);
const fixtureSource = "data:text/javascript,export function useWeddingStore(selector){return selector(globalThis.__guestDay)}";
registerHooks({
  resolve(name, context, next) {
    if (context.parentURL !== view.href) return next(name, context);
    if (name.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
    if (name === "@/features/constructor/model/wedding-store") return { shortCircuit: true, url: fixtureSource };
    if (name.startsWith("@/") || name.startsWith("./")) {
      return { shortCircuit: true, url: new URL((name.startsWith("@/") ? name.slice(2) : name) + ".ts", name.startsWith("@/") ? src : view).href };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (url !== view.href) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(view, "utf8"), {
      fileName: view.pathname, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { GuestDaySummary } = await import(view);
const draft = {
  moduleVisibility: { TIMELINE: true },
  platformContent: { timelineEnabled: true },
  timelineEvents: [
    { id: "1", time: "15:30", title: "Сбор гостей" },
    { id: "2", time: "16:00", title: "Церемония" },
    { id: "3", time: "16:30", title: "Фотографии" },
    { id: "4", time: "17:00", title: "Ужин" },
    { id: "5", time: "18:00", title: "Танец" },
  ],
  hiddenBlocks: [],
  coordinatorName: "  Елизавета  ",
  coordinatorRole: "  Распорядитель  ",
  coordinatorPhone: " 8 (901) 123-45-67 ",
  weddingDate: "2099-06-01",
  postWeddingMode: false,
  postWeddingAutoEnabled: false,
  guests: [{ phone: "PRIVATE GUEST PHONE", magicToken: "PRIVATE GUEST TOKEN" }],
  crewPin: "PRIVATE CREW PIN",
  crewTiming: [{ title: "PRIVATE CREW DETAIL" }],
};

function render(patch = {}) {
  globalThis.__guestDay = { ...draft, ...patch };
  return renderToStaticMarkup(createElement(GuestDaySummary, { onOpen() {} }));
}

test("summary uses live-draft agenda order and at most four rows", () => {
  const html = render();
  assert.match(html, /data-guest-day-summary=""/);
  assert.match(html, /Программа для гостей/);
  assert.match(html, /15:30.*Сбор гостей.*16:00.*Церемония.*16:30.*Фотографии.*17:00.*Ужин/);
  assert.doesNotMatch(html, /Танец|PRIVATE/);
  assert.match(html, /Ещё 1 событие/);
  assert.match(html, /data-guest-day-open="TIMELINE"/);
  assert.match(html, /data-guest-day-open="COORDINATOR"/);
});

test("hidden sections do not present hidden guest-facing details as live", () => {
  for (const [patch, message] of [
    [{ moduleVisibility: { TIMELINE: false } }, /Программа скрыта/],
    [{ platformContent: { timelineEnabled: false } }, /Программа отключена/],
    [{ postWeddingMode: true }, /После свадьбы/],
    [{ weddingDate: "2000-06-01", postWeddingAutoEnabled: true }, /После свадьбы/],
  ]) {
    const html = render(patch);
    assert.match(html, message);
    assert.doesNotMatch(html, /Сбор гостей|15:30/);
    if (patch.postWeddingMode || patch.postWeddingAutoEnabled) assert.doesNotMatch(html, /Елизавета|901/);
  }
  const contactHidden = render({ hiddenBlocks: ["COORDINATOR"] });
  assert.match(contactHidden, /Контакт скрыт/);
  assert.doesNotMatch(contactHidden, /Елизавета|901/);
});

test("empty or incomplete rows provide a truthful fallback", () => {
  const html = render({
    timelineEvents: [{ id: "blank", time: "", title: " " }, { id: "no-time", time: "", title: "Фуршет" }],
    coordinatorName: " ",
  });
  assert.match(html, /Время не указано.*Фуршет/);
  assert.match(html, /Добавьте имя/);
  assert.doesNotMatch(html, /901/);
  assert.match(render({ timelineEvents: [] }), /Событий пока нет/);
});

test("the named coordinator shows role and a valid phone, but no phone action", () => {
  const html = render();
  assert.match(html, /Контакт для гостей.*Елизавета.*Распорядитель.*8 \(901\) 123-45-67/);
  assert.doesNotMatch(html, /href="(?:tel|sms):|PRIVATE/);
  assert.match(render({ coordinatorRole: "", coordinatorPhone: "wrong recipient" }), /Координатор свадьбы.*Проверьте номер/);
  assert.match(render({ coordinatorPhone: "  " }), /Телефон не указан/);
});
