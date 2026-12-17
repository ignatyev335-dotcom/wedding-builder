import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";

import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const root = new URL("../src/", import.meta.url);
const jar = globalThis.__languageJar = new Map();
jar.getAll = () => Array.from(jar, ([name, cookie]) => ({ name, ...cookie }));
const stubs = new Map([
  ["next/headers", "export const cookies = async () => globalThis.__languageJar"],
  ["@/auth", "export const auth = async () => null"],
  ["@/lib/prisma", "export const prisma = globalThis.__languageDb"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", root).href };
    if (name === "next/server") return next(name + ".js", context);
    return next(name, context);
  },
});

test("owner can change the language of a saved invitation without republishing or losing replies", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = globalThis.__languageDb = isolatedDatabase(t);
  process.env.AUTH_SECRET = randomUUID();
  const { createSessionToken, authCookieName } = await import("@/lib/auth/session");
  const { GET, PATCH } = await import("@/app/api/wedding-sites/[siteId]/guests/route");
  const { changePublication, readPublishedInvitation } = await import("@/features/wedding/server/publication");
  const { guestLanguage } = await import("@/features/wedding/server/publication-policy");
  const site = await db.weddingSite.create({ data: {
    user: { create: {} }, slug: "languages", theme: "PORCELAIN", defaultLanguage: "RU",
    data: { create: { partnerOneName: "Лев", partnerTwoName: "Мира", weddingDate: new Date("2030-07-14") } },
  } });
  const publication = await changePublication(site.id, { id: site.userId, role: "USER" }, "PUBLISHED");
  assert.equal(publication.site?.status, "PUBLISHED");
  const readSite = () => db.weddingSite.findUniqueOrThrow({ where: { id: site.id } });
  const published = await readSite();
  const guest = await db.guest.create({ data: {
    siteId: site.id, name: "Ольга", phone: "", inviteLanguage: "RU", magicToken: randomUUID(),
    status: "ACCEPTED", tags: '["FAMILY"]', customAnswers: '{"song":"Джаз"}', respondedAt: new Date(),
    isCouple: true, partnerName: "Иван", attendanceChoice: "BOTH", partnerAllergies: "Орехи",
  } });
  const sibling = await db.guest.create({ data: {
    siteId: site.id, name: "Пётр", phone: "", magicToken: randomUUID(),
  } });
  const readGuest = id => db.guest.findUniqueOrThrow({ where: { id } });
  const params = siteId => ({ params: Promise.resolve({ siteId }) });
  const url = "https://example.test/api/wedding-sites/" + site.id + "/guests";
  const patch = (changes, siteId = site.id) => PATCH(new Request(url, {
    method: "PATCH", body: JSON.stringify({ guestId: guest.id, ...changes }),
  }), params(siteId));
  const readCard = async () => {
    const result = await GET(new Request(url), params(site.id));
    return (await result.json()).guests.find(item => item.id === guest.id);
  };
  const ownerCookie = userId => jar.set(authCookieName, { value: createSessionToken(userId) });
  ownerCookie(site.userId);
  const original = await readCard();
  assert.ok(original.invitationUrl.endsWith("?guest=" + guest.magicToken));
  for (const inviteLanguage of ["EN", "ZH", "RU"]) {
    const result = await patch({ inviteLanguage });
    assert.equal(result.status, 200);
    assert.deepEqual((await result.json()).guest, { ...original, inviteLanguage });
    assert.deepEqual(await readCard(), { ...original, inviteLanguage });
    const saved = await readGuest(guest.id);
    assert.deepEqual(saved, { ...guest, updatedAt: saved.updatedAt, inviteLanguage });
    assert.deepEqual(await readGuest(sibling.id), sibling);
    assert.deepEqual(await readSite(), published);
    const generic = await readPublishedInvitation(published);
    assert.equal(generic.language, "RU");
    assert.equal(guestLanguage(saved.inviteLanguage, generic.language), inviteLanguage);
    assert.equal(guestLanguage(sibling.inviteLanguage, generic.language), "RU");
  }

  assert.equal((await patch({ tags: ["FRIENDS"], inviteLanguage: "ZH" })).status, 200);
  assert.equal((await patch({ tags: [] })).status, 200);
  assert.deepEqual(await readCard(), { ...original, inviteLanguage: "ZH", tags: [] });
  const before = await readGuest(guest.id);
  for (const invalid of [{}, { inviteLanguage: null }, { inviteLanguage: "DE", tags: ["FAMILY"] },
    { inviteLanguage: "EN", tags: ["unknown"] }]) {
    assert.equal((await patch(invalid)).status, 400);
  }
  const otherSite = await db.weddingSite.create({ data: { slug: "other", userId: site.userId } });
  assert.equal((await patch({ inviteLanguage: "RU" }, otherSite.id)).status, 404);
  ownerCookie((await db.user.create({ data: {} })).id);
  assert.equal((await patch({ inviteLanguage: "RU" })).status, 403);
  jar.clear();
  assert.equal((await patch({ inviteLanguage: "RU" })).status, 403);
  assert.deepEqual(await readGuest(guest.id), before);
});
