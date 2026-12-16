import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const chapters = new URL("../src/features/constructor/ui/theme/villa-chapters.tsx", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/"))
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    if (name === "./guest-flow" || name === "./invitation-time") return next(name + ".ts", context);
    if (name === "./villa-cover") return next(name + ".tsx", context);
    if (name === "next/image") return { shortCircuit: true,
      url: 'data:text/javascript,import image from "' + next("next/image.js", context).url + '"; export default image.default;' };
    if (name.endsWith(".module.css"))
      return { shortCircuit: true, url: "data:text/javascript,export default new Proxy({}, {get: (_, key) => key})" };
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { VillaCalendar, VillaCountdown, VillaLandscape, VillaColophon } = await import(chapters);
const render = (component, props) => renderToStaticMarkup(createElement(component, { language: "RU", ...props }));

test("Civil month keeps 42 slots from Monday and highlights exactly one date, even in a different time zone", () => {
  for (const [iso, index, length] of [
    ["2021-02-01", 0, 28], ["2028-02-29", 29, 29], ["2027-08-15", 20, 31],
    ["2027-05-31", 35, 31], ["2027-12-31", 32, 31], ["2028-01-01", 5, 31],
  ]) {
    const html = render(VillaCalendar, { date: new Date(iso + "T23:59:00Z") });
    const grid = [...html.matchAll(/<span([^>]*)>(\d*)<\/span>/g)];
    assert.equal(grid.length, 42);
    assert.deepEqual(grid.filter(([, , day]) => day).map(([, , day]) => +day), Array.from({ length }, (_, i) => i + 1));
    assert.equal(grid.filter(([, attributes]) => attributes.includes("data-selected-day")).length, 1);
    assert.ok(grid[index][1].includes(iso));
    assert.equal(+grid[index][2], +iso.slice(-2));
    assert.doesNotMatch(html, /\d{1,2}:\d{2}|<button/);
  }
});

test("Weekdays, date and heading follow the invitation language, not the browser", () => {
  for (const [language, first, last, date] of [
    ["RU", "Пн", "Вс", "15 августа 2027"], ["EN", "Mon", "Sun", "15 August 2027"], ["ZH", "一", "日", "2027年8月15日"],
  ]) {
    const html = render(VillaCalendar, { date: new Date("2027-08-15"), language });
    const days = [...html.matchAll(/<small>([^<]+)<\/small>/g)].map(([, day]) => day);
    assert.equal(days.length, 7);
    assert.equal(days[0], first);
    assert.equal(days.at(-1), last);
    assert.ok(html.includes(date));
  }
});

test("Countdown preserves all digits, inflects all units and stays silent at zero", () => {
  for (const [language, values, units] of [
    ["RU", [241, 22, 11, 1], ["день", "часа", "минут", "секунда"]],
    ["RU", [1004, 1, 21, 59], ["дня", "час", "минута", "секунд"]],
    ["RU", [-1, -2, Infinity, NaN], ["дней", "часов", "минут", "секунд"]],
    ["EN", [112, 6, 1, 1], ["days", "hours", "minute", "second"]],
    ["ZH", [0, 0, 0, 0], ["天", "小时", "分钟", "秒"]],
  ]) {
    const html = render(VillaCountdown, { values, language });
    assert.match(html, /role="timer" aria-live="off"/);
    assert.deepEqual([...html.matchAll(/<small>([^<]+)<\/small>/g)].map(([, unit]) => unit), units);
    assert.deepEqual([...html.matchAll(/<strong[^>]*>(\d+)<\/strong>/g)].map(([, n]) => n),
      values.map((n, i) => String(n > 0 && Number.isFinite(n) ? n : 0).padStart(i ? 2 : 1, "0")));
  }
});

test("No-photo venue and thank-you pages use the engraving; colophon does not fabricate a partner or wedding day", () => {
  for (const afterWedding of [false, true]) {
    const fallback = render(VillaLandscape, { afterWedding });
    assert.match(fallback, /src="\/vowly\/villa\/villa-landscape.svg"/);
    assert.doesNotMatch(fallback, /data-venue-photo|\.jpg|\.webp/);
    const real = render(VillaLandscape, { afterWedding, photo: "/uploads/test.webp" });
    assert.match(real, /src="\/uploads\/test.webp"/);
    assert.equal(real.includes("data-venue-photo"), !afterWedding);
  }
  const closing = render(VillaColophon, { first: "Анна", second: "", date: null });
  assert.match(closing, /<h3>Анна<\/h3>/);
  assert.doesNotMatch(closing, /<time|&amp;/);
});
