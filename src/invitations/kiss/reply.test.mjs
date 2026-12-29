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

const { KissReply, KissSeats, KissReceipt, punch } = await import("./reply.tsx");
const { RsvpQuestionnaire } = await import("../../features/constructor/ui/rsvp-questionnaire.tsx");
const guest = { name: "Лёва", partnerName: "", isCouple: false, status: "PENDING", magicToken: "private-fixture" };

function ticket(personalizedGuest, { rehearsal = false, hidden = false, language = "RU" } = {}) {
  const reply = element(RsvpQuestionnaire, {
    personalizedGuest, isPublic: !rehearsal, languageOverride: language, couplePicker: KissSeats,
    wrapSelection: true, fallbackErrorText: "", previewArt: assert.fail, onComplete: assert.fail,
  });
  const invitation = {
    chapters: hidden ? [] : ["RSVP"], headings: { RSVP: "Будете с нами?" }, question: "Другой текст",
    date: "2027-07-14", startsAt: Date.UTC(2027, 6, 14),
  };
  return render(element(KissReply, { reply, invitation, rehearsal }));
}

test("One stock, one questionnaire, every configured step and an explicit choice", () => {
  for (const [person, rehearsal] of [[null, false], [guest, true]]) {
    const html = ticket(person, { rehearsal });
    assert.match(html, /Будете с нами\?/);
    assert.doesNotMatch(html, /2027/, "The calendar owns the date");
    assert.equal(html.match(/class="ticket"/g)?.length, 1);
    assert.equal(html.match(/autocomplete="name"/gi)?.length ?? 0, person ? 0 : 1);
    assert.match(html, /aria-valuemax="3"/);
    assert.match(html, /Буду танцевать/);
    assert.match(html, /Не смогу/);
    assert.equal(html.match(/aria-pressed="false"/g)?.length, 2);
    assert.doesNotMatch(html, /class="stamp"|private-fixture|Другой текст|aria-pressed="true"/);
  }
});

test("Named invitations wait for the real shared questionnaire to load before showing any punch", () => {
  const html = ticket(guest);
  assert.match(html, /Загружаем анкету/);
  assert.doesNotMatch(html, /private-fixture|aria-pressed|class="stamp"/);
});

test("Rehearsal respects the hidden chapter notice and the couple’s wording without duplicating names", () => {
  const html = ticket({ ...guest, partnerName: "Саша", isCouple: true }, { rehearsal: true, hidden: true, language: "ZH" });
  assert.match(html, /Анкета скрыта от гостей/);
  assert.match(html, /<legend>Кто с нами\?<\/legend>/);
  assert.match(html, /我们都无法出席/);
  assert.equal(html.match(/aria-pressed="false"/g)?.length, 3);
  assert.equal(html.match(/>Лёва</g)?.length, 1);
  assert.equal(html.match(/>Саша</g)?.length, 1);
  assert.doesNotMatch(html, /private-fixture|class="stamp"|Буду танцевать|autocomplete="name"/i);
});

test("Select either, both or explicitly neither. Undoing the last choice never submits a refusal", () => {
  for (const [a, b] of [["PRIMARY", "PARTNER"], ["PARTNER", "PRIMARY"]]) {
    assert.equal(punch(null, a), a);
    assert.equal(punch("NONE", a), a);
    assert.equal(punch(a, b), "BOTH");
    assert.equal(punch("BOTH", a), b);
    assert.equal(punch(a, a), null);
  }
  for (const value of [null, "PRIMARY", "PARTNER", "BOTH", "NONE"]) {
    assert.equal(punch(value, "NONE"), value === "NONE" ? null : "NONE");
    const html = render(element(KissSeats, { value, names: ["Лёва", "Саша"], language: "EN", onChange: assert.fail }));
    assert.equal(html.includes('aria-label="Лёва" aria-pressed="true"'), value === "PRIMARY" || value === "BOTH");
    assert.equal(html.includes('aria-label="Саша" aria-pressed="true"'), value === "PARTNER" || value === "BOTH");
    assert.equal(html.includes('aria-pressed="true">Neither of us can come'), value === "NONE");
  }
});

test("A lipstick stamp is only for a positive reply in each language", () => {
  for (const [language, greeting] of [["RU", "До встречи!"], ["EN", "See you there!"], ["ZH", "婚礼上见！"]]) {
    const receipt = attending => render(element(KissReceipt, { attending, language }));
    assert.ok(receipt(true).includes(greeting));
    assert.match(receipt(true), /class="stamp"/);
    assert.ok(!receipt(false).includes(greeting));
    assert.doesNotMatch(receipt(false), /class="stamp"|<svg/);
  }
});
