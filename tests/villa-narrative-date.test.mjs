import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/"))
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    if (name.endsWith("/guest-flow") || name.endsWith("/invitation-time")) return next(name + ".ts", context);
    if (name.endsWith("/villa-chapters") || name.endsWith("/villa-cover")) return next(name + ".tsx", context);
    if (name === "./villa-narrative-rsvp")
      return { shortCircuit: true, url: "data:text/javascript,export function VillaOliveBranch() {return null}" };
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

const { VillaNarrativeDate, VillaNarrativeGreeting } = await import("../src/features/constructor/ui/villa-narrative-date.tsx");
const renderDate = (overrides = {}) => renderToStaticMarkup(createElement(VillaNarrativeDate, {
  language: "RU", weddingDate: "2028-02-29", ceremonyTime: "14:30", countdownTitle: "До нашей встречи",
  id: "guest-COUNTDOWN", showCalendar: true, showCountdown: true, ...overrides,
}));

test("The letter keeps editable personal copy as escaped, selectable text and labels the editor target", () => {
  const html = renderToStaticMarkup(createElement(VillaNarrativeGreeting, {
    language: "RU", heading: "Иван & Ольга", text: "Мы ждём вас\n<праздник>", id: "guest-WELCOME",
  }));
  assert.match(html, /data-vowly-block="WELCOME"/);
  assert.match(html, /id="guest-WELCOME"/);
  assert.match(html, /Иван &amp; Ольга/);
  assert.match(html, /Мы ждём вас\n&lt;праздник&gt;/);
  assert.doesNotMatch(html, /data-month-grid|role="timer"/);
});

test("Calendar and arch can share a spread or stand alone without a phantom chapter", () => {
  for (const showCalendar of [false, true]) {
    for (const showCountdown of [false, true]) {
      const html = renderDate({ showCalendar, showCountdown });
      assert.equal(html.includes("data-villa-date-spread"), showCalendar || showCountdown);
      assert.equal(html.includes('data-selected-day="2028-02-29"'), showCalendar);
      assert.equal(html.includes("До нашей встречи"), showCountdown);
      assert.equal(html.includes('id="guest-COUNTDOWN"'), showCountdown);
      assert.equal(html.includes('data-vowly-block="COUNTDOWN"'), showCountdown);
      assert.equal(html.match(/data-countdown-unit=/g)?.length ?? 0, showCountdown ? 4 : 0);
      assert.doesNotMatch(html, /14:30/);
    }
  }
  assert.equal(renderDate({ weddingDate: "2027-02-29" }), "");
  assert.equal(renderDate({ weddingDate: "" }), "");
  const partial = renderDate({ ceremonyTime: "25:61" });
  assert.match(partial, /data-selected-day/);
  assert.doesNotMatch(partial, /role="timer"/);
});

test("Same civil date, localized captions and Moscow countdown in every guest language", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2028-02-28T10:27:56Z") });
  for (const [language, date, oneDay] of [["RU", "29 февраля 2028", "день"], ["EN", "29 February 2028", "day"], ["ZH", "2028年2月29日", "天"]]) {
    const html = renderDate({ language, countdownTitle: "" });
    assert.ok(html.includes(date));
    assert.ok(html.includes('>' + oneDay + '</small>'));
    assert.match(html, /role="timer" aria-live="off"/);
    assert.deepEqual([...html.matchAll(/data-countdown-value="\w+"[^>]*>(\d+)</g)].map(([, n]) => n), ["1", "01", "02", "04"]);
  }
  t.mock.timers.tick(2 * 86_400_000);
  assert.deepEqual([...renderDate().matchAll(/data-countdown-value="\w+"[^>]*>(\d+)</g)].map(([, n]) => Number(n)), [0, 0, 0, 0]);
});
