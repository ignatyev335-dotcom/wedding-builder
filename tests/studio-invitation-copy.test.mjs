import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/")) {
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    }
    return next(name, context);
  },
});
const { useWeddingStore: store } = await import("@/features/constructor/model/wedding-store");
const { parseSiteExtras } = await import("@/features/constructor/lib/site-extras");

test("new gifts opt in to a polite flower-free note, without assuming travel or asking for other presents", () => {
  const draft = parseSiteExtras("{}");
  assert.equal(draft.noFlowersEnabled, false);
  assert.match(draft.noFlowersText, /без цветов/);
  assert.doesNotMatch(draft.noFlowersText, /улетаем|вино|вина|книг/);
  assert.equal(store.getInitialState().noFlowersText, draft.noFlowersText);
});

test("saved notes survive reads and toggles, including an intentionally blank note", () => {
  const legacy = "Пожалуйста, не дарите нам цветы: мы улетаем в путешествие. Будем рады, если вы замените их бутылочкой любимого вина или книгой.";
  for (const note of ["Если хотите, подарите нам пионы.", "", legacy]) {
    const saved = parseSiteExtras(JSON.stringify({ noFlowersText: note, noFlowersEnabled: true }));
    assert.equal(saved.noFlowersText, note);
    if (note === legacy) continue;
    store.setState(saved);
    store.getState().setNoFlowersEnabled(false);
    store.getState().setNoFlowersEnabled(true);
    assert.equal(store.getState().noFlowersText, note);
  }
  store.setState({ noFlowersText: legacy, noFlowersEnabled: false });
  store.getState().setNoFlowersEnabled(true);
  assert.equal(store.getState().noFlowersText, parseSiteExtras("{}").noFlowersText);
});

const { defaultInvitationText } = await import("@/entities/wedding/invitation-defaults");
const {
  invitationMoods, invitationChoices, personalizeInvitation,
} = await import("@/features/studio/invitation-copy");

test("each of five moods offers ten distinct, short invitations without a remote catalog", () => {
  const builtIn = invitationChoices([], "all");
  assert.equal(builtIn.length, 50);
  assert.equal(new Set(builtIn.map(item => item.title)).size, builtIn.length);
  assert.equal(new Set(builtIn.map(item => item.content)).size, builtIn.length);
  assert.equal(new Set(builtIn.map(item => item.id)).size, builtIn.length);
  assert.equal(builtIn[0].content, defaultInvitationText);
  for (const { value } of invitationMoods.slice(1)) {
    const choices = invitationChoices([], value);
    assert.equal(choices.length, 10, value);
    assert.deepEqual(choices, builtIn.filter(item => item.category === value));
    for (const { content } of choices) {
      // The template already adds its own (possibly personalized) salutation and headline.
      assert.doesNotMatch(content, /дорогие гости|разделить этот день|[{}]/i);
      assert.ok(content.length <= (value === "minimal" ? 65 : 220));
    }
  }
});

test("curated texts replace only exact demo seeds and duplicates; admin content and aliases survive", () => {
  const example = { id: "original", title: "Классический тон", category: "classic",
    content: "Дорогие гости! Приглашаем вас на торжество в честь свадьбы {partnerOne} и {partnerTwo}. Для нас будет большой радостью провести этот день рядом с вами." };
  const custom = { ...example, id: "custom", content: "От всей души приглашаем вас на наш праздник! {names}", category: "Тёплые" };
  const catalog = [example, { ...example, id: "mirror", content: defaultInvitationText }, custom];
  const choices = invitationChoices(catalog, "all");
  assert.equal(choices.length, 51);
  assert.ok(!choices.some(item => item.id === "original"));
  assert.equal(invitationChoices(catalog, "warm").at(-1).id, "custom");
});

test("custom template names are interpolated once as literal text, without stray conjunctions", () => {
  assert.equal(personalizeInvitation("Вас ждут {names}. {partnerOne}, {partnerTwo}.", " Мила ", " Ян "), "Вас ждут Мила и Ян. Мила, Ян.");
  assert.equal(personalizeInvitation("{names}", "Аня", ""), "Аня");
  assert.equal(personalizeInvitation("{partnerOne}", "$& {partnerTwo}", "Аня"), "$& {partnerTwo}");
});
