import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/")) {
      return { shortCircuit: true, url: new URL("../../" + name.slice(2) + ".ts", import.meta.url).href };
    }
    return next(name, context);
  },
});

const { invitationChoices, invitationMoods, letterAudiences, letterChoices } = await import("./invitation-copy.ts");
const tones = invitationMoods.filter(item => item.value !== "all");

test("the five invitation tones work offline without inventing the couple's history", () => {
  assert.deepEqual(tones.map(item => item.label), [
    "Романтично", "Душевно", "С юмором", "Официально", "Лаконично",
  ]);
  for (const { content } of invitationChoices([], "all")) {
    assert.doesNotMatch(content, /сотня километров|мы расписались|помните наши|репетируем|мы стали мужем|венчание/i);
  }
});

test("letter suggestions match the recipient and never duplicate their salutation", () => {
  for (const audience of letterAudiences) {
    const texts = letterChoices("all", audience).map(item => item.text);
    assert.deepEqual(texts, tones.flatMap(tone => letterChoices(tone.value, audience).map(item => item.text)));
    assert.equal(new Set(texts).size, 10);
    for (const text of texts) {
      assert.doesNotMatch(text, /^(дороги|уважаем)|[{}]|в субботу/i);
      assert.doesNotMatch(text, audience === "На ты" ? /(?<![а-яё])(вы|вас|вам|вами)(?![а-яё])/i : /(?<![а-яё])(ты|тебе|тебя|тобой)(?![а-яё])/i);
      assert.ok(text.length <= 220);
    }
  }
});

test("catalog options stay unique after personalizing and never show empty names as a choice", () => {
  const catalog = ["Приглашаем вас! {names}.", "Приглашаем вас! Вася и Маша.", "{partnerTwo}"]
    .map((content, index) => ({ id: String(index), category: "warm", title: "Пример", content }));
  const choices = invitationChoices(catalog, "warm", { one: "Вася", two: "Маша" });
  assert.deepEqual(choices.slice(10).map(item => item.content), ["Приглашаем вас! Вася и Маша.", "Маша"]);
  const single = invitationChoices(catalog, "warm", { one: "Вася", two: "" });
  assert.ok(!single.some(item => item.id === "2"));
  assert.equal(catalog[0].content, "Приглашаем вас! {names}.");
});

test("each field offers distinct, ready-to-insert texts within the editor limits", async () => {
  const { fieldTexts } = await import("./field-texts.ts");
  const { coordinatorTextLimit } = await import("@/entities/wedding/coordinator");
  const limits = {
    dressTitle: 32, dressAnswer: 1000, wishes: 500, flowers: 700,
    transfer: 700, coordinator: coordinatorTextLimit, thanks: 1200,
  };
  const seen = new Set(invitationChoices([], "all").map(item => item.content.toLowerCase()));
  for (const [field, limit] of Object.entries(limits)) {
    for (const { value } of tones) {
      const options = fieldTexts[field][value];
      assert.ok(options.length >= 3, field + ": " + value);
      for (const text of options) {
        assert.equal(text, text.trim());
        assert.ok(text.length > 0 && text.length <= Math.min(limit, value === "minimal" ? 85 : 220), text);
        assert.doesNotMatch(text, /[{}<>]|https?:|\d|\s{2,}/);
        assert.ok(!seen.has(text.toLowerCase()), text);
        seen.add(text.toLowerCase());
      }
    }
  }
  assert.ok(seen.size >= 200);
});

test("the default and every thank-you note stand alone without a photo or album link", async () => {
  const { defaultThanks } = await import("@/entities/wedding/model");
  const { fieldTexts } = await import("./field-texts.ts");
  for (const text of [defaultThanks, ...Object.values(fieldTexts.thanks).flat()]) {
    assert.match(text, /спасибо|благодар/iu);
    assert.doesNotMatch(text, /фото|сним[ок]|кадр|альбом|галере|ссылк|скачать/iu);
  }
});

test("dress suggestions only accompany a relevant FAQ answer", async () => {
  const { isDressQuestion } = await import("./text-picker-state.ts");
  for (const question of ["Что надеть на свадьбу?", "В чем прийти?", "Есть ли дресс-код?"]) {
    assert.ok(isDressQuestion(question));
  }
  for (const question of ["Когда приехать?", "", "Можно ли прийти с детьми?"]) {
    assert.ok(!isDressQuestion(question));
  }
});

test("undo keeps the original through repeat inserts, but never overwrites later edits", async () => {
  const { originalText, replaceText } = await import("./text-picker-state.ts");
  for (const initial of ["", "  Свой текст\nсо второй строкой. "]) {
    const first = replaceText(undefined, initial, "Вариант А");
    const second = replaceText(first, "Вариант А", "Вариант Б");
    assert.equal(originalText(second, "Вариант Б"), initial);
    assert.equal(originalText(second, "Добавили своё"), undefined);
    const third = replaceText(second, "Добавили своё", "Вариант В");
    assert.equal(originalText(third, "Вариант В"), "Добавили своё");
    assert.equal(replaceText(second, "Вариант Б", initial), undefined);
  }
});
