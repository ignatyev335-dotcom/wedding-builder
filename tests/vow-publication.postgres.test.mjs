// Exercise the same creation, save, publication and RSVP handlers as the live site.
// Only the session, Next request lifecycle and outbound delivery are isolated.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";
import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const stubs = new Map([
  ["@/lib/auth/session", `
    export const setSessionCookie = (_, id) => { globalThis.__vowOwnerId = id };
    export const getCurrentUser = async () => globalThis.__vowOwnerId
      ? globalThis.__vowDb.user.findUniqueOrThrow({where:{id:globalThis.__vowOwnerId}}) : null;
    export const isSiteOwnerOrAdmin = async (user, id) => !!await globalThis.__vowDb.weddingSite.findFirst({
      where: {id, userId:user.id}, select: {id:true},
    });`],
  ["@/lib/prisma", "export const prisma = globalThis.__vowDb"],
  ["next/server", "export const NextResponse = Response, after = () => {}"],
  ["next/headers", "export const cookies = async () => new Map()"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(s)) };
    if (s.startsWith("@/")) return { shortCircuit: true, url: new URL("../src/" + s.slice(2) + ".ts", import.meta.url).href };
    if (s === "./creation-limit") return { shortCircuit: true, url: new URL(s + ".ts", context.parentURL).href };
    return next(s, context);
  },
});

test("VOW creation, live cover edits and replies through both shared and personal links", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = globalThis.__vowDb = isolatedDatabase(t);
  const create = await import("@/app/api/wedding-sites/route");
  const save = await import("@/app/api/wedding-sites/[siteId]/content/route");
  const publish = await import("@/app/api/wedding-sites/[siteId]/route");
  const guests = await import("@/app/api/wedding-sites/[siteId]/guests/route");
  const common = await import("@/app/api/wedding/[slug]/rsvp/route");
  const personal = await import("@/app/api/guests/[magicToken]/route");
  const { getWeddingBuilderData } = await import("@/features/constructor/server/get-wedding-builder-data");
  const { editorContent } = await import("@/features/constructor/lib/persist-site-extras");
  const { readPublicationState, readPublishedInvitation } = await import("@/features/wedding/server/publication");
  const { vowOrder } = await import("@/invitations/presets");
  const { rendererFor } = await import("@/invitations/registry");
  const call = async (route, method, params, body, status = 200) => {
    const response = await route[method](new Request("https://example.test/api", {
      method, headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    }), { params: Promise.resolve(params) });
    const data = await response.json();
    assert.equal(response.status, status, data.error);
    return data;
  };

  const { id, slug } = await call(create, "POST", {}, {
    partnerOneName: "Лев", partnerTwoName: "Вера", weddingDate: "2031-02-01", ceremonyTime: "14:00",
    templateStyle: "do-vstrechi", theme: "EDITORIAL", modules: [], personalLinks: true, acceptedTerms: true,
  }, 201);
  const site = { siteId: id };
  const draft = () => getWeddingBuilderData(id);
  const live = async () => readPublishedInvitation(await db.weddingSite.findUniqueOrThrow({ where: { id } }));
  const edit = async (changes, status) => {
    const current = await draft();
    await call(save, "PATCH", site, { ...editorContent(current), draftVersion: current.draftVersion, ...changes }, status);
  };

  const first = await draft();
  assert.equal(first.photoComposer.edition, "VOW");
  assert.deepEqual(first.blockOrder, vowOrder);
  assert.equal(await live(), null);
  const vowLines = ["Первый дождь", "Первый поцелуй"];
  const title = "Что приготовить на десерт?";
  await edit({
    photoComposer: { ...first.photoComposer, vowLines },
    rsvpQuestionSettings: { ...first.rsvpQuestionSettings, food: true, labels: { couple: "Кто из вас будет?" } },
    customQuestions: [{ id: "dessert", type: "TEXT", required: true, title, options: [] }],
  });
  assert.deepEqual((await draft()).photoComposer.vowLines, vowLines);
  await call(publish, "PATCH", site, { draftVersion: (await draft()).draftVersion, status: "PUBLISHED" });
  const owner = await db.user.findUniqueOrThrow({ where: { id: globalThis.__vowOwnerId } });
  assert.equal((await readPublicationState(id, owner)).publicPath, "/wedding/" + slug);
  const plain = await live();
  assert.equal(rendererFor(plain), "vow");
  assert.equal(plain.photoComposer.vowLines, undefined);
  assert.doesNotMatch(JSON.stringify(plain), /invitations\/vow\/|Первый дождь/);
  const stripPhotos = ["/uploaded/second.jpg", "/uploaded/together.jpg"];
  await edit({ heroImageDesktop: "/uploaded/first.jpg", stripPhotos });
  const story = await live();
  assert.deepEqual(story.photoComposer.vowLines, vowLines);
  assert.deepEqual(story.stripPhotos, stripPhotos);
  assert.equal(story.rsvpQuestionSettings.labels.couple, "Кто из вас будет?");
  await edit({ heroImageDesktop: "/invitations/vow/bride.webp" }, 400);
  await edit({ stripPhotos: [stripPhotos[0]] });
  assert.equal((await live()).photoComposer.vowLines, undefined);
  assert.deepEqual((await draft()).photoComposer.vowLines, vowLines);

  const { guest } = await call(guests, "POST", site, { isCouple: true, name: "Иван", partnerName: "Ева" }, 201);
  const url = new URL(guest.invitationUrl);
  assert.equal(url.pathname, "/wedding/" + slug);
  const link = { magicToken: url.searchParams.get("guest") };
  const read = async () => (await call(personal, "GET", link)).answers;
  const revision = (await read()).revision;
  const pair = { status: "ACCEPTED", attendanceChoice: "PARTNER", revision, partnerFoodPreference: "Рыба" };
  await call(personal, "PATCH", link, pair, 400);
  assert.equal((await read()).status, "PENDING");
  const answers = { questionTitles: { dessert: title }, customAnswers: { dessert: "Мусс" } };
  await call(personal, "PATCH", link, { ...pair, ...answers });
  const saved = await read();
  assert.equal(saved.attendanceChoice, "PARTNER");
  assert.equal(saved.foodPreference, null);
  assert.equal(saved.partnerFoodPreference, "Рыба");
  assert.deepEqual(saved.customAnswers, answers.customAnswers);
  await call(personal, "PATCH", link, { revision: saved.revision, status: "DECLINED", attendanceChoice: "NONE" });
  assert.equal((await read()).partnerFoodPreference, null);

  const shared = { ...answers, name: "Ольга", status: "ACCEPTED", requestId: randomUUID() };
  await call(common, "POST", { slug }, shared, 201);
  await call(common, "POST", { slug }, shared);
  assert.equal(await db.guest.count({ where: site }), 2);
  await edit({ moduleVisibility: { ...first.moduleVisibility, RSVP: false } });
  await call(personal, "GET", link, undefined, 403);
  await call(common, "POST", { slug }, { ...shared, requestId: randomUUID() }, 403);
  assert.equal(await db.guest.count({ where: site }), 2);
  assert.doesNotMatch(JSON.stringify(await live()), /Иван|Ольга|Мусс|Кто из вас будет|десерт/);
});
