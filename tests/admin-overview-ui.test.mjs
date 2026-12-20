// Exercise the shared dashboard, never a production data source or authenticated route.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const component = new URL("../src/features/admin/ui/admin-overview.tsx", import.meta.url).href;
registerHooks({
  resolve(name, context, next) {
    if (name.endsWith(".module.css")) {
      return { shortCircuit: true, url: "data:text/javascript,export default new Proxy({}, {get: (_, key) => String(key)})" };
    }
    if (name === "next/link") return next(name + ".js", context);
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    return next(name, context);
  },
  load(url, context, next) {
    if (url !== component) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: "overview.tsx", compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const asOf = "2026-01-01T22:30:00Z";
const daily = Array.from({ length: 90 }, (_, i) => ({
  date: new Date(Date.parse(asOf) - (88 - i) * 86400000).toISOString().slice(0, 10),
  sites: i === 89 ? 2 : i === 0 ? 1 : 0,
  accounts: i === 89 ? 1 : 0,
  replies: i === 0 ? 5 : 0,
}));
const metrics = {
  asOf, timeZone: "Europe/Moscow", daily,
  totals: { anonymousProfiles: 6, sites: 3, published: 2, drafts: 1, archived: 0, accounts: 1, replies: 5 },
  templates: [{theme:"WHISPER", sites:1}, {theme:"EDITORIAL", sites:1}, {theme:"FIREBIRD", sites:1}],
};
const health = { checkedAt: asOf, databaseMB: 12, freeMB: 900, database: "ok", latencyMs: 21, connections: 8 };
async function render(overrides = {}) {
  const { AdminOverview } = await import(component);
  return renderToStaticMarkup(createElement(AdminOverview, {
    metrics, mode: "live", period: 7, health,
    periodHref: {7:"?period=7", 30:"?period=30", 90:"?period=90"},
    insightsHref: "?section=insights",
    ...overrides,
  }));
}

test("dashboard keeps snapshot totals distinct from dated activity, including edits and days with zero events", async () => {
  const html = await render();
  assert.match(html, /Обзор Пара зовёт/);
  assert.match(html, /Анонимных профилей: 6/);
  assert.match(html, /2 опубликовано из 3 созданных\./);
  assert.match(html, /67%/);
  for (const status of ["DRAFT", "ARCHIVED", "PUBLISHED"]) {
    assert.ok(html.includes("section=projects&amp;filter=" + status));
  }
  assert.match(html, /section=insights&amp;report=traffic/);
  assert.match(html, /Свободно менее 2 ГБ/);
  assert.match(html, /Вдвоём/);
  assert.doesNotMatch(html, /Минимализм|Русская свадьба/);
  assert.match(html, /01:30/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /href="\?section=insights"/);
  assert.equal((html.match(/<tbody>.*?<\/tbody>/s)?.[0].match(/<tr/g) || []).length, 7);
  assert.ok(html.includes('dateTime="2026-01-02"') && !html.includes('dateTime="2025-10-05"'));
  assert.doesNotMatch(html, /NaN|Infinity|undefined/);
  assert.match(html, /21 мс/);
  assert.match(html, /12 МБ/);
  assert.match(html, /900 МБ/);
  const extended = await render({period:90});
  assert.equal(extended.match(/<tbody>.*?<\/tbody>/s)[0].match(/<tr/g).length, 90);
  assert.ok(extended.includes('dateTime="2025-10-05"'));
  assert.match(extended, /последн[^<]*ответ/iu);
});

test("zero activity is visually honest, while an unavailable source is not rendered as zero", async () => {
  const quiet = await render({ metrics: { ...metrics, totals: {anonymousProfiles:0, accounts:0,sites:0,published:0,drafts:0,archived:0,replies:0},
    templates:[], daily: daily.map(d => ({...d, sites:0, accounts:0, replies:0})) } });
  assert.match(quiet, /Нет событий/);
  assert.doesNotMatch(quiet, /NaN|Infinity|0%|stroke-dasharray/);
  const outage = await render({metrics:null, health:{...health, database:"timeout", latencyMs:null, connections:null}});
  assert.match(outage, /Статистика недоступна/);
  assert.match(outage, /Тайм-аут/);
  assert.doesNotMatch(outage, /0 мс|0 опубликовано|0%|NaN|Infinity/);
});

test("the public demo never claims a health measurement or links to a hosting account", async () => {
  const html = await render({mode:"demo", heading:"Аналитика"});
  assert.match(html, /Демо/);
  assert.match(html, /Аналитика/);
  assert.match(html, /В демо измерения отключены/);
  assert.doesNotMatch(html, /vercel.com|21 мс|\/admin\/dashboard|\/api\//);
});

test("template overview groups retired and unfamiliar designs without exposing internal labels", async () => {
  const html = await render({
    metrics: {
      ...metrics,
      templates: ["TEST_LEGACY_CODE", "CLASSIC", "FOLK", "VILLA_TOSCANA", "EDITORIAL"].map(theme => ({ theme, sites: 1 })),
    },
  });
  assert.match(html, /Другие оформления<\/span><b>4<\/b>/);
  assert.match(html, /Вдвоём/);
  assert.doesNotMatch(html, /TEST_LEGACY_CODE|<span>Письмо<\/span>|Красное окно|Villa Toscana/);
  assert.match(html, /id="admin-dynamics"/);
});
