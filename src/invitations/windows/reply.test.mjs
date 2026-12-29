import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement as element } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import ts from "typescript";

const draft = {
  siteId: "quiz-draft", currentTheme: "EDITORIAL", language: "RU", customQuestions: [],
  rsvpQuestionSettings: {
    food: true, plusOne: true,
    labels: { couple: "Кто будет на вечере?", accept: "Обязательно приду", decline: "Не смогу" },
  },
};
const fixture = source => ({ shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(source) });
registerHooks({
  resolve(name, context, next) {
    if (name.endsWith(".module.css")) return fixture("export default new Proxy({}, {get: (_, key) => key})");
    if (name === "@/features/constructor/model/wedding-store") return fixture("export const useWeddingStore = get => get(" + JSON.stringify(draft) + ")");
    if (name === "../layout-layers") return fixture("export const designLayers = () => ({part:()=>({}), words:(_,__,text)=>text})");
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

const { WindowsReply, WindowsLight, WindowsSeats, WindowsReceipt, toggleWindow } = await import("./reply.tsx");
const { RsvpQuestionnaire } = await import("../../features/constructor/ui/rsvp-questionnaire.tsx");
const person = { name: "Миша", partnerName: "", isCouple: false, status: "PENDING", magicToken: "fixture-only" };

function renderForm(personalizedGuest) {
  const reply = element(RsvpQuestionnaire, {
    personalizedGuest, isPublic: true, couplePicker: WindowsSeats, acceptArt: element(WindowsLight),
    wrapSelection: true, fallbackErrorText: "", previewArt: assert.fail, onComplete: assert.fail,
  });
  return render(element(WindowsReply, { reply, invitation: { chapters: ["RSVP"], headings: { RSVP: "Увидимся?" } } }));
}

test("A single window decorates the existing yes button on named and anonymous invitations", () => {
  for (const guest of [person, null]) {
    const html = renderForm(guest);
    assert.match(html, /Увидимся\?/);
    assert.equal(html.match(/autocomplete="name"/gi)?.length ?? 0, guest ? 0 : 1);
    assert.equal(html.match(/class="balcony"/g)?.length, 1);
    assert.equal(html.match(/aria-pressed="false"/g)?.length, 2);
    assert.equal(html.match(/Обязательно приду/g)?.length, 1);
    assert.equal(html.match(/Не смогу/g)?.length, 1);
    assert.match(html, /<button [^>]+><span class="balcony" aria-hidden="true">/);
    assert.doesNotMatch(html, /aria-pressed="true"|fixture-only|Загружаем анкету|До встречи на свадьбе/);
  }
});

test("A named pair starts with both lights off and no implied refusal", () => {
  const html = renderForm({ ...person, partnerName: "Даша", isCouple: true });
  assert.match(html, /Кто будет на вечере\?/);
  assert.match(html, /Не сможем прийти/);
  assert.equal(html.match(/class="balcony"/g)?.length, 2);
  assert.equal(html.match(/aria-pressed="false"/g)?.length, 3);
  assert.doesNotMatch(html, /Обязательно приду|aria-pressed="true"|fixture-only|До встречи на свадьбе/);
  for (const [first, second] of [["PRIMARY", "PARTNER"], ["PARTNER", "PRIMARY"]]) {
    assert.equal(toggleWindow(null, first), first);
    assert.equal(toggleWindow("NONE", first), first);
    assert.equal(toggleWindow(first, second), "BOTH");
    assert.equal(toggleWindow("BOTH", first), second);
    assert.equal(toggleWindow(second, second), null);
  }
});

test("Saved lights still correspond to the right people and a decline has no celebration", () => {
  const names = ["Мария Александровна", "Даша"];
  for (const value of ["PRIMARY", "PARTNER", "BOTH", "NONE", null]) {
    const html = render(element(WindowsSeats, { value, names, language: "RU", onChange: assert.fail }));
    assert.equal(html.includes('aria-label="Мария Александровна" aria-pressed="true"'), value === "PRIMARY" || value === "BOTH");
    assert.equal(html.includes('aria-label="Даша" aria-pressed="true"'), value === "PARTNER" || value === "BOTH");
    assert.equal(html.includes('aria-pressed="true">Не сможем прийти'), value === "NONE");
  }
  const done = attending => render(element(WindowsReceipt, { attending, language: "RU" }));
  assert.match(done(true), /dinner.*До встречи на свадьбе/);
  assert.match(done(false), /Нам будет вас не хватать/);
  assert.doesNotMatch(done(false), /dinner|До встречи/);
});
