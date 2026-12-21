// VOWLY_TEST_PG_BIN=/path/to/postgresql/bin node --test tests/admin-visual-editor.test.mjs
// Real page, routes and Prisma, synthetic records only. Never use an inherited database URL.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import ts from "typescript";
import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const pg = process.env.VOWLY_TEST_PG_BIN;
const root = new URL("../", import.meta.url);
const pageUrl = new URL("src/app/admin/visual-editor/page.tsx", root).href;
const stubs = new Map([
  ["@/lib/auth/admin-session", "export const getCurrentAdmin=async()=>({id:'admin-test',role:'ADMIN'})"],
  ["@/lib/prisma", "export const prisma=globalThis.__visualEditorDb"],
  ["@/features/admin/ui/visual-editor-client", "export const VisualEditorClient='editor'"],
  ["@/features/admin/ui/directory-tools", "export const DirectoryReturn='directory-return'"],
  ["@/features/admin/ui/admin-workspace", "export const AdminWorkspace='workspace', WorkspaceHeading='heading'"],
  ["@/features/admin/ui/workspace.module.css", "export default {}"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL("src/" + name.slice(2) + ".ts", root).href };
    if (["next/server", "next/link", "next/navigation"].includes(name)) return next(name + ".js", context);
    return next(name, context);
  },
  load(url, context, next) {
    if (url !== pageUrl) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: "page.tsx", compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

test("admin editor targets the requested project and shares the owner's draft revision", {
  skip: !pg && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = globalThis.__visualEditorDb = isolatedDatabase(t);
  const { default: page } = await import(pageUrl);
  const { PATCH } = await import("../src/app/api/admin/visual-editor/[siteId]/route.ts");
  const open = async siteId => {
    const tree = await page({ searchParams: Promise.resolve({ siteId }) });
    assert.equal(tree.type, "workspace");
    return tree.props.children.find(child => child.type === "editor")?.props;
  };
  const patch = (siteId, data) => PATCH(new Request("https://example.test/visual-editor", {
    method: "PATCH", body: JSON.stringify(data),
  }), { params: Promise.resolve({ siteId }) });
  const owner = await db.user.create({ data: {} });
  const create = id => db.weddingSite.create({
    data: {
      id, userId: owner.id, slug: id, status: "PUBLISHED", theme: "BOTANICAL",
      data: { create: {
        partnerOneName: "Алиса", partnerTwoName: "Артём", weddingDate: new Date("2031-02-01"),
        ceremonyTime: "17:00", venueAddress: "Прежний адрес", mapLatitude: 55, mapLongitude: 37,
        timeline: JSON.stringify([{ id: "ceremony", time: "17:00", title: "Начало", extra: 1 }]),
        customContent: JSON.stringify({ transferTime: "15:00", quizFeatures: { flag: true }, futureField: 17 }),
      } },
      modules: { create: [
        { type: "HERO", isEnabled: true, sortOrder: 50 },
        { type: "MAP", isEnabled: true, sortOrder: 4, settings: "keep me" },
      ] },
    },
    include: { data: true, modules: true },
  });
  const read = id => db.weddingSite.findUniqueOrThrow({ where: { id }, include: { data: true, modules: true } });
  await create("old");
  await db.weddingSite.createMany({ data: Array.from({ length: 100 }, (_, i) => ({
    userId: owner.id, slug: "filler-" + i, updatedAt: new Date("2099-01-01"),
  })) });
  await create("latest");
  await db.weddingSite.update({ where: { id: "latest" }, data: { updatedAt: new Date("2100-01-01") } });
  await t.test("a stale or ambiguous URL never opens a different project", async () => {
    assert.equal((await open()).selectedSite.id, "latest");
    for (const id of ["unknown", "", ["old", "other"]]) {
      await assert.rejects(() => open(id), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
    }
    const props = await open("old");
    assert.equal(props.selectedSite.id, "old");
    assert.equal(props.sites.filter(site => site.id === "old").length, 1);
    assert.equal(props.selectedSite.draftVersion, (await read("old")).data.updatedAt.toISOString());
  });

  const base = {
    partnerOneName: "Анна", partnerTwoName: "Артём", ceremonyTime: "18:00", venueName: "Ресторан",
    venueAddress: "Новый адрес", invitationText: "Приглашаем", countdownTitle: "Осталось",
    transferDescription: "", transferTime: "15:00", transferMeetingPoint: "", wishlistText: "",
    noFlowersEnabled: false, noFlowersText: "", postWeddingThankYouText: "", postWeddingPhotoUrl: "",
    coordinatorName: "", coordinatorRole: "", coordinatorPhone: "", fontCode: "MARCK", cardStyle: "PLAIN",
    designThemeId: null,
    blockOrder: ["COUNTDOWN", "TIMELINE", "DRESS_CODE", "MAP", "TRANSFER", "WISHLIST", "COORDINATOR", "FAQ", "RSVP"],
    moduleVisibility: { RSVP: true, DRESS_CODE: false, TIMELINE: false, TRANSFER: false, MAP: false, COUNTDOWN: false },
  };
  await t.test("missing revision, duplicate blocks and invalid times are rejected before writes", async () => {
    const site = await create("invalid");
    const versioned = { ...base, draftVersion: site.data.updatedAt.toISOString() };
    for (const body of [base, { ...versioned, blockOrder: Array(9).fill("MAP") },
      { ...versioned, ceremonyTime: "" }, { ...versioned, transferTime: "26:40" }]) {
      assert.equal((await patch(site.id, body)).status, 400);
    }
    assert.equal((await read(site.id)).data.partnerOneName, "Алиса");
  });
  await t.test("Admin edits move the greeting and gallery and preserve their positions through legacy saves", async () => {
    const site = await create("story");
    const initial = await open(site.id);
    assert.deepEqual(initial.selectedSite.blockOrder, ["WELCOME", "GALLERY", ...base.blockOrder]);
    assert.deepEqual(initial.allBlocks, initial.selectedSite.blockOrder);
    const order = [...base.blockOrder, "GALLERY", "WELCOME"];
    const body = { ...base, blockOrder:order, draftVersion:initial.selectedSite.draftVersion };
    assert.equal((await patch(site.id, { ...body, blockOrder:order.slice(1) })).status,400);
    const first = await patch(site.id,body);
    assert.equal(first.status,200);
    assert.deepEqual((await open(site.id)).selectedSite.blockOrder,order);
    const old = await patch(site.id,{ ...base, draftVersion:(await first.json()).draftVersion });
    assert.equal(old.status,200);
    assert.deepEqual(JSON.parse((await read(site.id)).data.customContent).blockOrder,order);
  });
  await t.test("a stale admin form cannot overwrite later owner edits, including modules", async () => {
    const site = await create("stale");
    await db.weddingData.update({ where: { weddingSiteId: site.id }, data: {
      updatedAt: new Date(site.data.updatedAt.getTime() + 1), partnerOneName: "Ирина",
    } });
    const response = await patch(site.id, { ...base, draftVersion: site.data.updatedAt.toISOString() });
    assert.equal(response.status, 412);
    const after = await read(site.id);
    assert.equal(after.data.partnerOneName, "Ирина");
    assert.equal(after.modules.find(m => m.type === "MAP").isEnabled, true);
  });
  await t.test("only one of two concurrent changes wins; its version enables a second save", async () => {
    const site = await create("parallel");
    const body = { ...base, draftVersion: site.data.updatedAt.toISOString() };
    const results = await Promise.all(["Аня", "Оля"].map(partnerOneName => patch(site.id, { ...body, partnerOneName })));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 412]);
    const { draftVersion } = await results.find(r => r.ok).json();
    assert.equal(draftVersion, (await read(site.id)).data.updatedAt.toISOString());
    const second = await patch(site.id, { ...base, transferTime: "", draftVersion });
    assert.equal(second.status, 200);
    assert.ok((await second.json()).draftVersion > draftVersion);
  });
  await t.test("an admin edit preserves the live page, unknown JSON, module IDs, positions and settings", async () => {
    const site = await create("preserve");
    const response = await patch(site.id, { ...base, draftVersion: site.data.updatedAt.toISOString() });
    assert.equal(response.status, 200);
    const after = await read(site.id);
    const extra = JSON.parse(after.data.customContent);
    assert.equal(extra.futureField, 17);
    assert.deepEqual(extra.quizFeatures, { flag: true });
    assert.equal(extra.invitationText, "Приглашаем");
    assert.equal(after.publishedSnapshot.invitation.partnerOneName, "Алиса");
    assert.equal(after.data.partnerOneName, "Анна");
    assert.deepEqual(JSON.parse(after.data.timeline), [{ id: "ceremony", time: "18:00", title: "Начало", extra: 1 }]);
    assert.equal(after.data.mapLatitude, null);
    assert.equal(after.data.mapLongitude, null);
    const map = after.modules.find(m => m.type === "MAP");
    assert.equal(map.id, site.modules.find(m => m.type === "MAP").id);
    assert.equal(map.settings, "keep me");
    assert.equal(map.sortOrder, 4);
    assert.equal(map.isEnabled, false);
    assert.equal(after.modules.find(m => m.type === "RSVP").sortOrder, 51);
    assert.equal(after.modules.length, 3);
  });
  await t.test("unchanged address keeps GPS; an independently scheduled ceremony is not moved", async () => {
    const site = await create("independent");
    const timeline = JSON.stringify([{ id: "ceremony", time: "16:35", title: "Свой график" }]);
    const prior = await db.weddingData.update({ where: { weddingSiteId: site.id }, data: { timeline } });
    const response = await patch(site.id, { ...base, venueAddress: prior.venueAddress,
      transferTime: "", draftVersion: prior.updatedAt.toISOString() });
    assert.equal(response.status, 200);
    const after = await read(site.id);
    assert.equal(after.data.timeline, timeline);
    assert.equal(after.data.mapLatitude, 55);
    assert.equal(after.data.mapLongitude, 37);
    assert.equal(JSON.parse(after.data.customContent).transferTime, "");
  });
  await t.test("a damaged document is not replaced with editor defaults", async () => {
    const site = await create("damaged");
    const prior = await db.weddingData.update({ where: { weddingSiteId: site.id }, data: { customContent: "{bad" } });
    const response = await patch(site.id, { ...base, draftVersion: prior.updatedAt.toISOString() });
    assert.equal(response.status, 422);
    assert.equal((await read(site.id)).data.customContent, "{bad");
  });
});
