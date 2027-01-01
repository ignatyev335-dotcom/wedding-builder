// Run with Node 22.15+ (built-in type stripping and module hooks).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";

const root = new URL("../src/", import.meta.url);
const storeKey = "wedding-builder-constructor";
const storage = new Map([[storeKey, '{"state":{"guests":[{"name":"old"}]}}']]);
globalThis.window = {
  localStorage: {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  },
};
Object.defineProperty(globalThis, "localStorage", {
  value: window.localStorage, configurable: true,
});

// No live DB or accounts. The actual store, Zod schema and route run as one pipeline.
const stubs = new Map([
  ["next/server", "export const NextResponse=Response, after=()=>{}"],
  ["@/lib/auth/session", "export const getCurrentUser=async()=>({id:'owner'}), isSiteOwnerOrAdmin=async()=>true, setSessionCookie=()=>{}"],
  ["@/lib/prisma", "export const prisma={ systemSetting:{findUnique:async()=>null,findMany:async()=>[]}, $transaction:cb=>cb(globalThis.__editorDB), get weddingSite(){ return globalThis.__editorDB.weddingSite; } }"],
  ["@/features/notifications/server/send-wedding-welcome-email", "export const sendWeddingWelcomeEmail=async()=>{}"],
  ["@/features/wedding/server/publication", "export const preserveLegacyPublication=async()=>{}, savedGuestView=async()=>null, syncLiveInvitation=async()=>{}"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) {
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(s)) };
    }
    if (s === "./creation-limit") return { shortCircuit: true, url: new URL(s + ".ts", context.parentURL).href };
    if (s.startsWith("@/")) return { shortCircuit: true, url: new URL(s.slice(2) + ".ts", root).href };
    return next(s, context);
  },
});
const { useWeddingStore: store } = await import("@/features/constructor/model/wedding-store");
const { parseSiteExtras } = await import("@/features/constructor/lib/site-extras");
const save = await import("@/features/constructor/lib/persist-site-extras");
const { PATCH } = await import("../src/app/api/wedding-sites/[siteId]/content/route.ts");
const { POST } = await import("../src/app/api/wedding-sites/route.ts");
const version = "2026-05-01T10:00:00.000Z";
const nextVersion = "2026-05-01T10:00:01.000Z";
const base = { ...store.getInitialState(), siteId: "test-site", draftVersion: version };
function reset() {
  store.getState().initialize({ ...base, hiddenBlocks: [] });
}
const patch = (body) => PATCH(new Request("http://localhost/test", {
  method: "PATCH", body: JSON.stringify(body),
}), { params: Promise.resolve({ siteId: base.siteId }) });
const flush = async (handler) => {
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push(body);
    return handler ? handler(body) : Response.json({ id: base.siteId, draftVersion: nextVersion });
  };
  await save.persistSiteExtras();
  return calls[0];
};

test("an untouched strip does not mark the editor dirty on save status updates", () => {
  for (const stripPhotos of [undefined, [], ["/two.webp"]]) {
    const draft = { ...base, stripPhotos };
    assert.equal(save.editorContent(draft).stripPhotos, save.editorContent(draft).stripPhotos);
  }
});

test("build does not start Postgres or run migrations", () => {
  const build = readFileSync(new URL("./build.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(build, /localDatabaseEnv|migrate.*deploy|applyLocalMigrations/);
});

test("old shared persistence removed; client guest/profile data never saved there", () => {
  reset();
  assert.equal(storage.has(storeKey), false);
  store.setState({ pinCode: "1234", guests: [{ name: "test" }], telegramProfile: { chatId: "test" } });
  assert.equal(storage.has(storeKey), false);
});

test("save includes names, date, theme, layout, schedule and switches but no guests or plan", async () => {
  reset();
  const state = store.getState();
  state.setNames("Ирина", "Николай");
  state.setWeddingDate("2028-02-29");
  state.setCurrentTheme("EDITORIAL");
  state.toggleModule("MAP");
  state.setEventIcon(state.timelineEvents[0].id, "vows");
  state.updateTimelineEvent(state.timelineEvents[0].id, "title", "У входа в парк");
  state.reorderBlocks("DRESS_CODE", "TIMELINE");
  store.setState({ hiddenBlocks: ["FAQ", "WELCOME"] });
  const body = await flush();
  assert.equal(body.partnerOneName, "Ирина");
  assert.equal(body.partnerTwoName, "Николай");
  assert.equal(body.weddingDate, "2028-02-29");
  assert.equal(body.currentTheme, "EDITORIAL");
  assert.equal(body.timelineEvents[0].icon, "vows");
  assert.equal(body.timelineEvents[0].title, "У входа в парк");
  assert.equal(body.moduleVisibility.MAP, false);
  assert.deepEqual(body.hiddenBlocks, ["FAQ", "WELCOME"]);
  assert.deepEqual(body.blockOrder, store.getState().blockOrder);
  for (const key of ["guests", "telegramProfile", "premiumFeatures", "status", "isPremium"]) {
    assert.equal(key in body, false);
  }
  assert.equal(body.draftVersion, version);
});

test("Greeting and Love Story retain their original slots when reading older projects", () => {
  const legacy = ["TIMELINE", "DRESS_CODE", "MAP", "TRANSFER", "WISHLIST", "COUNTDOWN", "COORDINATOR", "FAQ", "RSVP"];
  const order = ["WELCOME", "GALLERY", ...legacy];
  assert.deepEqual(base.blockOrder.slice(0, 2), ["WELCOME", "GALLERY"]);
  assert.deepEqual(parseSiteExtras(JSON.stringify({blockOrder:[...legacy, "GALLERY"]})).blockOrder, ["WELCOME", ...legacy, "GALLERY"]);
  assert.deepEqual(parseSiteExtras(JSON.stringify({blockOrder:legacy})).blockOrder, order);
  store.getState().initialize({...base, blockOrder:legacy});
  assert.deepEqual(store.getState().blockOrder, order);
  store.getState().reorderBlocks("GALLERY", "MAP");
  const moved = ["WELCOME", "TIMELINE", "DRESS_CODE", "MAP", "GALLERY", ...legacy.slice(3)];
  assert.deepEqual(save.editorContent(store.getState()).blockOrder, moved);
  assert.deepEqual(parseSiteExtras(JSON.stringify({blockOrder:moved})).blockOrder, moved);
  const repaired = parseSiteExtras(JSON.stringify({blockOrder:["MAP", "WELCOME", true, "GALLERY", "MAP", "GALLERY", "FAKE"]})).blockOrder;
  assert.deepEqual(repaired.slice(0,3), ["MAP", "WELCOME", "GALLERY"]);
  assert.deepEqual([...repaired].sort(), [...order].sort());
  assert.deepEqual(parseSiteExtras(JSON.stringify({blockOrder:"oops"})).blockOrder, base.blockOrder);
});

test("server validation rejects impossible dates, times and repeated blocks before a write", async () => {
  reset();
  const body = await flush();
  for (const invalid of [
    { weddingDate: "2027-02-29" },
    { ceremonyTime: "28:13" },
    { transferTime: "24:00" },
    { partnerOneName: "   " },
    { blockOrder: Array(body.blockOrder.length).fill("MAP") },
    { blockOrder: body.blockOrder.filter(x => x !== "MAP") },
    { blockOrder: body.blockOrder.filter(x => x !== "GALLERY") },
    { blockOrder: [...body.blockOrder, "WELCOME"] },
    { blockOrder: [...body.blockOrder, "GALLERY"] },
    { timelineEvents: [{id:"a", time:"09:00", title:"Test", icon:"bad"}] },
    { timelineEvents: [{ id: "a", time: "09:00", title: "Test" }, { id: "a", time: "10:00", title: "Other" }] },
  ]) assert.equal((await patch({ ...body, ...invalid })).status, 400);
});

test("editing a venue clears stale directions but selecting a suggestion preserves the new pin", () => {
  reset();
  const { setVenueAddress, setMapCoordinates } = store.getState();
  setMapCoordinates(55.76, 37.61);
  setVenueAddress("Новая площадь, 10");
  assert.equal(store.getState().mapLatitude, null);
  assert.equal(store.getState().mapLongitude, null);
  setVenueAddress("Тверская, 1", { latitude: 55.755, longitude: 37.617 });
  const saved = save.editorContent(store.getState());
  assert.deepEqual([saved.venueAddress, saved.mapLatitude, saved.mapLongitude], ["Тверская, 1", 55.755, 37.617]);
});

test("both time controls keep the linked ceremony in sync even after clearing the input", () => {
  reset();
  const { setCeremonyTime, updateTimelineEvent } = store.getState();
  store.setState({ ceremonyTime: "17:30" });
  const ceremony = () => store.getState().timelineEvents.find(event => event.id === "ceremony");
  setCeremonyTime("18:00");
  assert.equal(ceremony().time, "18:00");
  setCeremonyTime("");
  setCeremonyTime("18:15");
  assert.equal(ceremony().time, "18:15");
  updateTimelineEvent("ceremony", "time", "19:00");
  setCeremonyTime("18:30");
  assert.equal(ceremony().time, "19:00");
});

test("an enabled transfer has no invented time, meeting point or transport promise", () => {
  const blanks = parseSiteExtras(JSON.stringify({ invitationText: "Добро пожаловать!" }));
  assert.deepEqual([blanks.transferTime, blanks.transferMeetingPoint, blanks.transferDescription], ["", "", ""]);
  const custom = parseSiteExtras(JSON.stringify({
    transferTime: "14:30", transferMeetingPoint: "Центр города", transferDescription: "Есть автобус.",
  }));
  assert.deepEqual([custom.transferTime, custom.transferMeetingPoint, custom.transferDescription],
    ["14:30", "Центр города", "Есть автобус."]);
});

test("a new project starts with only the confirmed ceremony, never illustrative pickup or dinner times", async () => {
  let project;
  globalThis.__editorDB = { weddingSite: {
    create: async ({ data }) => {
      project = data;
      return { id: "created", slug: data.slug, userId: "owner" };
    },
  }};
  const response = await POST(new Request("http://localhost/api/wedding-sites", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      partnerOneName: "Рита", partnerTwoName: "Марк", weddingDate: "2030-07-14",
      ceremonyTime: "10:15", theme: "EDITORIAL", templateStyle: "EDITORIAL", modules: [],
      acceptedTerms: true, needsTransfer: true,
    }),
  }));
  assert.equal(response.status, 201);
  assert.ok(project.modules.create.some(module => module.type === "TRANSFER" && module.isEnabled));
  const fields = project.data.create;
  assert.deepEqual(JSON.parse(fields.timeline).map(item => [item.id, item.time]), [["ceremony", "10:15"]]);
  const extras = parseSiteExtras(fields.customContent);
  assert.deepEqual([extras.transferTime, extras.transferMeetingPoint, extras.transferDescription], ["", "", ""]);
});


test("server saves the existing model, keeps a hidden section, adds missing transfer and rejects stale versions", async () => {
  reset();
  const state = store.getState();
  state.setNames("Ирина", "Николай");
  state.setWeddingDate("2028-02-29");
  state.setCurrentTheme("EDITORIAL");
  state.toggleModule("MAP");
  state.toggleModule("TRANSFER");
  state.setTransferTime("");
  state.toggleExtraBlock("FAQ");
  state.reorderBlocks("GALLERY", "TIMELINE");
  state.reorderBlocks("WELCOME", "MAP");
  state.setEventIcon(state.timelineEvents[0].id, "vows");
  state.updateTimelineEvent(state.timelineEvents[0].id, "title", "У входа в парк");
  const body = await flush();
  const modules = [{ type: "MAP", isEnabled: true, sortOrder: 6 }, { type: "HERO", isEnabled: true, sortOrder: 0 }];
  const saved = { updatedAt: new Date(version), customContent: '{"quizFeatures":{"new":true}}' };
  let theme;
  globalThis.__editorDB = {
    crewTiming: { findMany: async () => [] },
    weddingData: {
      findUnique: async () => ({...saved,weddingSite:{theme:"EDITORIAL",status:"DRAFT"}}),
      updateMany: async ({ where, data }) => {
        if (where.updatedAt.getTime() !== saved.updatedAt.getTime()) return { count: 0 };
        Object.assign(saved, data);
        return { count: 1 };
      },
    },
    weddingSite: {
      update: async ({ data }) => { theme = data.theme; return { id: base.siteId, modules }; },
    },
    siteModule: {
      updateMany: async ({ where, data }) => {
        for (const m of modules) if (where.type.in.includes(m.type)) Object.assign(m, data);
      },
      createMany: async ({ data }) => modules.push(...data),
    },
  };
  const response = await patch(body);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).draftVersion, saved.updatedAt.toISOString());
  assert.equal(theme, "EDITORIAL");
  assert.equal(saved.partnerOneName, "Ирина");
  assert.equal(saved.partnerTwoName, "Николай");
  assert.equal(JSON.parse(saved.customContent).transferTime, "");
  assert.equal(saved.weddingDate.toISOString().slice(0, 10), "2028-02-29");
  assert.equal(JSON.parse(saved.timeline)[0].icon, "vows");
  assert.equal(JSON.parse(saved.timeline)[0].title, "У входа в парк");
  assert.deepEqual(parseSiteExtras(saved.customContent).hiddenBlocks, ["FAQ"]);
  assert.equal(JSON.parse(saved.customContent).quizFeatures.new, true);
  assert.deepEqual(parseSiteExtras(saved.customContent).blockOrder.slice(0,4),["WELCOME","COUNTDOWN","TIMELINE","GALLERY"]);
  const oldForm = { ...body, blockOrder:body.blockOrder.filter(code => code !== "WELCOME" && code !== "GALLERY"), draftVersion:saved.updatedAt.toISOString() };
  assert.equal((await patch(oldForm)).status,200,"previous editors must still save while a release rolls out");
  assert.deepEqual(parseSiteExtras(saved.customContent).blockOrder,body.blockOrder,"an old client must not reset a moved greeting or gallery");
  assert.equal(modules.find((m) => m.type === "MAP").isEnabled, false);
  assert.equal(modules.find((m) => m.type === "TRANSFER").isEnabled, true);
  assert.equal(modules.find((m) => m.type === "HERO").isEnabled, true);
  assert.equal(new Set(modules.map((m) => m.sortOrder)).size, modules.length);
  assert.equal((await patch({ ...body, partnerOneName: "Старая версия" })).status, 412);
  assert.equal(saved.partnerOneName, "Ирина");
});

test("in-flight edits are sequenced, publish waits for the latest acknowledgement; unchanged images are omitted", async () => {
  reset();
  const calls = [];
  const statuses = [];
  const stop = save.watchEditorSaves((status) => statuses.push(status.phase));
  const first = Promise.withResolvers();
  globalThis.fetch = async (url, opts) => {
    calls.push(JSON.parse(opts.body));
    if (calls.length === 1) await first.promise;
    return Response.json({ id: base.siteId, draftVersion: calls.length === 1 ? nextVersion : "2026-05-01T10:00:02.000Z" });
  };
  try {
    store.getState().setNames("Первая", "Правка");
    const a = save.persistSiteExtras();
    store.getState().setNames("Финальная", "Правка");
    const b = save.persistSiteExtras();
    assert.equal(calls.length, 1);
    first.resolve();
    assert.deepEqual(await Promise.all([a, b]), Array(2).fill("2026-05-01T10:00:02.000Z"));
    assert.equal(calls.length, 2);
    assert.equal(calls[1].partnerOneName, "Финальная");
    assert.equal(calls[1].draftVersion, nextVersion);
    assert.equal("galleryPhotos" in calls[1], false);
    assert.equal(statuses.at(-1), "saved");
    store.setState({ guests: [], postWeddingMode: true });
    await save.persistSiteExtras();
    assert.equal(calls.length, 2, "guest lists and preview mode are not draft edits");
  } finally { stop(); }
});

const registerMedia = save.registerEditorMedia;

test("the image converter rejects unsupported and oversized photos before decoding", async () => {
  const { imageToDataUrl } = await import("@/features/constructor/lib/image-to-data-url");
  await assert.rejects(imageToDataUrl({ size: 2, type: "image/svg+xml" }), /JPG/);
  await assert.rejects(imageToDataUrl({ size: 25 * 1024 * 1024 + 1, type: "image/jpeg" }), /25 МБ/);
});

test("unknown phone photo types require a JPEG, PNG or WebP signature, not just a filename", async () => {
  const { photoForDecoding, checkPhotoFile } = await import("@/features/constructor/lib/image-to-data-url");
  for (const [mime, bytes] of [
    ["image/jpeg", [255, 216, 255, 224]],
    ["image/png", [137, 80, 78, 71, 13, 10, 26, 10]],
    ["image/webp", [82, 73, 70, 70, 16, 0, 0, 0, 87, 69, 66, 80]],
  ]) {
    const file = new File([Uint8Array.from(bytes)], "photo");
    checkPhotoFile(file);
    const detected = await photoForDecoding(file);
    assert.equal(detected.type, mime);
    assert.equal(detected.size, file.size);
  }
  for (const type of ["", "application/octet-stream", "image/svg+xml"]) {
    await assert.rejects(photoForDecoding(new File(["<svg/>"], "fake.jpg", { type })), /JPG/);
  }
  await assert.rejects(photoForDecoding(new File(["RIFF1234WAVE"], "song.webp")), /JPG/);
  await assert.rejects(photoForDecoding({ size: 25 * 1024 * 1024 + 1, type: "" }), /25 МБ/);
});

test("publishing waits for converted files; separate large fields never share a PATCH", async () => {
  reset();
  const versions = [nextVersion, "2026-05-01T10:00:02.000Z"];
  const calls = [];
  globalThis.fetch = async (_, options) => {
    calls.push(JSON.parse(options.body));
    return Response.json({ id: base.siteId, draftVersion: versions[calls.length - 1] });
  };
  const stop = save.watchEditorSaves(() => {});
  const photo = Promise.withResolvers();
  try {
    const coverSave = registerMedia(base.siteId, () => photo.promise, store.getState().setHeroImageDesktop);
    const pending = save.editorHasUnsavedChanges();
    const songSave = registerMedia(base.siteId, async () => "audio", value => store.getState().setCustomMusic(value, "song"));
    const publish = save.persistSiteExtras();
    photo.resolve("photo");
    const [, , acknowledged] = await Promise.all([coverSave, songSave, publish]);
    assert.equal(pending, true);
    assert.equal(acknowledged, versions[1]);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].heroImageDesktop, "photo");
    assert.equal("customMusicDataUrl" in calls[0], false);
    assert.equal(calls[1].customMusicDataUrl, "audio");
    assert.equal("heroImageDesktop" in calls[1], false);
    assert.equal(save.editorHasUnsavedChanges(), false);
  } finally { stop(); }
});

test("a broken photo does not discard an already queued song or silently allow publication", async () => {
  reset();
  const photo = Promise.withResolvers();
  const calls = [];
  globalThis.fetch = async (_, options) => {
    calls.push(JSON.parse(options.body));
    return Response.json({ id: base.siteId, draftVersion: nextVersion });
  };
  const stop = save.watchEditorSaves(() => {});
  try {
    const cover = registerMedia(base.siteId, () => photo.promise, store.getState().setHeroImageDesktop);
    const song = registerMedia(base.siteId, async () => "audio", value => store.getState().setCustomMusic(value, "song"));
    const publish = save.persistSiteExtras();
    photo.reject(new Error("broken photo"));
    const results = await Promise.allSettled([cover, song, publish]);
    assert.deepEqual(results.map(r => r.status), ["rejected", "fulfilled", "rejected"]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].customMusicDataUrl, "audio");
    assert.equal(store.getState().heroImageDesktop, null);
    assert.equal(await save.persistSiteExtras(), nextVersion);
  } finally { stop(); }
});

test("failed decoding blocks a waiting publish, but does not block the next edit", async () => {
  reset();
  const stop = save.watchEditorSaves(() => {});
  const photo = Promise.withResolvers();
  try {
    const pending = registerMedia(base.siteId, () => photo.promise, store.getState().setHeroImageDesktop);
    const publish = save.persistSiteExtras();
    photo.reject(new Error("conversion failed"));
    await Promise.all([assert.rejects(pending, /conversion failed/), assert.rejects(publish, /conversion failed/)]);
    assert.equal(store.getState().heroImageDesktop, null);
    store.getState().setNames("Мира", "Пётр");
    assert.equal((await flush()).partnerOneName, "Мира");
  } finally { stop(); }
});

test("a stale file conversion cannot write into a fresh editor session for the same project", async () => {
  reset();
  const first = save.watchEditorSaves(() => {});
  const photo = Promise.withResolvers();
  const pending = registerMedia(base.siteId, () => photo.promise, store.getState().setHeroImageDesktop);
  first();
  reset();
  const second = save.watchEditorSaves(() => {});
  try {
    photo.resolve("stale-photo");
    await Promise.allSettled([pending]);
    assert.equal(store.getState().heroImageDesktop, null);
    assert.equal(save.editorHasUnsavedChanges(), false);
  } finally { second(); }
});

test("an unsuccessful request never appears saved; explicit retry works", async () => {
  reset();
  const statuses = [];
  const stop = save.watchEditorSaves((status) => statuses.push(status.phase));
  try {
    store.getState().toggleModule("RSVP");
    globalThis.fetch = async () => new Response(null, { status: 503 });
    await assert.rejects(save.persistSiteExtras());
    assert.equal(statuses.at(-1), "error");
    globalThis.fetch = async () => Response.json({ id: base.siteId, draftVersion: nextVersion });
    await save.persistSiteExtras();
    assert.equal(statuses.at(-1), "saved");
  } finally { stop(); }
});

test("the 3 MB MP3 boundary fits a real content PATCH, larger replacements are rejected without overwriting the track", async () => {
  reset();
  const uri = (size) => "data:audio/mpeg;base64," + Buffer.alloc(size).toString("base64");
  store.getState().setCurrentTheme("EDITORIAL");
  const saved = { updatedAt: new Date(version), customContent: "{}" };
  globalThis.__editorDB = {
    crewTiming: { findMany: async () => [] },
    weddingData: {
      findUnique: async () => ({...saved,weddingSite:{theme:"EDITORIAL",status:"DRAFT"}}),
      updateMany: async ({ data }) => { Object.assign(saved, data); return { count: 1 }; },
    },
    weddingSite: { update: async () => ({ id: base.siteId, modules: [] }) },
    siteModule: { createMany: async () => ({ count: 0 }) },
  };
  store.getState().setCustomMusic(uri(3_000_000), "Вальс.mp3");
  const body = await flush();
  assert.ok(Buffer.byteLength(JSON.stringify(body)) < 4_500_000);
  const response = await patch(body);
  assert.equal(response.status, 200);
  const { draftVersion } = await response.json();
  const rejected = await patch({
    ...body, draftVersion, customMusicDataUrl: uri(3_000_001), customMusicName: "Слишком длинная.mp3",
  });
  assert.equal(rejected.status, 400);
  assert.equal((await rejected.json()).field, "customMusicDataUrl");
  assert.equal(parseSiteExtras(saved.customContent).customMusicName, "Вальс.mp3");
});

test("a text edit keeps legacy oversize music in the draft but out of the request", async () => {
  reset();
  store.getState().setCustomMusic("data:audio/mpeg;base64," + "A".repeat(4_800_000), "Песня.mp3");
  const stop = save.watchEditorSaves(() => {});
  try {
    store.getState().setNames("Ирина", "Георгий");
    const body = await flush();
    assert.equal("customMusicDataUrl" in body, false);
    assert.equal(body.customMusicName, "Песня.mp3");
    assert.equal(store.getState().customMusicDataUrl.length, 4_800_023);
  } finally { stop(); }
});

test("editing ceremony in the programme updates the countdown but ordinary events do not", () => {
  reset();
  const initial = store.getState();
  const other = initial.timelineEvents.find(event => event.id !== "ceremony");
  assert.ok(other);
  initial.setProgramEventTime(other.id, "15:30");
  assert.equal(store.getState().ceremonyTime, initial.ceremonyTime);
  initial.setProgramEventTime("ceremony", "");
  assert.equal(store.getState().ceremonyTime, initial.ceremonyTime);
  initial.setProgramEventTime("ceremony", "16:35");
  const content = save.editorContent(store.getState());
  assert.equal(content.ceremonyTime, "16:35");
  assert.equal(content.timelineEvents.find(event => event.id === "ceremony").time, "16:35");
});
