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
  ["next/server", "export const NextResponse=Response"],
  ["@/lib/auth/session", "export const getCurrentUser=async()=>({id:'owner'}), isSiteOwnerOrAdmin=async()=>true"],
  ["@/lib/prisma", "export const prisma={ $transaction:cb=>cb(globalThis.__editorDB) }"],
  ["@/features/wedding/server/publication", "export const preserveLegacyPublication=async()=>{}"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) {
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(s)) };
    }
    if (s.startsWith("@/")) return { shortCircuit: true, url: new URL(s.slice(2) + ".ts", root).href };
    return next(s, context);
  },
});
const { useWeddingStore: store } = await import("@/features/constructor/model/wedding-store");
const { parseSiteExtras } = await import("@/features/constructor/lib/site-extras");
const save = await import("@/features/constructor/lib/persist-site-extras");
const { PATCH } = await import("../src/app/api/wedding-sites/[siteId]/content/route.ts");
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
  state.updateTimelineEvent(state.timelineEvents[0].id, "title", "У входа в парк");
  state.reorderBlocks("DRESS_CODE", "TIMELINE");
  store.setState({ hiddenBlocks: ["FAQ", "WELCOME"] });
  const body = await flush();
  assert.equal(body.partnerOneName, "Ирина");
  assert.equal(body.partnerTwoName, "Николай");
  assert.equal(body.weddingDate, "2028-02-29");
  assert.equal(body.currentTheme, "EDITORIAL");
  assert.equal(body.timelineEvents[0].title, "У входа в парк");
  assert.equal(body.moduleVisibility.MAP, false);
  assert.deepEqual(body.hiddenBlocks, ["FAQ", "WELCOME"]);
  assert.deepEqual(body.blockOrder, store.getState().blockOrder);
  for (const key of ["guests", "telegramProfile", "premiumFeatures", "status", "isPremium"]) {
    assert.equal(key in body, false);
  }
  assert.equal(body.draftVersion, version);
});

test("server validation rejects impossible dates, times and repeated blocks before a write", async () => {
  reset();
  const body = await flush();
  for (const invalid of [
    { weddingDate: "2027-02-29" },
    { ceremonyTime: "28:13" },
    { partnerOneName: "   " },
    { blockOrder: Array(body.blockOrder.length).fill("MAP") },
    { timelineEvents: [{ id: "a", time: "09:00", title: "Test" }, { id: "a", time: "10:00", title: "Other" }] },
  ]) assert.equal((await patch({ ...body, ...invalid })).status, 400);
});


test("server saves the existing model, keeps a hidden section, adds missing transfer and rejects stale versions", async () => {
  reset();
  const state = store.getState();
  state.setNames("Ирина", "Николай");
  state.setWeddingDate("2028-02-29");
  state.setCurrentTheme("EDITORIAL");
  state.toggleModule("MAP");
  state.toggleModule("TRANSFER");
  state.toggleExtraBlock("FAQ");
  state.updateTimelineEvent(state.timelineEvents[0].id, "title", "У входа в парк");
  const body = await flush();
  const modules = [{ type: "MAP", isEnabled: true, sortOrder: 6 }, { type: "HERO", isEnabled: true, sortOrder: 0 }];
  const saved = { updatedAt: new Date(version), customContent: '{"quizFeatures":{"new":true}}' };
  let theme;
  globalThis.__editorDB = {
    weddingData: {
      findUnique: async () => saved,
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
  assert.equal(saved.weddingDate.toISOString().slice(0, 10), "2028-02-29");
  assert.equal(JSON.parse(saved.timeline)[0].title, "У входа в парк");
  assert.deepEqual(parseSiteExtras(saved.customContent).hiddenBlocks, ["FAQ"]);
  assert.equal(JSON.parse(saved.customContent).quizFeatures.new, true);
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
