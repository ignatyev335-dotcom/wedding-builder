// Run with Node 22.15+ (node --test scripts/test-rsvp.mjs). No network or database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";

// Resolve the application's TS path alias without loading Next.js or a database.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      return { shortCircuit: true, url: new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url).href };
    }
    return next(specifier, context);
  },
});
const { normaliseReply, rsvpEnabled, responseKey, personalReceipt, replySchema, newReplySchema } =
  await import("../src/app/api/guests/_lib/reply.ts");
const { guestStats, csvRows, canonicalInvitationLink } = await import("../src/features/guests/guest-tools.ts");

const settings = { food: true, alcohol: true, plusOne: true, transport: true, music: true };
const config = {
  moduleVisibility: { RSVP: true }, platformContent: { rsvpEnabled: true },
  postWeddingMode: false, postWeddingAutoEnabled: false, weddingDate: "2027-12-01",
  rsvpQuestionSettings: settings,
  customQuestions: [{ id: "chair", title: "Нужен стул?", type: "OPTIONS", options: ["Да", "Нет"] }],
};
const reply = {
  status: "ACCEPTED", foodPreference: "Мясо", partnerFoodPreference: "Рыба",
  dietaryRestrictions: "legacy", allergies: " Орехи ", partnerAllergies: "Кунжут", alcoholPreferences: ["WINE"],
  musicRequest: "Трек", transportPreference: "TRANSFER", hasPlusOne: true,
  plusOneName: "Саша", customAnswers: { chair: "Да" },
};

test("a public receipt is stable across retries, scoped by wedding and random per new submission", () => {
  const requestId = randomUUID();
  assert.equal(responseKey("one", requestId), responseKey("one", requestId));
  assert.notEqual(responseKey("one", requestId), responseKey("two", requestId));
  assert.notEqual(responseKey("one", requestId), responseKey("one", randomUUID()));
  assert.equal(newReplySchema.safeParse({ ...reply, requestId, name: " " }).success, false);
  assert.equal(newReplySchema.safeParse({ ...reply, requestId, name: "Ли" }).success, true);
});

test("disabled inputs, declined guests and the absent half of a couple leave no phantom menu or ride", () => {
  const declined = normaliseReply(replySchema.parse({ ...reply, status: "DECLINED" }), false, config);
  assert.equal(declined.needsTransport, false);
  assert.equal(declined.foodPreference, null);
  assert.equal(declined.hasPlusOne, false);
  assert.equal(declined.plusOneName, null);
  assert.equal(declined.alcoholPreferences, "[]");
  assert.equal(declined.customAnswers, "{}");
  const secondOnly = normaliseReply(replySchema.parse({ ...reply, attendanceChoice: "PARTNER", foodPreference: "" }), true, config);
  assert.equal(secondOnly.allergies, undefined);
  assert.equal(secondOnly.partnerFoodPreference, "Рыба");
  assert.equal(secondOnly.partnerAllergies, undefined);
  assert.equal(secondOnly.hasPlusOne, false);
  const hidden = normaliseReply(replySchema.parse({ ...reply, foodPreference: "" }), false, {
    ...config, rsvpQuestionSettings: { ...settings, food: false, alcohol: false, transport: false, music: false, plusOne: false },
  });
  assert.equal(hidden.transportPreference, null);
  assert.equal(hidden.foodPreference, null);
  assert.equal(hidden.musicRequest, null);
  assert.equal(hidden.hasPlusOne, false);
  assert.deepEqual(JSON.parse(hidden.customAnswers).current, [{id:"chair",title:"Нужен стул?",value:"Да"}]);
});

test("a plus-one keeps a separate meal but never stores allergy fields", () => {
  const normalise = (changes, flags = {}, couple = false) => normaliseReply(
    replySchema.parse({ ...reply, ...changes }), couple,
    { ...config, rsvpQuestionSettings: { ...settings, ...flags } },
  );
  const together = normalise({ partnerAllergies: "  Кунжут " });
  assert.equal(together.foodPreference, "Мясо");
  assert.equal(together.allergies, undefined);
  assert.equal(together.partnerFoodPreference, "Рыба");
  assert.equal(together.partnerAllergies, undefined);
  assert.equal(together.plusOneName, "Саша");
  assert.equal(together.attendanceChoice, null);
  for (const saved of [
    normalise({ hasPlusOne: false }),
    normalise({ status: "DECLINED" }),
    normalise({}, { plusOne: false }),
    normalise({}, { food: false }),
    normalise({ attendanceChoice: "PRIMARY" }, {}, true),
    normalise({ attendanceChoice: "NONE" }, {}, true),
  ]) {
    assert.equal(saved.partnerFoodPreference, null);
    assert.equal(saved.partnerAllergies, undefined);
  }
  const named = normalise({ attendanceChoice: "BOTH" }, { plusOne: false }, true);
  assert.equal(named.partnerFoodPreference, "Рыба");
  assert.equal(named.partnerAllergies, undefined);
  assert.equal(named.hasPlusOne, false);
});

test("server respects published options and refuses incompatible responses", () => {
  assert.throws(() => normaliseReply(replySchema.parse(reply), true, config));
  assert.throws(() => normaliseReply(replySchema.parse({ ...reply, plusOneName: "" }), false, config));
  assert.throws(() => normaliseReply(replySchema.parse({ ...reply, customAnswers: { chair: "unknown" } }), false, config));
  assert.throws(() => normaliseReply(replySchema.parse({ ...reply, customAnswers: { removed: "Да" } }), false, config));
  assert.equal(rsvpEnabled(config), true);
  assert.equal(rsvpEnabled({ ...config, moduleVisibility: { RSVP: false } }), false);
  assert.equal(rsvpEnabled({ ...config, platformContent: { rsvpEnabled: false } }), false);
  assert.equal(rsvpEnabled({ ...config, postWeddingMode: true }), false);
  assert.equal(rsvpEnabled({ ...config, postWeddingAutoEnabled: true, weddingDate: "2001-01-01" }), false);
});

test("the public response includes neither organizer tags nor a list of contacts", () => {
  const receipt = personalReceipt({ id: "guest1", name: "Иван", phone: "hidden", tags: "[]", status: "ACCEPTED",
    isCouple: false, magicToken: "receipt", partnerName: null, siteId: "private" });
  assert.deepEqual(Object.keys(receipt).sort(), ["id","isCouple","magicToken","name","partnerName","status"]);
});

test("owner counts people instead of invitation rows; CSV includes partner and custom answers safely", () => {
  const example = [
    { ...reply, id:"1", name:"=Саша", isCouple:true, partnerName:"Анна", attendanceChoice:"PARTNER",hasPlusOne:false },
    { ...reply, id:"2", name:"Олег", isCouple:false },
    { id:"3", status:"PENDING", name:"Мария", isCouple:true, partnerName:"Владимир" },
    { id:"4", status:"DECLINED", name:"Алексей", isCouple:false },
  ];
  assert.deepEqual(guestStats(example), { total:7, accepted:3, declined:2, pending:2, invitations:4 });
  const csv = csvRows(example, config.customQuestions);
  assert.ok(csv.includes("Нужен стул?"));
  assert.doesNotMatch(csv, /Кунжут|Орехи|Аллергии|legacy/);
  assert.ok(csv.includes("'=Саша"));
  assert.ok(!csv.includes("magicToken"));
});

test("links are built from the public slug, never an internal ID", () => {
  assert.equal(canonicalInvitationLink("https://example.test", "ivan-anna", "a+b"), "https://example.test/wedding/ivan-anna?guest=a%2Bb");
  assert.equal(canonicalInvitationLink("https://example.test", undefined, "token"), null);
});

test("legacy settings cannot restore collection of health data", () => {
  const saved = normaliseReply(replySchema.parse(reply), false, {
    ...config, rsvpQuestionSettings: { ...settings, food: false, allergies: true },
  });
  assert.equal(saved.dietaryRestrictions, undefined);
  assert.equal(saved.allergies, undefined);
  assert.equal(saved.partnerAllergies, undefined);
  assert.equal(saved.foodPreference, null);
  const menuOnly = normaliseReply(replySchema.parse(reply), false, {
    ...config, rsvpQuestionSettings: { ...settings, allergies: false },
  });
  assert.equal(menuOnly.allergies, undefined);
  assert.equal(menuOnly.partnerAllergies, undefined);
  assert.equal(menuOnly.foodPreference, "Мясо");
});

test("hosts can choose their own menu without accepting stale or arbitrary dishes", () => {
  const hosted = { ...config, rsvpQuestionSettings: { ...settings, mealOptions: ["Паста", "Ризотто"] } };
  const answered = { ...reply, foodPreference: "Паста", partnerFoodPreference: "Ризотто" };
  const saved = normaliseReply(replySchema.parse(answered), false, hosted);
  assert.equal(saved.foodPreference, "Паста");
  assert.equal(saved.partnerFoodPreference, "Ризотто");
  assert.throws(() => normaliseReply(replySchema.parse(reply), false, hosted), /Меню изменилось/);
  const empty = normaliseReply(replySchema.parse({status:"ACCEPTED"}), false, hosted);
  assert.equal(empty.foodPreference, null);
  assert.equal(empty.transportPreference, null);
});

test("required questions apply only to attendees and incomplete drafts cannot block a reply", () => {
  const required = { ...config, customQuestions: [
    { ...config.customQuestions[0], required: true },
    { id:"unused", title:"", type:"TEXT", options:[], required:true },
  ] };
  const skipped = { ...reply, customAnswers: {} };
  assert.throws(() => normaliseReply(replySchema.parse(skipped), false, required), /Нужен стул\?/);
  assert.deepEqual(JSON.parse(normaliseReply(replySchema.parse(reply), false, required).customAnswers).current,
    [{id:"chair",title:"Нужен стул?",value:"Да"}]);
  const declined = { ...skipped, status: "DECLINED" };
  assert.equal(normaliseReply(replySchema.parse(declined), false, required).customAnswers, "{}");
});
