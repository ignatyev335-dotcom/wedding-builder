import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const panel = new URL("../src/features/admin/ui/admin-traffic-panel.tsx", import.meta.url).href;
registerHooks({
  resolve(name, context, next) {
    if (context.parentURL === panel) {
      if (name.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
      if (name === "next/link") return next(name + ".js", context);
      if (name === "../lib/traffic-report" || name === "./workspace-nav") return next(name + ".ts", context);
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (url !== panel) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: "panel.tsx", compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});
const { readTrafficReport } = await import("../src/features/admin/lib/traffic-report.ts");
const { AdminTrafficPanel, TrafficReportView } = await import(panel);
const sample = { configured: true, counterId: "777", visits: 11, users: 6, pageviews: 32, period: "7 дней" };
const load = (body, status = 200) => readTrafficReport(new AbortController().signal, async () => Response.json(body, { status }));
const render = report => renderToStaticMarkup(createElement(TrafficReportView, { report, onRefresh() {} }));

test("traffic uses only the existing protected report endpoint; visits, visitors and views keep their meaning", async () => {
  const signal = new AbortController().signal;
  let calls = 0;
  const report = await readTrafficReport(signal, async (path, options) => {
    calls++;
    assert.equal(path, "/api/admin/metrika/summary");
    assert.equal(options.cache, "no-store");
    assert.equal(options.signal, signal);
    assert.equal(options.credentials, "same-origin");
    return Response.json(sample);
  });
  assert.equal(calls, 1);
  assert.equal(report.status, "ready");
  assert.deepEqual([report.users, report.visits, report.pageviews], [6, 11, 32]);
  const html = render(report);
  assert.match(html, /Посетители<\/dt><dd>6</);
  assert.match(html, /Визиты<\/dt><dd>11</);
  assert.match(html, /Просмотры<\/dt><dd>32</);
  assert.match(html, /7 дней/);
  assert.doesNotMatch(html, /онлайн сейчас|нагрузка сервера|30 дней|90 дней/i);
});
test("an empty report is not an absent, invalid or disconnected one", async () => {
  const empty = await load({ ...sample, visits: 0, users: 0, pageviews: 0 });
  assert.equal(empty.status, "ready");
  assert.equal(render(empty).match(/<dd>0<\/dd>/g)?.length, 3);
  const missing = await load({ configured: false });
  assert.equal(missing.status, "unconfigured");
  assert.match(render(missing), /section=settings/);
  for (const bad of [null, {}, { ...sample, users: null }, { ...sample, pageviews: -1 }, { ...sample, visits: 2.8 }, { ...sample, period: "30 дней" }]) {
    const report = await load(bad);
    assert.equal(report.status, "error");
    assert.doesNotMatch(render(report), /<dd>/);
  }
});
test("expired access, rejected service reports and offline failures never render provider output as stats", async () => {
  const rejected = await load({ ...sample, error: "provider copy: do not expose" }, 400);
  const expired = await load({ error: "no" }, 403);
  const offline = await readTrafficReport(new AbortController().signal, async () => { throw Error("offline"); });
  assert.equal(expired.status, "forbidden");
  assert.match(render(expired), /href="\/admin\?mode=protected"/);
  for (const state of [rejected, offline]) {
    assert.equal(state.status, "error");
    assert.doesNotMatch(render(state), /<dd>|provider copy|offline/);
    assert.match(render(state), /Повторить/);
  }
});
test("demo displays an explicit non-report and no live navigation or fake totals", () => {
  const demo = renderToStaticMarkup(createElement(AdminTrafficPanel, { mode: "demo" }));
  assert.match(demo, /демо/i);
  assert.doesNotMatch(demo, /<dd>|href="\/admin\/dashboard|<button/);
});
