import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const theme = new URL("../src/features/constructor/ui/theme/", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (context.parentURL?.startsWith(theme.href) && name.startsWith("./")) {
      if (name.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
      return { shortCircuit: true, url: new URL(name + (name === "./guest-flow" ? ".ts" : ".tsx"), theme).href };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.startsWith(theme.href) || !url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});
const { WeddingDateCard } = await import(new URL("guest-experience.tsx", theme));

function render(calendarStyle, stamp, language = "RU", compact = false) {
  return renderToStaticMarkup(createElement(WeddingDateCard, {
    date: new Date(stamp + "T23:30:00Z"), time: "16:30", language, theme: "EDITORIAL", calendarStyle, compact,
  }));
}

test("eight stationery calendars have independent artwork; the compact proofs match the guest's exact day", () => {
  for (const language of ["RU", "EN", "ZH"]) {
    const geometry = new Set();
    for (const code of ["LETTER", "BOTANICAL", "ARCH", "RIBBON", "VOWS", "SEAL", "PETALS", "ALMANAC"]) {
      const guest = render(code, "2028-02-29", language);
      const proof = render(code, "2028-02-29", language, true);
      assert.equal(guest.match(/data-selected-day=/g)?.length, 1, code);
      assert.match(guest, /<time dateTime="2028-02-29"/);
      assert.match(guest, /data-selected-day="2028-02-29"[^>]*>29<\/text>/);
      assert.doesNotMatch(guest, /data-sample-day/);
      assert.doesNotMatch(proof, /data-selected-day|data-invitation-date/);
      const svg = guest.match(/<svg.*?<\/svg>/s)[0];
      assert.ok(svg.includes('data-calendar-art="' + code + '"'));
      assert.ok(proof.includes(svg.replace("data-selected-day", "data-sample-day")));
      assert.match(svg, /2028/);
      geometry.add(svg.match(/<(?:path|circle|rect|ellipse)\b[^>]+>/g).join(""));
    }
    assert.equal(geometry.size, 8);
  }
});

test("stationery month grids include the whole month, from four-week February to a sixth-row Sunday", () => {
  for (const style of ["BOTANICAL", "ARCH", "PETALS", "ALMANAC"]) {
    for (const [stamp, count] of [["2027-02-01", 28], ["2028-02-29", 29], ["2027-05-30", 31]]) {
      const days = [...render(style, stamp).matchAll(/data-month-day="(\d+)"/g)].map(([, day]) => Number(day));
      assert.deepEqual(days, Array.from({ length: count }, (_, n) => n + 1), style);
    }
  }
});

test("ribbon preserves the Monday to Sunday wedding week across New Year", () => {
  const html = render("RIBBON", "2027-01-01");
  const week = [...html.matchAll(/data-ribbon-day="([^"]+)"/g)].map(([, day]) => day);
  assert.deepEqual(week, ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.match(html, /data-selected-day="2027-01-01"[^>]*>1<\/text>/);
});
