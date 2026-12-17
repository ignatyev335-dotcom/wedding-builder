// Run with Node 24+: node --test tests/studio-flow.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      return { shortCircuit: true, url: new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url).href };
    }
    return next(specifier, context);
  },
});
const { blankDraft, readHandoff, saveHandoff, projectPayload, normalizeTheme } =
  await import("@/app/create/draft");
const { guestSummary, dayLabel } = await import("@/app/dashboard/summary");

function tab() {
  const values = new Map();
  return {
    setItem: (key, value) => values.set(key, value),
    getItem: (key) => values.get(key) ?? null,
    removeItem: (key) => values.delete(key),
    values,
  };
}
const complete = {
  ...blankDraft("in-frame"), partnerOneName: "  Анна ", partnerTwoName: "Алексей",
  weddingDate: "2028-02-29", ceremonyTime: "14:30", acceptedTerms: true,
  needsTransfer: true, strictDressCode: true, privateWedding: true,
  multilingualInvitation: true, postWeddingAutoEnabled: true, personalLinks: true,
};

test("Studio routes keep design sub-tabs and normalize old style and music links", async () => {
  const { designSections, studioDestination, studioDesignSection } = await import("@/features/studio/sections");
  const project = "test_15-abc";
  const base = "/builder/" + project;
  assert.deepEqual(designSections, ["templates", "cover", "date", "decor", "music"]);
  for (const section of designSections) {
    const suffix = section === "templates" ? "" : "&section=" + section;
    assert.equal(studioDesignSection(section), section);
    assert.equal(studioDestination(project, "design", section), base + "?tab=design" + suffix);
  }
  assert.equal(studioDestination(project, "music", "date"), base + "?tab=design&section=music");
  assert.equal(studioDestination(project, "styles", "cover"), base + "?tab=design&section=decor");
  assert.equal(studioDestination(project, "design", ["date", "cover"]), base + "?tab=design&section=date");
  assert.equal(studioDestination(project, "design", "date&tab=publish"), base + "?tab=design");
  assert.equal(studioDestination(project, "content", "music"), base);
});

test("all three current slugs select the matching API template", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  assert.deepEqual(selectableEditorialThemes.map(({slug}) => slug), ["in-frame", "minimal-whisper", "firebird"]);
  for (const {slug, code} of selectableEditorialThemes) {
    assert.equal(normalizeTheme("vowly-" + slug), slug);
    const parsed = projectPayload({ ...complete, theme: normalizeTheme(slug) });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.theme, code);
    assert.equal(parsed.data.templateStyle, code === "EDITORIAL" ? "photo-studio" : code);
    for (const key of ["coverPhoto", "heroImageDesktop", "heroImageMobile"]) {
      assert.equal(parsed.data[key] ?? null, null, slug + ": example imagery must not be saved to a new project");
    }
    assert.equal(parsed.data.partnerOneName, "Анна");
    assert.equal(parsed.data.ceremonyTime, "14:30");
    for (const flag of ["needsTransfer", "strictDressCode", "privateWedding", "multilingualInvitation", "postWeddingAutoEnabled", "personalLinks"]) {
      assert.equal(parsed.data[flag], true);
    }
  }
  assert.equal(blankDraft().theme, "in-frame");
  assert.equal(normalizeTheme("//foreign.example"), "in-frame");
  assert.equal(normalizeTheme(["in-frame", "letter"]), "in-frame");
});

test("retired links and handoffs keep the names but never submit the retired design", () => {
  for (const theme of ["red-window", "villa-toscana"]) {
    assert.equal(blankDraft(theme).theme, "in-frame");
    assert.equal(normalizeTheme("vowly-" + theme), "in-frame");
    const draft = { ...complete, theme };
    assert.equal(projectPayload(draft).success, false);
    const storage = tab();
    saveHandoff(storage, draft, true, 1000);
    assert.deepEqual(readHandoff(storage, 1100), { draft: complete, submit: false });
  }
});

test("a Kadr fitting keeps its palette and font without leaking them into other templates", () => {
  const draft = { ...complete, photoPalette: "OLIVE", coverFont: "MARCK" };
  const storage = tab();
  saveHandoff(storage, draft, false, 1000);
  const restored = readHandoff(storage, 1100);
  assert.deepEqual(restored, { draft, submit: false });
  const result = projectPayload(restored.draft);
  assert.equal(result.success, true);
  assert.equal(result.data.theme, "EDITORIAL");
  assert.equal(result.data.templateStyle, "photo-studio");
  assert.equal(result.data.photoPalette, "OLIVE");
  assert.equal(result.data.coverFont, "MARCK");
  for (const theme of ["minimal-whisper", "firebird"]) {
    const switched = projectPayload({ ...draft, theme });
    assert.equal(switched.success, true);
    assert.equal(switched.data.photoPalette, undefined);
    assert.equal(switched.data.coverFont, undefined);
  }
  saveHandoff(storage, { ...draft, photoPalette: "bogus" }, false, 2000);
  assert.equal(readHandoff(storage, 2100), null);
});

test("Submission requires two names, a real calendar date and affirmative consent", () => {
  for (const override of [{ partnerOneName: "  " }, { partnerTwoName: "а" }, { weddingDate: "2027-02-29" }, {acceptedTerms: false}]) {
    assert.equal(projectPayload({ ...complete, ...override }).success, false);
  }
  assert.equal(blankDraft().acceptedTerms, false);
});

test("The login handoff is one-use and restores optional controls as well as the design", () => {
  const tabStorage = tab();
  saveHandoff(tabStorage, complete, true, 1000);
  assert.deepEqual(readHandoff(tabStorage, 1100), { draft: complete, submit: true });
  assert.equal(readHandoff(tabStorage, 1101), null);
  assert.equal(tabStorage.values.size, 0);
});

test("Only a deliberate valid submit may create a project on return from login", () => {
  const tabStorage = tab();
  saveHandoff(tabStorage, complete, false, 1000);
  assert.equal(readHandoff(tabStorage, 1100).submit, false);
  saveHandoff(tabStorage, { ...complete, acceptedTerms: false }, true, 1000);
  assert.equal(readHandoff(tabStorage, 1100).submit, false);
  saveHandoff(tabStorage, complete, true, 1000);
  assert.equal(readHandoff(tabStorage, 3601000), null);
  saveHandoff(tabStorage, complete, true, 1000);
  tabStorage.values.set([...tabStorage.values.keys()][0], "{bad JSON");
  assert.equal(readHandoff(tabStorage, 1200), null);
});

test("Dashboard reports actual seats separately from replies, including a split pair and plus-one", () => {
  const basic = {
    name: "Ольга", isCouple: false, partnerName: null, hasPlusOne: false, attendanceChoice: null,
    status: "ACCEPTED", foodPreference: "Рыба", partnerFoodPreference: null, needsTransport: false,
    transportPreference: null, alcoholPreferences: '["WINE"]', respondedAt: new Date("2026-03-01"),
  };
  const summary = guestSummary([
    { ...basic, isCouple: true, attendanceChoice: "PARTNER", partnerName: "Иван", partnerFoodPreference: "Мясо", needsTransport: true },
    { ...basic, status: "PENDING", respondedAt: null, isCouple: true },
    { ...basic, status: "DECLINED", needsTransport: true },
    { ...basic, hasPlusOne: true, partnerFoodPreference: "Рыба", alcoholPreferences: "broken" },
  ]);
  assert.deepEqual(summary.stats, { total: 7, accepted: 3, pending: 2, declined: 2, invitations: 4 });
  assert.equal(summary.replies, 3);
  assert.equal(summary.transfer, 1);
  assert.deepEqual(summary.food, [["Рыба", 2], ["Мясо", 1]]);
  assert.equal(summary.drinks.WINE, 1);
  assert.equal(guestSummary([]).replies, 0);
});

test("Dashboard days use the Moscow wedding date, not the server's UTC date", () => {
  const wedding = new Date("2028-06-12T12:00Z");
  assert.equal(dayLabel(wedding, new Date("2028-06-10T21:00Z")), "Завтра");
  assert.equal(dayLabel(wedding, new Date("2028-06-11T21:00Z")), "Сегодня");
  assert.equal(dayLabel(wedding, new Date("2028-06-12T21:00Z")), "Свадьба прошла");
  assert.equal(dayLabel(wedding, new Date("2028-06-09T12:00Z")), "Через 3 дня");
});

test("cover guidance respects the entry point, missing images and author editions", async () => {
  const { designNextStep: step } = await import("@/features/studio/sections");
  assert.equal(step("cover", "free", "photo", "editor", false, true).target, "templates");
  assert.equal(step("templates", "author", "photo", "editor", true, false).target, "cover");
  assert.equal(step("templates", "author", "photo", "editor", false, false).target, "guests");
  assert.equal(step("cover", "author", "photo", "templates", false, true).target, "guests");
  assert.equal(step("cover", "free", "photo", "templates", false, true).target, "decor");
  assert.equal(step("cover", "free", "photo", "publish", false, true).target, "publish");
  assert.notEqual(step("cover", "free", "photo", "publish", true, false).target, "publish");
});
