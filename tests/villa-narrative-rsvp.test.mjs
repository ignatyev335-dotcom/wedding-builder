import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// The real questionnaire and receipt render against synthetic, in-memory
// constructor values. Neither a database nor a browser is needed here.
const store = {
  siteId: "test-site", slug: "test-invitation", language: "RU", currentTheme: "VILLA_TOSCANA",
  platformContent: { errorText: "Ошибка" }, customQuestions: [],
  rsvpQuestionSettings: { plusOne: true, food: true },
};
registerHooks({
  resolve(name, context, next) {
    if (name === "@/features/constructor/model/wedding-store")
      return { shortCircuit: true,
        url: "data:text/javascript," + encodeURIComponent(`export const useWeddingStore = get => get(${JSON.stringify(store)});`) };
    if (name.startsWith("@/"))
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    if (["./rsvp-questionnaire", "./rsvp-success-actions"].includes(name)) return next(name + ".tsx", context);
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

const { VillaNarrativeRsvp } = await import("../src/features/constructor/ui/villa-narrative-rsvp.tsx");
const { RsvpQuestionnaire } = await import("../src/features/constructor/ui/rsvp-questionnaire.tsx");
const personal = { id: "guest-1", name: "Иван", isCouple: false, partnerName: "", magicToken: "test-only", status: "ACCEPTED" };
const render = (props) => renderToStaticMarkup(createElement(VillaNarrativeRsvp, { language: "RU", isPublic: true, ...props }));

test("shared and Villa forms ask only unknown guests for a name and distinguish named couples", () => {
  for (const villa of [false, true]) {
    const form = personalizedGuest => renderToStaticMarkup(createElement(RsvpQuestionnaire, {
      villa, personalizedGuest, isPublic: false, fallbackErrorText: "", onComplete: assert.fail,
    }));
    assert.match(form(null), /autoComplete="name"/i);
    const single = form(personal);
    assert.match(single, /Иван/);
    assert.match(single, />Да, буду</);
    assert.doesNotMatch(single, /autoComplete="name"|Да, будем/i);
    const pair = form({ ...personal, isCouple: true, partnerName: "Элина" });
    for (const label of ["Иван и Элина", "Да, будем", "Только Иван", "Только Элина", "Не сможем прийти"]) {
      assert.ok(pair.includes(label), label);
    }
    assert.doesNotMatch(pair, /autoComplete="name"|спутник|>Да, буду</i);
  }
});

test("An open invitation contains the native form immediately, not a second start button", () => {
  for (const [language, heading, prompt] of [["RU", "Подтвердите", "Вы будете с нами?"], ["EN", "Please", "Will you join us?"], ["ZH", "确认", "您会来参加我们的婚礼吗？"]]) {
    const html = render({ id: "section7", language });
    assert.match(html, /data-vowly-block="RSVP"/);
    assert.match(html, /id="section7"/);
    assert.ok(html.includes(heading));
    assert.equal(html.split(prompt).length, 2);
    assert.equal(html.match(/type="radio"/g)?.length, 2);
    assert.match(html, /autoComplete="name"/i);
    assert.doesNotMatch(html, /data-villa-prior|test-only/);
  }
});

test("An earlier personal reply can be changed; dates are offered only after accepting", () => {
  for (const status of ["ACCEPTED", "DECLINED"]) {
    const html = render({ personalizedGuest: { ...personal, status } });
    assert.match(html, /data-villa-prior/);
    assert.match(html, /Вы уже ответили/);
    assert.match(html, /Изменить ответ/);
    assert.equal(html.includes("/api/guests/test-only/calendar"), status === "ACCEPTED");
    assert.doesNotMatch(html, /Добавить ещё гостя|Добавить в Apple Wallet/);
  }
});

test("A rehearsal never shows a saved receipt, fetches an existing guest or leaks their private URL", () => {
  const html = render({ personalizedGuest: { ...personal, isCouple: true, partnerName: "Элина" }, rehearsalLanguage: "EN" });
  assert.match(html, /Иван and Элина/);
  assert.equal(html.match(/type="radio"/g)?.length, 4);
  assert.doesNotMatch(html, /data-villa-prior|test-only|Загружаем|Loading your RSVP/);
});
