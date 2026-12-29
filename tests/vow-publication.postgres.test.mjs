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
    export const isSiteOwnerOrAdmin = async (user, id) => user.role === "ADMIN" || !!await globalThis.__vowDb.weddingSite.findFirst({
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

  const letter = "Только для двоих.\nОбнимаем!";
  const { guest } = await call(guests, "POST", site, {
    isCouple: true, name: "Иван", partnerName: "Ева", salutation: "Дорогие друзья!", personalLetter: letter,
  }, 201);
  assert.equal(guest.personalLetter, letter);
  assert.equal(guest.salutation, "Дорогие друзья!");
  assert.equal(guest.message, undefined);
  const url = new URL(guest.invitationUrl);
  assert.equal(url.pathname, "/wedding/" + slug);
  const link = { magicToken: url.searchParams.get("guest") };
  const read = async () => (await call(personal, "GET", link)).answers;
  const revision = (await read()).revision;
  const pair = { status: "ACCEPTED", attendanceChoice: "PARTNER", revision, partnerFoodPreference: "Рыба" };
  await call(personal, "PATCH", link, pair, 400);
  assert.equal((await read()).status, "PENDING");
  const answers = { questionTitles: { dessert: title }, customAnswers: { dessert: "Мусс" } };
  const receipt = await call(personal, "PATCH", link, { ...pair, ...answers, personalLetter: "Подмена" });
  assert.equal(receipt.guest.personalLetter, undefined);
  assert.doesNotMatch(JSON.stringify(await call(personal, "GET", link)), /Только для двоих|guest-letter|personalLetter/);
  const saved = await read();
  assert.equal(saved.attendanceChoice, "PARTNER");
  assert.equal(saved.foodPreference, null);
  assert.equal(saved.partnerFoodPreference, "Рыба");
  assert.deepEqual(saved.customAnswers, answers.customAnswers);
  await call(personal, "PATCH", link, { revision: saved.revision, status: "DECLINED", attendanceChoice: "NONE" });
  assert.equal((await read()).partnerFoodPreference, null);

  const shared = { ...answers, name: "Ольга", status: "ACCEPTED", requestId: randomUUID() };
  const { guest: single } = await call(common, "POST", { slug }, shared, 201);
  await call(common, "POST", { slug }, shared);
  assert.equal(await db.guest.count({ where: site }), 2);
  await t.test("only the owner can write a letter, without changing guest links, legacy messages or replies", async () => {
    const list = () => call(guests, "GET", site);
    const patch = (person, changes, status) => call(guests, "PATCH", site, { guestId: person.id, ...changes }, status);
    assert.equal((await list()).canManageLetters, true);
    assert.equal((await list()).guests.find(item => item.id === guest.id).personalLetter, letter);
    assert.equal((await patch(guest, { tags: ["FAMILY"] })).guest.personalLetter, letter);
    const updated = (await patch(guest, { personalLetter: "  До встречи в мае!  ", salutation: "Друзья!" })).guest;
    assert.equal(updated.personalLetter, "До встречи в мае!");
    assert.equal(updated.salutation, "Друзья!");
    assert.equal(updated.invitationUrl, guest.invitationUrl);
    assert.equal(updated.attendanceChoice, "NONE");
    const legacy = '{"message":"Исторический текст"}';
    await db.guest.update({ where: { id: single.id }, data: { message: legacy } });
    const older = () => db.guest.findUniqueOrThrow({ where: { id: single.id } });
    assert.equal((await list()).guests.find(item => item.id === single.id).personalLetter, null);
    await patch(single, { personalLetter: "я".repeat(1001) }, 400);
    await call(guests, "POST", site, { name: "Ольга", personalLetter: 1 }, 400);
    assert.equal((await older()).message, legacy);
    const note = "Для одного гостя";
    await patch(single, { personalLetter: "я".repeat(1000) });
    const changed = await patch(single, { personalLetter: note });
    assert.equal(changed.guest.personalLetter, note);
    assert.doesNotMatch(JSON.stringify(changed), /Исторический текст/);
    const csv = await import("@/app/api/wedding-sites/[siteId]/guests/export/route");
    const file = await csv.GET(new Request("https://example.test/"), { params: Promise.resolve(site) });
    const noLetters = /До встречи в мае|Для одного гостя|Исторический текст|guest-letter|personalLetter/;
    assert.doesNotMatch(await file.text(), noLetters);
    assert.doesNotMatch(JSON.stringify(await draft()), noLetters);
    assert.doesNotMatch(JSON.stringify(await live()), noLetters);

    const another = await db.weddingSite.create({ data: { slug: "vow-other", userId: owner.id } });
    await call(guests, "PATCH", { siteId: another.id }, { guestId: guest.id, personalLetter: "Подмена" }, 404);
    const stranger = await db.user.create({ data: {} });
    for (const id of [null, stranger.id]) {
      globalThis.__vowOwnerId = id;
      await call(guests, "GET", site, undefined, 403);
      await patch(guest, { personalLetter: null }, 403);
      await call(guests, "POST", site, { name: "Иван", personalLetter: "Чужое" }, 403);
    }
    globalThis.__vowOwnerId = (await db.user.create({ data: { role: "ADMIN" } })).id;
    assert.equal((await list()).canManageLetters, false);
    assert.doesNotMatch(JSON.stringify(await list()), noLetters);
    await patch(single, { personalLetter: null }, 403);
    await patch(guest, { personalLetter: "Подмена" }, 403);
    await call(guests, "POST", site, { guests: [{ name: "Лев" }, { name: "Вера", personalLetter: note }] }, 403);
    const adminEdit = await patch(single, { personalLetter: null, tags: ["FRIENDS"] });
    assert.deepEqual(adminEdit.guest.tags, ["FRIENDS"]);
    assert.doesNotMatch(JSON.stringify(adminEdit), noLetters);

    globalThis.__vowOwnerId = owner.id;
    assert.equal((await list()).guests.find(item => item.id === single.id).personalLetter, note);
    assert.equal((await patch(single, { personalLetter: null })).guest.personalLetter, null);
    assert.equal((await older()).message, legacy);
    assert.equal((await patch(guest, { personalLetter: "   " })).guest.personalLetter, null);
    assert.equal((await db.guest.findUniqueOrThrow({ where: { id: guest.id } })).message, null);
  });
  await edit({ moduleVisibility: { ...first.moduleVisibility, RSVP: false } });
  await call(personal, "GET", link, undefined, 403);
  await call(common, "POST", { slug }, { ...shared, requestId: randomUUID() }, 403);
  assert.equal(await db.guest.count({ where: site }), 2);
  assert.doesNotMatch(JSON.stringify(await live()), /Иван|Ольга|Мусс|Кто из вас будет|десерт/);
});
