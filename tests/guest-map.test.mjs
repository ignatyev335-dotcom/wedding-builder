// Exercise the real invitation component and its URL helpers without loading any map provider.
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
const { InteractiveYandexMap } = await import(new URL("guest-experience.tsx", theme));
const { singleMapPoint } = await import(new URL("guest-flow.ts", theme));
function render(props) {
  return renderToStaticMarkup(createElement(InteractiveYandexMap, {
    address: "Сад & Парк", latitude: 55.74, longitude: 37.63, language: "RU", ...props,
  }));
}

test("current invitations use one external map action with a precise marker or a safe address search", () => {
  const marker = render({ direct: true, address: "" });
  assert.match(marker, /ll=37\.63%2C55\.74.*pt=37\.63,55\.74/);
  const search = render({ direct: true, longitude: null });
  assert.ok(search.includes("text=" + encodeURIComponent("Сад & Парк")));
  assert.equal(render({ direct: true, address: "  ", latitude: 93 }), "");
  for (const html of [marker, search]) {
    assert.equal(html.match(/<a /g)?.length, 1);
    assert.match(html, /Показать в Яндекс Картах/);
    assert.match(html, /rel="noopener noreferrer"/);
    assert.doesNotMatch(html, /iframe|data-map-copy|<button|map-widget/);
  }
});

test("in archived invitations before interaction the map is absent, with three independent visible actions in every language", () => {
  for (const [language, show, route, copy] of [
    ["RU", "Показать карту", "Построить маршрут", "Скопировать адрес"],
    ["EN", "Show map", "Get directions", "Copy address"],
    ["ZH", "显示地图", "获取路线", "复制地址"],
  ]) {
    const html = render({ language });
    assert.doesNotMatch(html, /<iframe|map-widget|\/api\/geocode/);
    assert.match(html, /data-map-toggle/);
    assert.match(html, /aria-expanded="false"/);
    assert.match(html, /data-map-route/);
    assert.match(html, /data-map-copy/);
    assert.match(html, /role="status"/);
    assert.match(html, /rtext=~55\.74,37\.63/);
    const visible = html.replace(/<[^>]+>/g, "");
    for (const label of [show, route, copy]) assert.ok(visible.includes(label), label);
  }
});

test("incomplete venue data never invents an address or drops the external fallback", () => {
  assert.equal(render({ address: " ", longitude: null }), "");
  const partial = render({ latitude: null });
  assert.match(partial, /data-map-route/);
  assert.ok(partial.includes("text=" + encodeURIComponent("Сад & Парк")));
  assert.match(partial, /Скопировать адрес/);
  const pointOnly = render({ address: "" });
  assert.match(pointOnly, /Скопировать координаты/);
  assert.match(pointOnly, /rtext=~55\.74,37\.63/);
});

test("geocoder suggestions must resolve to one valid position, not simply the first place on the list", () => {
  const valid = { latitude: 0, longitude: -12 };
  assert.deepEqual(singleMapPoint([valid]), valid);
  assert.deepEqual(singleMapPoint([valid, { ...valid, address: "Объект" }]), valid);
  for (const list of [null, [], [null], {}, [{latitude: 12}], [{ ...valid, longitude: 182 }],
    [{ ...valid, latitude: "0" }], [valid, { latitude: 32, longitude: 12 }]]) {
    assert.equal(singleMapPoint(list), null);
  }
});
