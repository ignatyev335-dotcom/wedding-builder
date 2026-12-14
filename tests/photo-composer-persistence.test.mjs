import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Exercise both handlers, editor state, the draft mapper and guest projection
// against a single isolated row. No session cookies, network or real guests.
const stubs = new Map([
  ["next/server", "export const NextResponse=Response"],
  ["@/lib/auth/session", "export const getCurrentUser=async()=>({id:'owner'}), isSiteOwnerOrAdmin=async()=>true, setSessionCookie=()=>{};"],
  ["@/lib/prisma", "export const prisma=globalThis.__studioDb;"],
  ["@/features/notifications/server/send-wedding-welcome-email", "export const sendWeddingWelcomeEmail=()=>{throw Error('No email expected')};"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(s)) };
    if (s.startsWith("@/")) return { shortCircuit: true, url: new URL("../src/" + s.slice(2) + ".ts", import.meta.url).href };
    if (s === "./creation-limit") return next(s + ".ts", context);
    return next(s, context);
  },
});
let row;
const db = globalThis.__studioDb = {
  $transaction: fn => fn(db),
  platformContent: { findUnique: async () => null },
  weddingSite: {
    create: async ({ data }) => row = {
      ...data, id: "site", status: "DRAFT", modules: data.modules.create, musicTrackId: null, guests: [], crewTimings: [],
      data: { ...data.data.create, mapLatitude: null, mapLongitude: null, updatedAt: new Date("2031-02-01T00:00:00Z") },
    },
    findUnique: async () => row,
    findFirst: async () => null,
    update: async ({ data }) => {
      Object.assign(row, data, { crewTimings: [] });
      return row;
    },
  },
  weddingData: {
    findUnique: async () => row.data,
    updateMany: async ({ data }) => {
      Object.assign(row.data, data);
      return { count: 1 };
    },
  },
};
const { POST } = await import("@/app/api/wedding-sites/route");
const { PATCH } = await import("@/app/api/wedding-sites/[siteId]/content/route");
const { getWeddingBuilderData } = await import("@/features/constructor/server/get-wedding-builder-data");
const { defaultPhotoComposer } = await import("@/features/constructor/lib/photo-composer");
const { useWeddingStore: store } = await import("@/features/constructor/model/wedding-store");
const { editorContent } = await import("@/features/constructor/lib/persist-site-extras");
const { readPreviewInvitation } = await import("@/features/wedding/server/publication");
const { publishedView } = await import("@/features/wedding/server/publication-policy");

const composer = {
  palette: "OLIVE", caption: "PAPER", overlay: "DEEP", textMode: "CUSTOM", customText: "Наш день\nв июле",
  mobile: { x: 0.1, y: 1 }, desktop: { x: 0.8, y: 0 },
};
async function create(theme = "EDITORIAL", templateStyle = "photo-studio", extra = {}) {
  const response = await POST(new Request("https://example.test/api/wedding-sites", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      partnerOneName: "Лев", partnerTwoName: "Рита", weddingDate: "2031-07-07", ceremonyTime: "16:00",
      modules: [], acceptedTerms: true, theme, templateStyle, ...extra,
    }),
  }));
  assert.equal(response.status, 201);
  return getWeddingBuilderData(row.id);
}
function save(content) {
  return PATCH(new Request("https://example.test/api/wedding-sites/site/content", {
    method: "PATCH", body: JSON.stringify({ draftVersion: row.data.updatedAt.toISOString(), ...content }),
  }), { params: Promise.resolve({ siteId: row.id }) });
}

test("only explicit photo studio creations seed the composer; changing projects clears stale editor state", async () => {
  const draft = await create();
  assert.deepEqual(draft.photoComposer, defaultPhotoComposer);
  store.getState().initialize(draft);
  for (const [theme, style] of [["EDITORIAL", "in-frame"], ["CITRUS", "photo-studio"]]) {
    const other = await create(theme, style);
    const { photoComposer, ...legacyDraft } = other;
    assert.equal(photoComposer, undefined);
    store.getState().initialize(legacyDraft);
    assert.equal(store.getState().photoComposer, undefined);
    assert.equal((await readPreviewInvitation(row.id)).photoComposer, undefined);
  }
});

test("landing trial palette and cover font travel only to new photo studio projects", async () => {
  const trial = { photoPalette: "BLUE", coverFont: "MARCK" };
  const draft = await create("EDITORIAL", "photo-studio", trial);
  assert.deepEqual(draft.photoComposer, { ...defaultPhotoComposer, palette: "BLUE" });
  assert.equal(draft.coverFont, "MARCK");
  const other = await create("EDITORIAL", "in-frame", trial);
  assert.equal(other.photoComposer, undefined);
  assert.equal(other.coverFont, null);
});

test("photo settings round-trip independently, survive omitted patches and never leak to unrelated themes", async () => {
  store.getState().initialize(await create());
  store.getState().setPhotoComposer(composer);
  const content = editorContent(store.getState());
  assert.deepEqual(content.photoComposer, composer);
  const saved = await save(content);
  assert.equal(saved.status, 200, await saved.text());
  assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, composer);
  assert.equal(JSON.parse(row.data.customContent).quizFeatures.privateWedding, false);
  const invitation = await readPreviewInvitation(row.id);
  const snapshot = { version: 1, invitation: JSON.parse(JSON.stringify(invitation)) };
  assert.deepEqual(publishedView(snapshot).photoComposer, composer);
  const switched = { ...content, currentTheme: "FOLK" };
  delete switched.photoComposer;
  assert.equal((await save(switched)).status, 200);
  assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, composer);
  assert.equal((await readPreviewInvitation(row.id)).photoComposer, undefined);
  assert.equal((await save({ ...content, photoComposer: null })).status, 200);
  assert.equal((await getWeddingBuilderData(row.id)).photoComposer, undefined);
  assert.deepEqual(publishedView(snapshot).photoComposer, composer);
});

test("untrusted positions fail on write, damaged extras fall back, hidden text and editor-only properties stay private", async () => {
  const content = editorContent(await create());
  const invalid = { ...composer, mobile: { x: 1.01, y: 0.9 } };
  const failed = await save({ ...content, photoComposer: invalid });
  assert.equal(failed.status, 400);
  assert.equal((await failed.json()).field, "photoComposer");
  for (const textMode of ["NAMES", "DETAILS", "HIDDEN"]) {
    const edit = { ...composer, textMode, draftToken: "private", mobile: { ...composer.mobile, extra: "private" } };
    row.data.customContent = JSON.stringify({ photoComposer: edit });
    assert.equal((await getWeddingBuilderData(row.id)).photoComposer.customText, composer.customText);
    const invitation = await readPreviewInvitation(row.id);
    const expected = { ...composer, textMode, customText: "" };
    assert.deepEqual(invitation.photoComposer, expected);
    assert.deepEqual(publishedView({ version: 1, invitation: { ...invitation, photoComposer: edit } }).photoComposer, expected);
    assert.equal(publishedView({ version: 1, invitation: { ...invitation, photoComposer: invalid } }).photoComposer, undefined);
  }
  row.data.customContent = JSON.stringify({ photoComposer: invalid, invitationText: "Старый текст" });
  const draft = await getWeddingBuilderData(row.id);
  assert.equal(draft.photoComposer, undefined);
  assert.equal(draft.invitationText, "Старый текст");
});

test("autosave preserves unfamiliar settings on unrelated edits and serializes an explicit reset", async (t) => {
  const { watchEditorSaves, persistSiteExtras } = await import("@/features/constructor/lib/persist-site-extras");
  await create();
  const unknown = { ...composer, caption: "FUTURE" };
  row.data.customContent = JSON.stringify({ photoComposer: unknown });
  store.getState().initialize(await getWeddingBuilderData(row.id));
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_url, { body }) => {
    const patch = JSON.parse(body);
    requests.push(patch);
    return save(patch);
  });
  const unsubscribe = watchEditorSaves(() => {});
  t.after(unsubscribe);
  store.getState().setNames("Мира", "Пётр");
  await persistSiteExtras();
  assert.equal("photoComposer" in requests[0], false);
  assert.deepEqual(JSON.parse(row.data.customContent).photoComposer, unknown);
  store.getState().setPhotoComposer(composer);
  await persistSiteExtras();
  assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, composer);
  store.getState().setPhotoComposer();
  await persistSiteExtras();
  assert.equal(requests[2].photoComposer, null);
  assert.equal("photoComposer" in JSON.parse(row.data.customContent), false);
});
