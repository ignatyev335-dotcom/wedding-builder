import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const draft = {
  siteId: "quiz-draft", currentTheme: "EDITORIAL", language: "RU", customQuestions: [],
  rsvpQuestionSettings: { food: true, plusOne: true, labels: { couple: "Отметьте свои имена" } },
};
registerHooks({
  resolve(name, context, next) {
    if (name.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
    if (name === "@/features/constructor/model/wedding-store") {
      const fixture = "export const useWeddingStore = get => get(" + JSON.stringify(draft) + ")";
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(fixture) };
    }
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL("../../" + name.slice(2) + ".ts", import.meta.url).href };
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { togglePlace, VowPlaces, VowEnvelope } = await import("./reply.tsx");
const { RsvpQuestionnaire } = await import("../../features/constructor/ui/rsvp-questionnaire.tsx");
const guest = { name: "Иван", partnerName: "Ева", isCouple: true, status: "PENDING", magicToken: "fixture-only" };
const form = (personalizedGuest, couplePicker = VowPlaces) => renderToStaticMarkup(createElement(RsvpQuestionnaire, {
  personalizedGuest, isPublic: true, couplePicker, previewArt: createElement(VowEnvelope, { names: ["Олег", "Майя"] }),
  fallbackErrorText: "", onComplete: assert.fail,
}));

test("VOW cards encode each named attendee and require an explicit refusal to skip the menu", () => {
  for (const [first, second] of [["PRIMARY", "PARTNER"], ["PARTNER", "PRIMARY"]]) {
    assert.equal(togglePlace(null, first), first);
    assert.equal(togglePlace(first, second), "BOTH");
    assert.equal(togglePlace("BOTH", first), second);
    assert.equal(togglePlace(second, second), null);
    assert.equal(togglePlace("NONE", first), first);
    assert.equal(togglePlace(first, "NONE"), "NONE");
  }
  assert.equal(togglePlace(null, "NONE"), "NONE");
  assert.equal(togglePlace("BOTH", "NONE"), "NONE");
  assert.equal(togglePlace("NONE", "NONE"), null);
});

test("VOW uses only the supplied names in a rehearsal, without a personal URL, a premature seal or a second name field", () => {
  const html = form(guest);
  assert.match(html, /Отметьте свои имена/);
  assert.match(html, /aria-label="Иван"/);
  assert.match(html, /aria-label="Ева"/);
  assert.match(html, /Не сможем прийти/);
  assert.equal(html.match(/type="checkbox"/g)?.length, 3);
  assert.doesNotMatch(html, /autoComplete="name"|fixture-only|Загружаем анкету|О М|Да, будем/i);
  const seal = renderToStaticMarkup(createElement(VowEnvelope, { names: ["Олег", "Майя"] }));
  assert.match(seal, />О М</);
  const single = form({ ...guest, isCouple: false, partnerName: "" });
  assert.match(single, /Иван/);
  assert.doesNotMatch(single, /autoComplete="name"|Не сможем прийти/i);
  assert.match(form(null), /autoComplete="name"/i);
  assert.match(form(guest, null), /Да, будем/);
});

test("VOW restores a partner-only selection and stacks long names rather than truncating them", () => {
  const html = renderToStaticMarkup(createElement(VowPlaces, {
    names: ["Александр Александрович", "Ева"], language: "RU", value: "PARTNER", onChange: assert.fail,
  }));
  assert.match(html, /data-stacked="true"/);
  assert.match(html, /Александр Александрович/);
  assert.match(html, /aria-label="Ева" checked/);
  assert.equal(html.match(/checked/g)?.length, 1);
});
