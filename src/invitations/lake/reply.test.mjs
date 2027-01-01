import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement as element } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import ts from "typescript";

const draft = {
  siteId: "test-wedding", currentTheme: "EDITORIAL", language: "RU",
  customQuestions: [{ id: "cake", type: "OPTIONS", title: "Какой торт?", options: ["Прага", "Наполеон"] }],
  rsvpQuestionSettings: {
    food: true, plusOne: true,
    labels: { couple: "Кто с нами?", accept: "Буду танцевать", decline: "Не смогу" },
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

const { LakeReply, LakeGuests, LakeReceipt, attendance } = await import("./reply.tsx");
const { RsvpQuestionnaire } = await import("../../features/constructor/ui/rsvp-questionnaire.tsx");
const guest = { name: "Лена", partnerName: "", isCouple: false, status: "PENDING", magicToken: "private-fixture" };

function invitationForm(personalizedGuest, { rehearsal = false, hidden = false, language = "RU" } = {}) {
  const reply = element(RsvpQuestionnaire, {
    personalizedGuest, isPublic: !rehearsal, languageOverride: language, couplePicker: LakeGuests,
    wrapSelection: true, fallbackErrorText: "", previewArt: assert.fail, onComplete: assert.fail,
  });
  const invitation = {
    chapters: hidden ? [] : ["RSVP"], headings: { RSVP: "Будете с нами?" }, question: "Другой текст",
    date: "2027-07-14", startsAt: Date.UTC(2027, 6, 14),
  };
  return render(element(LakeReply, { reply, invitation, rehearsal }));
}

test("Only a general link asks for a name, the step count and labels come from the questionnaire", () => {
  for (const [person, rehearsal] of [[null, false], [guest, true]]) {
    const html = invitationForm(person, { rehearsal });
    assert.match(html, /Будете с нами\?/);
    assert.equal(html.match(/autocomplete="name"/gi)?.length ?? 0, person ? 0 : 1);
    assert.match(html, /aria-valuemax="3"/);
    assert.match(html, /Буду танцевать/);
    assert.match(html, /Не смогу/);
    assert.equal(html.match(/aria-pressed="false"/g)?.length, 2);
    assert.doesNotMatch(html, /private-fixture|Другой текст|aria-pressed="true"|Анкета скрыта/);
  }
});

test("Public named invitations wait for saved answers", () => {
  const html = invitationForm(guest);
  assert.match(html, /Загружаем анкету/);
  assert.doesNotMatch(html, /private-fixture|aria-pressed/);
});

test("Couple rehearsal uses two named groups and the configured prompt", () => {
  const couple = { ...guest, partnerName: "Саша", isCouple: true };
  const html = invitationForm(couple, { rehearsal: true, hidden: true, language: "ZH" });
  assert.match(html, /Анкета скрыта от гостей/);
  assert.match(html, /Кто с нами\?/);
  assert.match(html, /aria-label="Лена — 我会出席"/);
  assert.match(html, /aria-label="Саша — 无法出席"/);
  assert.equal(html.match(/aria-pressed="false"/g)?.length, 4);
  assert.equal(html.match(/>Лена</g)?.length, 1);
  assert.equal(html.match(/>Саша</g)?.length, 1);
  assert.doesNotMatch(html, /private-fixture|Буду танцевать|autocomplete="name"/i);
});

test("A missing reply is never a decline and both named answers survive a round trip", () => {
  const names = ["Лена", "Саша"];
  for (const answer of [true, false, null]) {
    assert.equal(attendance([answer, null]), null);
    assert.equal(attendance([null, answer]), null);
  }
  for (const [a, b, value] of [[true, true, "BOTH"], [false, true, "PARTNER"], [true, false, "PRIMARY"], [false, false, "NONE"]]) {
    assert.equal(attendance([a, b]), value);
    const html = render(element(LakeGuests, { names, value, language: "RU", onChange: assert.fail }));
    assert.equal(html.match(/aria-pressed="true"/g)?.length, 2);
    for (const [i, yes] of [a, b].entries()) {
      const label = names[i] + " — " + (yes ? "Буду" : "Не смогу");
      assert.ok(html.includes('aria-label="' + label + '" aria-pressed="true"'));
    }
  }
});

test("Both kinds of receipt get a signature with the right greeting", () => {
  for (const [language, yes, no] of [["RU", "Как мы рады!", "Спасибо за ответ!"], ["EN", "We’re so happy!", "We’ll miss you!"], ["ZH", "真高兴你能来！", "我们会想念你！"]]) {
    for (const attending of [true, false]) {
      const html = render(element(LakeReceipt, { attending, language }));
      assert.ok(html.includes(attending ? yes : no));
      assert.ok(!html.includes(attending ? no : yes));
      assert.match(html, /<svg [^>]+aria-hidden="true"/);
    }
  }
});
