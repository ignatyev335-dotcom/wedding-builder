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

test("only the current release may create new invitations", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  assert.deepEqual(selectableEditorialThemes.map(({slug}) => slug), ["in-frame","more-na-dvoih","oranzhereya","vspyshka","svet","eshche-kadr","na-povtore","sladko","barhatny-sezon","siniy-chas","golubaya-gortenziya","mayskaya-siren","svadebnaya-vecherinka","beloe-tisnenie","alyy-platok","do-vstrechi","vashe-mesto","okna-naprotiv","gorko","dva-lebedya","v-tsvetu","do-luny-i-obratno"]);
  for (const {slug, code} of selectableEditorialThemes) {
    assert.equal(normalizeTheme("vowly-" + slug), slug);
    const parsed = projectPayload({ ...complete, theme: normalizeTheme(slug) });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.theme, code);
    assert.equal(parsed.data.templateStyle, ["more-na-dvoih","oranzhereya","vspyshka","svet","eshche-kadr","na-povtore","sladko","barhatny-sezon","siniy-chas","golubaya-gortenziya","mayskaya-siren","svadebnaya-vecherinka","beloe-tisnenie","alyy-platok","do-vstrechi","vashe-mesto","okna-naprotiv","gorko","dva-lebedya","v-tsvetu","do-luny-i-obratno"].includes(slug) ? slug : code === "EDITORIAL" ? "photo-studio" : code);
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
  for (const theme of ["limoni-amalfi", "evening-fields", "krasny-uzor", "granatovy-sad", "zemlyanika", "bumazhnaya-skazka", "veter", "reznoy-terem", "vecher-v-opere", "minimal-whisper", "firebird", "red-window", "villa-toscana"]) {
    assert.equal(blankDraft(theme).theme, "in-frame");
    assert.equal(normalizeTheme("vowly-" + theme), "in-frame");
    const draft = { ...complete, theme };
    assert.equal(projectPayload(draft).success, false);
    const storage = tab();
    saveHandoff(storage, draft, true, 1000);
    assert.deepEqual(readHandoff(storage, 1100), { draft: complete, submit: false });
  }
});

test("a trip through a sample keeps only entered values for that design and tab", async () => {
  const { saveFitting, takeFitting } = await import("@/app/create/draft");
  const storage = tab();
  saveFitting(storage, "gorko", " Илья ", "Зоя", "2030-09-28", 1000);
  assert.equal(takeFitting(tab(), "gorko", 1050), null);
  assert.equal(takeFitting(storage, "v-tsvetu", 1050), null);
  assert.deepEqual(takeFitting(storage, "gorko", 1050), {
    ...blankDraft("gorko"), partnerOneName: "Илья", partnerTwoName: "Зоя", weddingDate: "2030-09-28",
  });
  assert.equal(takeFitting(storage, "gorko", 1100), null);
  saveFitting(storage, "gorko", "", "Зоя", "", 1000);
  assert.equal(takeFitting(storage, "gorko", 1900000), null);
  saveFitting(storage, "gorko", "", "Зоя", "", 1000);
  assert.deepEqual(takeFitting(storage, undefined, 1100), { ...blankDraft("gorko"), partnerTwoName: "Зоя" });
  saveFitting(storage, "gorko", "  ", "", "", 1000);
  assert.equal(takeFitting(storage, "gorko", 1100), null);
  assert.equal(readHandoff(storage, 1100), null);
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
    assert.equal(switched.success, false);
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

test("Four tabs, cover and music steps and bookmarked routes", async () => {
  const {initialScreen, destination, nextScreen} = await import("@/features/studio/workflow");
  const next = (screen,missing=false) => nextScreen(screen,missing)?.screen;
  assert.deepEqual(initialScreen("content"),{step:"details"});
  const design = initialScreen("design");
  const cover = {step:"design",area:"cover"};
  const music = {step:"design",area:"music"};
  assert.deepEqual(next(design,true),cover);
  assert.deepEqual(next(design),cover);
  assert.deepEqual(next(cover),music);
  assert.equal(next({...cover,from:"publish"}).step,"publish");
  assert.equal(nextScreen(cover,false,["templates","cover"]).screen.step,"details");
  const details = next(music);
  assert.equal(details.step,"details");
  assert.equal(destination("site",details),"/builder/site?tab=content&section=details");
  assert.equal(next(details).step,"guests");
  assert.equal(next(next(details)).step,"publish");
  assert.equal(next(next(next(details))),undefined);
  assert.equal(initialScreen("crew").area,"day");
  assert.equal(initialScreen("styles").area,"decor");
  assert.equal(initialScreen("music").area,"music");
  assert.equal(next(initialScreen("media",undefined,undefined,true)).target.block,"GALLERY");
});

test("Rendering is pinned to each project's edition",async()=>{
  const {rendererFor,canSelectTemplate}=await import("@/invitations/registry");
  assert.equal(canSelectTemplate("FIREBIRD","EDITORIAL"),false);
  assert.equal(canSelectTemplate("WHISPER","WHISPER"),true);
  assert.equal(rendererFor({currentTheme:"EDITORIAL",photoComposer:{edition:"DUET"}}),"duet");
  assert.equal(rendererFor({currentTheme:"FIREBIRD"}),"archived-book");
  assert.equal(rendererFor({currentTheme:"FIREBIRD",russianEdition:"BOOK"}),"book");
  assert.equal(rendererFor({currentTheme:"WHISPER"}),"classic");
  assert.equal(rendererFor({currentTheme:"WHISPER",minimalEdition:"ALBUM"}),"album");
  assert.equal(rendererFor({currentTheme:"EDITORIAL",photoComposer:{}}),"frame");
  assert.equal(rendererFor({currentTheme:"VILLA_TOSCANA"}),"classic");
});

test("saved variants retain their renderer even when the current catalogue uses another design", async () => {
  const { fixedEditions, rendererFor, archivedDesign, fixedSlug, editionForSlug } = await import("@/invitations/registry");
  const { photoComposerSchema, defaultPhotoComposer } = await import("@/features/constructor/lib/photo-composer");
  const archived = ["LIMONAIA","OPERA","MEADOW","UZOR7","GARDEN","ZEMLYANIKA","PAPER","WIND","TEREM"];
  const aliases = { ORANGERIE:"IRIS", VINYL:"RECORD", BLUE:"VOLGA", AMALFI:"LIMONAIA", FIELDS:"MEADOW", UZOR:"UZOR7" };
  const expected = { MINIMAL:"duet", UZOR7:"uzor", "canvas-123456abcdef":"duet" };
  for (const edition of [...Object.keys(fixedEditions), ...Object.keys(aliases), "DUET", "canvas-123456abcdef"]) {
    const photoComposer = photoComposerSchema.parse({...defaultPhotoComposer, edition});
    const renderer = rendererFor({currentTheme:"EDITORIAL", photoComposer});
    assert.equal(renderer, expected[edition] ?? edition.toLowerCase(), edition);
    if (edition === "DUET") continue;
    const slug = fixedSlug(edition);
    assert.equal(editionForSlug(slug), aliases[edition] ?? edition);
    assert.equal(archivedDesign(slug), archived.includes(aliases[edition] ?? edition), edition);
  }
  assert.equal(rendererFor({currentTheme:"EDITORIAL", photoComposer:{edition:"unknown"}}), "frame");
});

test("mobile and desktop cover windows keep the proportions of saved invitations", async () => {
  const { coverFrame } = await import("@/invitations/cover-frame");
  for (const [edition, mobile, desktop] of [
    ["MINIMAL", "4 / 5", "4 / 5"],
    ["WIND", "1", "79 / 59.6"],
    ["SVET", "100 / 124", "52 / 51"],
    ["KADR", "390 / 844", "1440 / 900"],
    ["VINYL", "1", "1"],
    ["RECORD", "1", "1"],
    ["VOLGA", "100 / 93", "62 / 53"],
    ["SWEET", "1", "1"],
    ["RIVIERA", "388 / 568", "384 / 357"],
    ["BLUE", "5 / 4", "1.6"],
    ["PARTY", "1", "1"],
    ["TEREM", "283 / 377.4", "283 / 289.82"],
    ["SCARF", "1 / 1", "1 / 1"],
    ["VOW", "390 / 844", "5 / 8"],
    ["TABLE", "4 / 5", "4 / 5"],
    ["KISS", "4 / 5", "4 / 5"],
    ["LAKE", "4 / 5", "4 / 5"],
    ["BLOOM", "4 / 5", "4 / 5"],
    ["LUNA", "1", "1"],
    ["WINDOWS", "94 / 100", "94 / 100"],
    ["EMBOSS", "223 / 263.5", "223 / 263.5"],
    ["LILAC", "4 / 5", "4 / 5"],
    ["HYDRANGEA", "510 / 530", "866 / 575"],
    ["MEADOW", "1 / 1.16", "1.2 / 1"],
    ["LIMONAIA", "5 / 6", "6 / 5"],
    ["OPERA", "390 / 844", "1440 / 900"],
    ["UZOR7", "390 / 844", "1440 / 900"],
    ["GARDEN", "100 / 135", "1440 / 900"],
    ["SEA", "100 / 124", "1.728 / 1"],
    ["IRIS", "10 / 11", "10 / 11"],
    ["ORANGERIE", "1 / 1.16", "1.8582 / 1"],
    ["FLASH", "1 / 1.12", "1.64 / 1"],
    ["ZEMLYANIKA", "4 / 5", "4 / 5"],
    ["PAPER", "1.26", "1.26"],
    ["DUET", "390 / 844", "1440 / 900"],
    ["AMALFI", "390 / 844", "1440 / 900"],
    ["UZOR", "390 / 844", "1440 / 900"],
    ["FIELDS", "390 / 844", "1440 / 900"],
    ["canvas-123456abcdef", "4 / 5", "4 / 5"],
  ]) {
    assert.equal(coverFrame(edition,"mobile").aspectRatio, mobile, edition);
    assert.equal(coverFrame(edition,"desktop").aspectRatio, desktop, edition);
    if (edition === "LUNA") assert.equal(coverFrame(edition,"mobile").borderRadius, "50%");
  }
  for (const device of ["mobile","desktop"]) {
    assert.equal(coverFrame("WINDOWS",device).borderRadius,"50% 50% 0 0 / 40% 40% 0 0");
  }
  assert.equal(coverFrame("BLUE","mobile",true).aspectRatio,"316 / 464");
  assert.equal(coverFrame("BLUE","desktop",true).aspectRatio,"1216 / 463");
  assert.equal(coverFrame(undefined,"mobile",false,true).aspectRatio,"2 / 3");
  assert.equal(coverFrame("FLASH","desktop").filter,"grayscale(1)");
});

test("the workshop resizes the same cover layout the guest sees", async () => {
  const { desktopWidth } = await import("@/invitations/presets");
  const { coverFrame } = await import("@/invitations/cover-frame");
  assert.equal(desktopWidth("SEA", "PIER"), 800);
  assert.equal(desktopWidth("SEA"), 760);
  assert.equal(desktopWidth("VOLGA", "PIER"), 760);
  assert.equal(desktopWidth("SVET"), 740);
  assert.equal(desktopWidth("FLASH"), 900);
  assert.equal(coverFrame("SEA", "mobile", false, false, "PIER").aspectRatio, "100 / 110");
  assert.equal(coverFrame("SEA", "desktop", false, false, "PIER").aspectRatio, "70 / 59");
});

test("demo art direction never overrides a couple's own portrait", async () => {
  const { coverPortrait } = await import("@/invitations/cover-frame");
  const crop = {x:.25, y:.75, zoom:1.5};
  for (const phone of [true, false]) {
    assert.deepEqual(coverPortrait("SCARF", "/photo", undefined, phone, true, false),
      {url:"/photo", fit:"cover", position:"50% 50%", zoom:1});
  }
  for (const [edition, position] of [["OPERA","50% 36%"], ["AMALFI","50% 8%"],
    ["ORANGERIE","50% 32%"], ["MEADOW","50% 19%"]]) {
    const actual = coverPortrait(edition, "/photo", crop, false, false, false);
    assert.deepEqual(actual, {url:"/photo", fit:"cover", position:"25% 75%", zoom:1.5});
    assert.equal(coverPortrait(edition, "/photo", crop, false, true, false).position, position);
  }
  assert.equal(coverPortrait("MEADOW", "/photo", crop, true, true, false).position, "25% 75%");
});
