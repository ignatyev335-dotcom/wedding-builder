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

test("stationery calendars have independent artwork; the compact proofs match the guest's exact day", () => {
  for (const language of ["RU", "EN", "ZH"]) {
    const geometry = new Set();
    for (const code of ["LETTER", "BOTANICAL", "ARCH", "RIBBON", "VOWS", "SEAL", "PETALS", "ALMANAC", "PORCELAIN", "VELLUM", "GARLAND"]) {
      const guest = render(code, "2028-02-29", language);
      const proof = render(code, "2028-02-29", language, true);
      assert.equal(guest.match(/data-selected-day=/g)?.length, 1, code);
      assert.match(guest, /<time dateTime="2028-02-29"/);
      assert.match(guest, /data-selected-day="2028-02-29"[^>]*>29<\/text>/);
      assert.doesNotMatch(guest, /data-sample-day/);
      assert.doesNotMatch(proof, /data-selected-day|data-invitation-date/);
      const svg = guest.match(/<svg.*?<\/svg>/s)[0];
      assert.ok(svg.includes('data-calendar-art="' + code + '"'));
      const canonical = (markup) => markup.replace(/cal-[\w:]+(?=-(?:stock|dye|foil|satin|wax|fold|pearl))/g, "cal-paint");
      assert.ok(canonical(proof).includes(canonical(svg).replace("data-selected-day", "data-sample-day")));
      assert.match(svg, /2028/);
      geometry.add(svg.match(/<(?:path|circle|rect|ellipse)\b[^>]+>/g).join(""));
    }
    assert.equal(geometry.size, 11);
  }
});

test("stationery month grids include the whole month, from four-week February to a sixth-row Sunday", () => {
  for (const style of ["BOTANICAL", "ARCH", "PETALS", "ALMANAC", "GARLAND"]) {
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

test("relief materials are local per calendar and cannot steal a neighbouring proof's paint", () => {
  const renders = ["LETTER", "ARCH", "ORBIT", "LETTER", "CARVED", "FILM", "GARLAND", "VELLUM", "PORCELAIN"].map((calendarStyle, n) =>
    createElement(WeddingDateCard, {
      key: n, date: new Date("2028-02-29T23:30:00Z"), time: "16:30",
      language: "RU", theme: "EDITORIAL", calendarStyle, compact: n % 2 === 0,
    }));
  const html = renderToStaticMarkup(createElement("div", { "data-chronology-finish": "relief" }, renders));
  const paintings = [];
  for (const svg of html.matchAll(/<svg.*?<\/svg>/gs)) {
    const ids = [...svg[0].matchAll(/<(?:linear|radial)Gradient id="([^"]+)"/g)].map(([, id]) => id);
    const refs = [...svg[0].matchAll(/url\(#([^\)]+)\)/g)].map(([, id]) => id);
    if (/data-calendar-art="(?:CARVED|FILM)"/.test(svg[0])) {
      assert.equal(refs.length, 0, "authored art must stay untouched");
      continue;
    }
    assert.ok(refs.length > 0, "missing local material bindings");
    for (const ref of refs) assert.ok(ids.includes(ref), ref);
    paintings.push(...ids);
  }
  assert.ok(paintings.length >= 4);
  assert.equal(new Set(paintings).size, paintings.length);
});


test("Vellum's vertical wedding week uses UTC dates even over a year boundary", () => {
  const html = render("VELLUM", "2027-01-01");
  const week = [...html.matchAll(/data-vellum-day="([^"]+)"/g)].map(([, day]) => day);
  assert.deepEqual(week, ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.match(html, /data-selected-day="2027-01-01"[^>]*>01<\/text>/);
  assert.equal(html.match(/data-selected-day/g).length, 1);
});

const { calendarStyleCodes, themeCodes } = await import("../src/entities/wedding/model.ts");
test("calendars show the date and never the ceremony time across styles, themes and languages", () => {
  const combinations = [
    ...calendarStyleCodes.map(style => ["EDITORIAL", style]),
    ...themeCodes.map(theme => [theme, "AUTO"]),
  ];
  for (const [theme, calendarStyle] of combinations) {
    for (const language of ["RU", "EN", "ZH"]) {
      const guest = renderToStaticMarkup(createElement(WeddingDateCard, {
        date: new Date("2032-02-29T23:30:00Z"), language, calendarStyle, theme,
        // Legacy inputs must not reintroduce a duplicate guest-facing clock.
        time: "17:42", editionStamp: true,
      }));
      const context = theme + "/" + calendarStyle + "/" + language;
      assert.match(guest, /<time dateTime="2032-02-29"/, context);
      assert.equal((guest.match(/data-selected-day="2032-02-29"/g) ?? []).length, 1, context);
      assert.doesNotMatch(guest, /17:42|dateTime="\d{2}:\d{2}"|data-ceremony-stamp|data-folk-calendar-clock/, context);
    }
  }
});
