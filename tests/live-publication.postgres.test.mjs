// Real owner autosave + publication routes on a short-lived, loopback-only database.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const stubs = new Map([
  ["@/lib/auth/session", `export const getCurrentUser = async () => globalThis.__liveOwner,
    isSiteOwnerOrAdmin = async (user, id) => !!await globalThis.__liveDb.weddingSite.findFirst({
      where: { id, userId:user.id }, select: { id:true },
    })`],
  ["next/server", "export const NextResponse=Response, after=()=>{}"],
  ["@/lib/prisma", "export const prisma = globalThis.__liveDb"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(s)) };
    if (s.startsWith("@/")) return { shortCircuit: true, url: new URL("../src/" + s.slice(2) + ".ts", import.meta.url).href };
    return next(s, context);
  },
});

test("only successful saves to a live invitation automatically replace its guest snapshot", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = globalThis.__liveDb = isolatedDatabase(t);
  const owner = globalThis.__liveOwner = await db.user.create({ data: {} });
  const { PATCH: saveContent } = await import("@/app/api/wedding-sites/[siteId]/content/route");
  const { PATCH: changeStatus } = await import("@/app/api/wedding-sites/[siteId]/route");
  const { getWeddingBuilderData } = await import("@/features/constructor/server/get-wedding-builder-data");
  const { editorContent } = await import("@/features/constructor/lib/persist-site-extras");
  const { defaultPhotoComposer } = await import("@/features/constructor/lib/photo-composer");
  const { readPublicationState, readPublishedInvitation } = await import("@/features/wedding/server/publication");
  const photo = "/uploaded/portrait.jpg";
  const secret = "private-fixture";
  const create = (slug, props = {}) => db.weddingSite.create({ data: {
    slug, userId: owner.id, theme: "EDITORIAL", heroImageDesktop: photo,
    data: { create: {
      partnerOneName: "Лев", partnerTwoName: "Вера", weddingDate: new Date("2031-02-01"),
      customContent: JSON.stringify({ designPolicy: "TEMPLATE_TIERS", invitationText: "Скоро свадьба!" }),
    } },
    modules: { create: [{ type: "MAP", isEnabled: true, sortOrder: 1 }] },
    guests: { create: [{ name: secret, phone: secret, magicToken: slug + secret }] },
    crewTimings: { create: [{ description: "Подготовка", time: "15:00", contactPerson: "Команда" }] },
    ...props,
  } });
  const request = (route, siteId, data) => route(new Request("https://example.test/", {
    method: "PATCH", body: JSON.stringify(data),
  }), { params: Promise.resolve({ siteId }) });
  const read = id => db.weddingSite.findUniqueOrThrow({ where: { id } });
  const live = async id => readPublishedInvitation(await read(id));
  const state = id => readPublicationState(id, owner);
  const content = async id => {
    const current = await getWeddingBuilderData(id);
    return { ...editorContent(current), draftVersion: current.draftVersion };
  };
  const publish = async (id, status = "PUBLISHED") => {
    const { draftVersion } = await content(id);
    assert.equal((await request(changeStatus, id, { status, draftVersion })).status, 200);
  };
  const save = async (id, fields) => request(saveContent, id, { ...await content(id), ...fields });

  await t.test("closing line survives autosave and publication, clearing restores the template", async () => {
    const {id} = await create("closing");
    const photoComposer = {...defaultPhotoComposer, edition:"SEA"};
    assert.equal((await save(id, {photoComposer, blockHeadings:{FOOTER:"  Ждём вас!  "}})).status,200);
    assert.deepEqual((await content(id)).blockHeadings,{FOOTER:"Ждём вас!"});
    await publish(id);
    assert.deepEqual((await live(id)).blockHeadings,{FOOTER:"Ждём вас!"});
    assert.equal((await save(id,{hiddenBlocks:["FOOTER"]})).status,200);
    assert.deepEqual((await live(id)).hiddenBlocks,["FOOTER"]);
    assert.equal((await live(id)).blockHeadings?.FOOTER,undefined);
    assert.equal((await content(id)).blockHeadings.FOOTER,"Ждём вас!");
    assert.equal((await save(id,{hiddenBlocks:[]})).status,200);
    assert.equal((await live(id)).blockHeadings.FOOTER,"Ждём вас!");
    assert.equal((await save(id,{blockHeadings:{FOOTER:"я".repeat(49)}})).status,400);
    assert.equal((await save(id,{blockHeadings:{FOOTER:" "}})).status,200);
    assert.equal((await live(id)).blockHeadings,undefined);
  });

  await t.test("chapter headings: save, validate, hide, restore and reset without changing older clients", async () => {
    const {id} = await create("headings");
    const headings = { WELCOME:"Любимые друзья!", MAP:"Где встречаемся", POST_WEDDING:"Спасибо!" };
    assert.equal((await save(id, {blockHeadings:headings, hiddenBlocks:["WELCOME"]})).status,200);
    assert.deepEqual((await content(id)).blockHeadings,headings);
    const legacy = await content(id);
    delete legacy.blockHeadings;
    assert.equal((await request(saveContent,id,legacy)).status,200);
    await publish(id);
    assert.deepEqual((await live(id)).blockHeadings,{MAP:headings.MAP});
    assert.equal((await save(id,{hiddenBlocks:[],postWeddingAutoEnabled:true})).status,200);
    assert.deepEqual((await live(id)).blockHeadings,headings);
    for (const invalid of [{HERO:"Чужой ключ"}, {MAP:"я".repeat(161)}]) {
      assert.equal((await save(id,{blockHeadings:invalid})).status,400);
    }
    assert.equal((await save(id,{blockHeadings:{MAP:"  "}})).status,200);
    assert.equal((await live(id)).blockHeadings,undefined);
    assert.deepEqual((await content(id)).blockHeadings,{});
    assert.equal((await save(id, {blockHeadings:{MAP:"Адрес"}})).status,200);
    assert.equal((await save(id, {blockHeadings:{}})).status,200);
    assert.equal((await live(id)).blockHeadings,undefined);
  });

  await t.test("draft, first publication, pending legacy edit, autosave, PIN, private fields and archive", async () => {
    const { id } = await create("live");
    assert.equal((await save(id, { invitationText: "Скоро!" })).status, 200);
    assert.equal(await live(id), null);
    assert.equal((await read(id)).publishedSnapshot, null);
    await publish(id);
    const first = await read(id);
    assert.equal((await live(id)).invitationText, "Скоро!");
    await db.weddingData.update({ where: { weddingSiteId: id }, data: { partnerOneName: "Андрей" } });
    assert.equal((await state(id)).hasUnpublishedChanges, true);
    assert.equal((await live(id)).partnerOneName, "Лев"); // Neither a read nor a deploy publishes old edits.
    const pending = await content(id);
    for (const fields of [
      {},
      { isPrivate: true, pinCode: "1234" },
      { crewTimings: [{ ...pending.crewTimings[0], description: "Монтаж" }] },
      { postWeddingAutoEnabled: false, postWeddingPhotoUrl: secret },
    ]) {
      assert.equal((await save(id, fields)).status, 200);
      assert.deepEqual((await read(id)).publishedSnapshot, first.publishedSnapshot,
        "a no-op, PIN, crew or hidden-only edit must not expose previously unsent changes");
      assert.equal((await state(id)).hasUnpublishedChanges, true);
    }
    const before = await content(id);
    const edit = {
      invitationText: "Обнимаем!", isPrivate: true, pinCode: "916427",
      moduleVisibility: { ...before.moduleVisibility, MAP: false, RSVP: false },
      hiddenBlocks: ["GALLERY", "COORDINATOR"], galleryPhotos: [secret], coordinatorName: secret,
      venueAddress: secret, postWeddingAutoEnabled: false, postWeddingThankYouText: secret,
      crewTimings: [{ ...before.crewTimings[0], contactPerson: secret }],
      customQuestions: [{ id: "q", title: secret, type: "TEXT", options: [] }],
      photoComposer: { ...defaultPhotoComposer, chapterFinish: "LACE", caption: "PAPER", mobile: { x: .2, y: .8 } },
    };
    const response = await save(id, edit);
    assert.equal(response.status, 200);
    const current = await read(id);
    const guest = await live(id);
    assert.equal(guest.invitationText, edit.invitationText);
    assert.equal(guest.partnerOneName, "Андрей");
    assert.equal(guest.moduleVisibility.MAP, false);
    assert.equal(guest.photoComposer.chapterFinish, "LACE");
    assert.deepEqual(guest.photoComposer.mobile, edit.photoComposer.mobile);
    assert.equal(guest.photoComposer.caption, "PLAIN");
    assert.equal(guest.heroImageDesktop, photo);
    assert.equal(current.pinCode, edit.pinCode);
    assert.doesNotMatch(JSON.stringify(guest), /private-fixture|916427/);
    assert.deepEqual(current.publishedSnapshot.crew, first.publishedSnapshot.crew);
    assert.deepEqual(current.publishedSnapshot.teamVenue, first.publishedSnapshot.teamVenue);
    assert.equal((await content(id)).crewTimings[0].contactPerson, secret);
    for (const key of ["publishedAt", "slug", "crewShareKey"]) assert.deepEqual(current[key], first[key]);
    const status = await state(id);
    assert.equal(status.hasUnpublishedChanges, false);
    assert.equal(status.draftVersion, (await response.json()).draftVersion);
    assert.equal(status.publicPath, "/wedding/live");
    assert.equal((await request(saveContent, id, before)).status, 412);
    assert.equal((await save(id, { weddingDate: "bad" })).status, 400);
    globalThis.__liveOwner = { id: "not-the-owner" };
    assert.equal((await save(id, { partnerOneName: "Чужой" })).status, 403);
    globalThis.__liveOwner = owner;
    assert.deepEqual(await read(id), current);
    for (const target of ["ARCHIVED", "DRAFT"]) {
      await publish(id, target);
      assert.equal((await save(id, { partnerOneName: "Михаил" })).status, 200);
      assert.equal(await live(id), null);
      const closed = await read(id);
      assert.equal(closed.status, target);
      assert.equal(closed.crewShareKey, null);
      assert.equal(closed.publishedSnapshot.invitation, undefined);
    }
  });

  await t.test("removing a required photo pauses guest updates until the next complete save", async () => {
    const { id } = await create("cover");
    await publish(id);
    const first = await read(id);
    const missing = { heroImageDesktop: null, heroImageMobile: null, coverPhoto: null };
    assert.equal((await save(id, { ...missing, partnerOneName: "Максим" })).status, 200);
    assert.equal((await content(id)).partnerOneName, "Максим");
    assert.deepEqual((await read(id)).publishedSnapshot, first.publishedSnapshot);
    assert.equal((await state(id)).coverRequired, true);
    assert.equal((await state(id)).hasUnpublishedChanges, true);
    assert.equal((await save(id, { heroImageMobile: "/uploaded/new.jpg" })).status, 200);
    assert.equal((await live(id)).partnerOneName, "Максим");
    assert.equal((await live(id)).heroImageMobile, "/uploaded/new.jpg");
    assert.equal((await state(id)).hasUnpublishedChanges, false);
    assert.equal((await state(id)).coverRequired, false);
  });

  await t.test("premium preview protects both explicit publication and live autosave", async () => {
    const old = process.env.VOWLY_PREMIUM_MODE;
    try {
      process.env.VOWLY_PREMIUM_MODE = "preview";
      const { id } = await create("premium");
      await publish(id);
      assert.equal((await save(id, { currentTheme:"WHISPER" })).status,400);
      // Reproduce an existing archived draft with a different live snapshot.
      await db.weddingSite.update({where:{id},data:{theme:"WHISPER"}});
      assert.equal((await save(id, { currentTheme: "WHISPER" })).status, 200);
      assert.equal((await state(id)).premiumLocked, true);
      assert.equal((await live(id)).currentTheme, "EDITORIAL");
      const attempt = async () => request(changeStatus, id, { status: "PUBLISHED", draftVersion: (await content(id)).draftVersion });
      assert.equal((await attempt()).status, 403);
      await db.order.create({ data: {
        userId: owner.id, weddingSiteId: id, amountKopecks: 100, idempotencyKey: "test-premium",
        providerPaymentId: "test-only", features: '["PREMIUM_INVITATION_V1"]',
      } });
      assert.equal((await attempt()).status, 403);
      await db.order.update({ where: { idempotencyKey: "test-premium" }, data: { status: "PAID", paidAt: new Date() } });
      await publish(id);
      assert.equal((await live(id)).currentTheme, "WHISPER");
      const other = await create("another", { theme: "WHISPER" });
      assert.equal((await state(other.id)).premiumLocked, true);
      await db.order.delete({ where: { idempotencyKey: "test-premium" } });
      await publish(id, "ARCHIVED");
      await publish(id);
      assert.equal((await live(id)).currentTheme, "WHISPER");
    } finally {
      if (old === undefined) delete process.env.VOWLY_PREMIUM_MODE;
      else process.env.VOWLY_PREMIUM_MODE = old;
    }
  });

  await t.test("one of two racing saves wins; the public and owner versions agree", async () => {
    const { id } = await create("race");
    await publish(id);
    const initial = await content(id);
    const results = await Promise.all(["Юрий", "Игорь"].map(partnerOneName =>
      request(saveContent, id, { ...initial, partnerOneName })));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 412]);
    const winner = await content(id);
    assert.ok(["Юрий", "Игорь"].includes(winner.partnerOneName));
    assert.equal((await live(id)).partnerOneName, winner.partnerOneName);
    assert.equal((await state(id)).draftVersion, winner.draftVersion);
  });

  await t.test("a snapshot write failure rolls back the edit, modules, version and PIN together", async () => {
    const { id } = await create("rollback");
    await publish(id);
    const previous = await read(id);
    const draft = await content(id);
    // A real database constraint, not a mocked transaction or broken input.
    await db.$executeRaw`ALTER TABLE "WeddingSite" ADD CONSTRAINT refuse_public_change CHECK (
      "slug" <> 'rollback' OR "publishedSnapshot" #>> '{invitation,partnerOneName}' <> 'Ошибка'
    )`;
    await assert.rejects(save(id, {
      partnerOneName: "Ошибка", moduleVisibility: { ...draft.moduleVisibility, MAP: false },
      isPrivate: true, pinCode: "9876",
    }), /refuse_public_change/);
    assert.deepEqual(await content(id), draft);
    assert.deepEqual(await read(id), previous);
  });

  await t.test("a legacy SQL NULL live row is upgraded on save; a future snapshot fails closed", async () => {
    const { id } = await create("legacy", { status: "PUBLISHED", heroImageDesktop: null });
    assert.equal((await save(id, { partnerOneName: "Антон" })).status, 200);
    assert.equal((await live(id)).partnerOneName, "Антон"); // Existing photo-free design is grandfathered.
    const future = { version: 2, invitation: secret };
    await db.weddingSite.update({ where: { id }, data: { publishedSnapshot: future } });
    assert.equal((await save(id, { invitationText: "Изменение" })).status, 200);
    assert.deepEqual((await read(id)).publishedSnapshot, future);
    assert.equal(await live(id), null);
    assert.equal((await state(id)).publicPath, null);
  });
});
