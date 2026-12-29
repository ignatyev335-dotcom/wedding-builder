import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement as element } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import ts from "typescript";

const draft = {
  siteId: "quiz-draft", currentTheme: "EDITORIAL", language: "RU", customQuestions: [],
  rsvpQuestionSettings: { plusOne: true, food: true, labels: { couple: "Кого ждём за столом?" } },
};
function stub(source) {
  return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(source) };
}
registerHooks({
  resolve(name, context, next) {
    if (name.endsWith(".module.css")) return stub("export default new Proxy({}, {get: (_, key) => key})");
    if (name === "@/features/constructor/model/wedding-store") return stub("export const useWeddingStore = get => get(" + JSON.stringify(draft) + ")");
    if (name === "../layout-layers") return stub("export const designLayers = () => ({part:()=>({}), words:(_,__,text)=>text})");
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

const { markSeat, TableSeats, TableReceipt, TableReply } = await import("./reply.tsx");
const { RsvpQuestionnaire } = await import("../../features/constructor/ui/rsvp-questionnaire.tsx");
const guest = { name: "Ольга", partnerName: "Леонид", isCouple: true, status: "PENDING", magicToken: "fixture-only" };

function form(personalizedGuest) {
  const reply = element(RsvpQuestionnaire, {
    personalizedGuest, isPublic: true, couplePicker: TableSeats, wrapSelection: true,
    previewArt: () => assert.fail("Cannot reserve a place before the guest answers"),
    onComplete: assert.fail, fallbackErrorText: "",
  });
  return render(element(TableReply, {
    reply, invitation: { chapters: ["RSVP"], headings: { RSVP: "Будете с нами?" } },
  }));
}

test("Choosing and clearing either setting leaves an explicit refusal separate from no answer", () => {
  for (const [one, two] of [["PRIMARY", "PARTNER"], ["PARTNER", "PRIMARY"]]) {
    assert.equal(markSeat(null, one), one);
    assert.equal(markSeat("NONE", one), one);
    assert.equal(markSeat(one, two), "BOTH");
    assert.equal(markSeat("BOTH", one), two);
    assert.equal(markSeat(two, two), null);
  }
});

test("The table slip in a demo respects custom copy, existing names and anonymous links", () => {
  const pair = form(guest);
  assert.match(pair, /Будете с нами\?/);
  assert.match(pair, /Кого ждём за столом\?/);
  assert.match(pair, /aria-label="Ольга"/);
  assert.match(pair, /aria-label="Леонид"/);
  assert.equal(pair.match(/class="plate"/g)?.length, 2);
  assert.match(pair, /Не сможем прийти/);
  assert.doesNotMatch(pair, /autocomplete="name"|fixture-only|Загружаем анкету|Ваше место за нашим столом/i);
  const single = form({ ...guest, isCouple: false, partnerName: "" });
  assert.match(single, /Ольга/);
  assert.match(single, /Да, буду/);
  assert.doesNotMatch(single, /autocomplete="name"|Не сможем прийти/i);
  assert.match(form(null), /autocomplete="name"/i);
});

test("Long names and saved choices stay paired, with no booking for a decline", () => {
  for (const [value, expected] of [["PARTNER", 1], ["PRIMARY", 1], ["BOTH", 2], ["NONE", 1], [null, 0]]) {
    const seats = render(element(TableSeats, { value, names: ["Григорий Иванович", "Майя"], language: "RU", onChange: assert.fail }));
    assert.match(seats, /data-long="true"/);
    assert.equal(seats.match(/checked/g)?.length ?? 0, expected);
    assert.equal(seats.includes('aria-label="Майя" checked'), value === "PARTNER" || value === "BOTH");
    assert.equal(seats.includes('aria-label="Григорий Иванович" checked'), value === "PRIMARY" || value === "BOTH");
  }
  const done = attending => render(element(TableReceipt, { attending, language: "RU" }));
  assert.match(done(true), /candlelight.*Ваше место за нашим столом уже ждёт вас/);
  assert.match(done(false), /Будем скучать по вам/);
  assert.doesNotMatch(done(false), /candlelight|Ваше место/);
});
