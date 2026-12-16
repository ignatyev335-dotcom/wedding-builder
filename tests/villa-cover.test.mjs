import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const cover = new URL("../src/features/constructor/ui/theme/villa-cover.tsx", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/"))
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    if (name === "./invitation-time") return next(name + ".ts", context);
    if (name === "next/image") return { shortCircuit: true,
      url: 'data:text/javascript,import image from "' + next("next/image.js", context).url + '"; export default image.default;' };
    if (name.endsWith(".module.css"))
      return { shortCircuit: true, url: "data:text/javascript,export default new Proxy({}, {get: (_, key) => key})" };
    return next(name, context);
  },
  load(url, context, next) {
    if (url !== cover.href) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(cover, "utf8"), {
      fileName: url,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { VillaCover, VillaMonogram } = await import(cover);
const data = { first: "Мария", second: "Иван", date: "2028-02-29", dateText: "29 февраля 2028",
  place: "Не показывать на обложке", language: "RU", intro: true, invitationHref: "#welcome" };
const render = (props = {}) => renderToStaticMarkup(createElement(VillaCover, { ...data, ...props }));

test("Villa Toscana is readable before hydration, with an engraving instead of catalog photos", () => {
  for (const image of [null, "/vowly/villa/demo-couple.jpg", "https://example.org/assets/demo-horizontal.jpg?v=1",
    "/vowly/folk/demo/couple.webp", "/vowly/editorial-couple.webp", "invalid"]) {
    const html = render({ image });
    assert.match(html, /data-invitation-cover="villa-toscana"/);
    assert.match(html, /data-villa-frame="engraving"/);
    assert.match(html, /<h1[^>]*>.*Мария.*Иван.*<\/h1>/);
    assert.match(html, /<time[^>]*dateTime="2028-02-29"[^>]*>29 \/ 02 \/ 2028<\/time>/);
    assert.match(html, /href="#welcome"/);
    assert.doesNotMatch(html, /<dialog[^>]* open|Не показывать|demo-couple|editorial-couple/);
  }
});

test("The cover keeps device sources, readable localised lettering, and has no actions in a catalogue button", () => {
  const sources = { image: "/photos/desk.jpg", mobileImage: "/photos/phone.webp" };
  for (const [language, heading] of [["RU", "Приглашение на свадьбу"], ["EN", "Wedding invitation"], ["ZH", "婚礼邀请函"]]) {
    const html = render({ ...sources, language });
    assert.ok(html.includes(heading));
    assert.match(html, /<source[^>]*srcSet="\/photos\/phone.webp"/);
    assert.match(html, /<img[^>]*src="\/photos\/desk.jpg"/);
    assert.doesNotMatch(render({ ...sources, language, compact: true }), /<(?:dialog|button|a|div|h1)\b/);
  }
  assert.doesNotMatch(render({ postWedding: true, invitationHref: undefined, rsvpHref: "#reply" }), /<dialog|#reply|Приглашение на свадьбу/);
});

test("Seal initials preserve graphemes and never join missing partners with an ampersand", () => {
  const stamp = (first, second) => renderToStaticMarkup(createElement(VillaMonogram, { first, second }));
  assert.match(stamp(" Е\u0301ва", "李华"), /Е\u0301.*&amp;.*李/);
  assert.match(stamp("👩‍🎨", "王"), /👩‍🎨.*&amp;.*王/);
  assert.doesNotMatch(stamp(" ", "Андрей"), /&amp;/);
  assert.doesNotMatch(render({ first: "", second: "Анна", date: "", dateText: "Дата свадьбы" }), /<i\b|dateTime=""/);
});
