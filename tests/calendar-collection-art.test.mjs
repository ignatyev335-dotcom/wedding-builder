import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

registerHooks({
  resolve(name, context, next) {
    if (name === "./guest-flow") return next(name + ".ts", context);
    if (name === "./calendar-collection-art" || name === "./calendar-journal") return next(name + ".tsx", context);
    return next(name, context);
  },
  load(url, context, next) {
    if (/\/calendar-(art|collection-art|journal)\.module\.css$/.test(url))
      return { shortCircuit: true, format: "module", source: "export default new Proxy({}, {get: (_, name) => name})" };
    if (!/\/calendar-(art|collection-art|journal)\.tsx$/.test(url)) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});
const { CalendarArt } = await import("../src/features/constructor/ui/theme/calendar-art.tsx");

test("Journal calendar proofs use the actual wedding day on leap days and six-row months", () => {
  for (const stamp of ["2032-02-29", "2030-09-30", "2026-03-29"]) {
    for (const style of ["VERANDA","HERBARIUM","KNOT","DUET","CAMEO","PLEDGE"]) {
      const render = compact => renderToStaticMarkup(createElement(CalendarArt, {
        style, date: new Date(stamp), locale:"ru-RU", week:["Пн","Вт","Ср","Чт","Пт","Сб","Вс"], compact,
      }));
      const live = render(false);
      assert.equal(render(true).replace("data-sample-day","data-selected-day"), live);
      assert.deepEqual([...live.matchAll(/data-selected-day="([^"]+)"/g)].map(m=>m[1]),[stamp]);
      assert.doesNotMatch(live, /NaN|undefined/);
    }
  }
});

test("five new calendar arrangements show the exact selected UTC day in compact and published formats", () => {
  const layouts = [
    ["FOLIO", "spread"], ["GATE", "garden"], ["POSTCARD", "postmark"],
    ["SIGNATURE", "signature"], ["TAPESTRY", "weave"],
  ];
  const render = (style, compact, stamp, locale, week) => renderToStaticMarkup(createElement(CalendarArt, {
    style, date: new Date(stamp + "T12:00:00Z"), locale, month: "Unused long month and year", week, compact,
  }));
  const cases = [
    ["2032-02-29", "ru-RU", ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]],
    ["2032-09-01", "en-GB", ["M", "T", "W", "T", "F", "S", "S"]],
    ["2032-12-31", "zh-CN", ["一", "二", "三", "四", "五", "六", "日"]],
  ];
  const geometries = new Set();
  for (const [style, construction] of layouts) {
    for (const [stamp, locale, week] of cases) {
      const actual = render(style, false, stamp, locale, week);
      const mini = render(style, true, stamp, locale, week);
      assert.match(actual, new RegExp(`data-calendar-layout="${construction}"`), style);
      assert.equal((actual.match(/data-selected-day=/g) ?? []).length, 1, style);
      assert.match(actual, new RegExp(`data-selected-day="${stamp}"`), style);
      assert.equal(mini.replace("data-sample-day", "data-selected-day"), actual, style);
      assert.doesNotMatch(actual, /Unused|NaN|undefined|<image\b|<foreignObject\b/, style);
      if (stamp === "2032-02-29") geometries.add(actual.replace(/data-calendar-(?:art|layout)="[^"]+"/g, ""));
    }
  }
  assert.equal(geometries.size, 5);
});

test("folded and garden calendars include all days of a six-row month; postcard week crosses the month correctly", () => {
  const date = new Date("2026-03-01T12:00:00Z");
  const render = style => renderToStaticMarkup(createElement(CalendarArt, {
    style, date, locale: "en-GB", month: "March 2026", week: ["M", "T", "W", "T", "F", "S", "S"], compact: false,
  }));
  for (const style of ["FOLIO", "GATE"]) {
    assert.deepEqual([...render(style).matchAll(/data-collection-month-day="(\d+)"/g)].map(([, day]) => Number(day)),
      Array.from({ length: 31 }, (_, index) => index + 1));
  }
  assert.deepEqual([...render("POSTCARD").matchAll(/data-collection-week-day="([0-9-]+)"/g)].map(([, day]) => day),
    ["2026-02-23", "2026-02-24", "2026-02-25", "2026-02-26", "2026-02-27", "2026-02-28", "2026-03-01"]);
});
