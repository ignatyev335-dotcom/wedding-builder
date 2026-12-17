import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";

import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const root = new URL("../src/", import.meta.url);
const jar = globalThis.__crewMemberJar = new Map();
jar.getAll = () => Array.from(jar, ([name, cookie]) => ({ name, ...cookie }));
const stubs = new Map([
  ["next/headers", "export const cookies = async () => globalThis.__crewMemberJar"],
  ["@/auth", "export const auth = async () => null"],
  ["@/lib/prisma", "export const prisma = globalThis.__crewMemberDb"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", root).href };
    return next(name, context);
  },
});

test("crew links are issued only by allowed roles, scoped to one workspace, and revocable", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Set VOWLY_TEST_PG_BIN for isolated PostgreSQL integration",
}, async t => {
  const db = globalThis.__crewMemberDb = isolatedDatabase(t);
  process.env.AUTH_SECRET = randomUUID();
  const { createSessionToken, authCookieName } = await import("@/lib/auth/session");
  const { getCrewActor, isCrewMutation, lockCrewActor } = await import("@/features/crew/server/access");
  const browserPost = (origin, fetchSite) => new Request("http://localhost:3100/api/crew", {
    method: "POST",
    headers: { origin, host: "127.0.0.1:3100", "sec-fetch-site": fetchSite, "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(isCrewMutation(browserPost("http://127.0.0.1:3100", "same-origin")), true,
    "Next can normalize the local hostname while the browser uses the actual Host");
  assert.equal(isCrewMutation(browserPost("http://127.0.0.1:3100", "cross-site")), false);
  assert.equal(isCrewMutation(browserPost("http://elsewhere.test", "same-origin")), false);
  assert.equal(isCrewMutation(browserPost("null", "same-origin")), false);
  const routes = await import("@/app/api/crew-workspaces/[siteId]/members/route");
  const site = await db.weddingSite.create({ data: {
    user: { create: { name: "Пара", email: "private@example.test" } },
    slug: "crew-members", crewShareKey: "public-snapshot-only",
  } });
  const otherSite = await db.weddingSite.create({ data: {
    user: { create: {} }, slug: "other-crew-workspace",
  } });
  const setOwner = userId => jar.set(authCookieName, { value: createSessionToken(userId) });
  const api = (method, { siteId = site.id, payload, token, headers = {}, query = "" } = {}) =>
    routes[method](new Request("https://example.test/api/crew-workspaces/" + siteId + "/members" + query, {
      method, body: JSON.stringify(payload),
      headers: { "content-type": "application/json", ...(token && { "X-Crew-Token": token }), ...headers },
    }), { params: Promise.resolve({ siteId }) });
  const issue = async (name, role, token, profile = {}) => {
    const result = await api("POST", { payload: { name, role, ...profile }, token });
    assert.equal(result.status, 201);
    assert.match(result.headers.get("cache-control"), /no-store/);
    const { member, invitationPath } = await result.json();
    assert.match(invitationPath, new RegExp("^/team/" + site.id + "#invite=[A-Za-z0-9_-]{43}$"));
    return { member, token: invitationPath.split("#invite=")[1] };
  };
  const roster = async token => {
    const result = await api("GET", { token });
    assert.equal(result.status, 200);
    assert.match(result.headers.get("cache-control"), /no-store/);
    return result.json();
  };
  const revoke = (memberId, token) => api("PATCH", { payload: { memberId }, token });

  assert.equal((await api("GET")).status, 403);
  assert.equal((await api("GET", { token: site.crewShareKey })).status, 403);
  setOwner(otherSite.userId);
  assert.equal((await api("GET")).status, 403);
  setOwner(site.userId);
  assert.deepEqual(await roster(), { actor: { role: "OWNER", memberId: null, name: "Пара" }, members: [] });
  assert.equal(await db.crewWorkspace.count(), 0, "Opening the directory does not create a workspace");
  for (const payload of [{ name: "", role: "MEMBER" }, { name: "Шеф", role: "OWNER" }]) {
    assert.equal((await api("POST", { payload })).status, 400);
  }
  assert.equal((await api("POST", { payload: { name: "Музыкант", role: "MEMBER" },
    headers: { origin: "https://other.example.test" } })).status, 400);
  assert.equal((await api("POST", { payload: { name: "Музыкант", role: "MEMBER" },
    headers: { "content-type": "text/plain" } })).status, 400);

  const organizer = await issue("  Организатор  ", "ORGANIZER");
  const otherOrganizer = await issue("Старший", "ORGANIZER");
  assert.equal(organizer.member.name, "Организатор");
  assert.equal(organizer.member.jobTitle, "");
  assert.equal(organizer.member.responsibility, "");
  const profile = { name: "Ольга", jobTitle: "Распорядитель", responsibility: "Следит за программой" };
  const edit = (memberId, token, patch = profile) => api("PATCH", { payload: { memberId, ...patch }, token });
  assert.equal((await edit(otherOrganizer.member.id)).status, 200);
  assert.equal((await roster()).members.find(row => row.id === otherOrganizer.member.id).jobTitle, profile.jobTitle);
  assert.equal((await edit(otherOrganizer.member.id, organizer.token)).status, 403);
  assert.equal((await edit(organizer.member.id, organizer.token)).status, 403);
  for (const bad of [{ jobTitle: "я".repeat(81) }, { responsibility: "б".repeat(301) },
    { name: "" }, { jobTitle: "a" + String.fromCharCode(0) }, { responsibility: null }]) {
    assert.equal((await api("POST", { payload: { name: "Гость", role: "MEMBER", ...bad } })).status, 400);
    assert.equal((await edit(organizer.member.id, undefined, { ...profile, ...bad })).status, 400);
  }
  assert.equal(await db.crewWorkspace.count(), 1);
  const persisted = await db.crewWorkspaceMember.findUniqueOrThrow({ where: { id: organizer.member.id } });
  assert.equal(persisted.tokenHash, createHash("sha256").update(organizer.token).digest("hex"));
  assert.equal(persisted.weddingSiteId, site.id);
  assert.equal(persisted.revokedAt, null);
  assert.ok(persisted.expiresAt > new Date());
  assert.equal((await roster(organizer.token)).actor.role, "ORGANIZER", "An explicitly opened role link wins over the owner cookie");
  assert.equal((await api("GET", { token: "invalid-token" })).status, 403, "An invalid explicit capability never falls back to owner");
  assert.equal((await roster()).actor.role, "OWNER");
  jar.clear();
  const organizerRoster = await roster(organizer.token);
  assert.deepEqual(organizerRoster.actor, { role: "ORGANIZER", memberId: organizer.member.id, name: "Организатор" });
  assert.deepEqual(Object.keys(organizerRoster.members[0]).sort(), ["createdAt", "expiresAt", "id", "jobTitle", "name", "responsibility", "revokedAt", "role"]);
  const directory = JSON.stringify(organizerRoster);
  for (const value of [organizer.token, persisted.tokenHash, "private@example.test", site.crewShareKey, "invitationPath"]) {
    assert.ok(!directory.includes(value));
  }
  assert.equal((await api("GET", { siteId: otherSite.id, token: organizer.token })).status, 403);
  assert.equal((await api("GET", { query: "?token=" + organizer.token })).status, 403);
  assert.equal((await api("POST", { payload: { name: "Чужая роль", role: "ORGANIZER" }, token: organizer.token })).status, 403);
  assert.equal((await revoke(otherOrganizer.member.id, organizer.token)).status, 403);

  const member = await issue("Музыкант", "MEMBER", organizer.token, {
    jobTitle: "  DJ  ", responsibility: "  Подготовить микрофон, включить музыку.  ",
  });
  assert.equal(member.member.jobTitle, "DJ");
  assert.equal(member.member.responsibility, "Подготовить микрофон, включить музыку.");
  assert.equal(member.member.role, "MEMBER");
  const original = { name: "Музыкант", jobTitle: "DJ", responsibility: member.member.responsibility };
  const profileEdit = await edit(member.member.id, organizer.token, { ...profile, previous: original });
  assert.equal(profileEdit.status, 200);
  assert.deepEqual((await profileEdit.json()).member, { ...member.member, ...profile });
  assert.deepEqual((await roster(organizer.token)).members.find(m => m.id === member.member.id),
    { ...member.member, ...profile });
  assert.equal((await edit(member.member.id, organizer.token, { ...original, previous: original })).status, 409);
  assert.equal((await edit(member.member.id, member.token)).status, 403);
  assert.equal((await edit(member.member.id, organizer.token, { name: "Только имя" })).status, 400);
  assert.equal((await edit(member.member.id, organizer.token, { ...profile, role: "ORGANIZER" })).status, 400);
  assert.equal((await edit(member.member.id, organizer.token, { ...profile, revokedAt: null })).status, 400);
  assert.equal((await edit("unknown", organizer.token)).status, 404);
  assert.equal((await api("PATCH", { siteId: otherSite.id, payload: { memberId: member.member.id, ...profile }, token: organizer.token })).status, 403);
  const updated = await db.crewWorkspaceMember.findUniqueOrThrow({ where: { id: member.member.id } });
  assert.equal(updated.name, profile.name);
  assert.equal(updated.jobTitle, profile.jobTitle);
  assert.equal(updated.responsibility, profile.responsibility);
  assert.equal(updated.role, "MEMBER");
  assert.equal(updated.revokedAt, null);
  assert.equal(updated.tokenHash, createHash("sha256").update(member.token).digest("hex"));
  assert.equal((await db.crewWorkspace.findUniqueOrThrow({ where: { weddingSiteId: site.id } })).revision, 0,
    "Profiles do not invalidate task edits");
  assert.equal((await getCrewActor(site.id, new Request("https://example.test/team/" + site.id, {
    headers: { "X-Crew-Token": member.token },
  }))).name, profile.name);
  assert.equal((await api("GET", { token: member.token })).status, 403, "Members do not read management history");
  assert.equal((await api("POST", { payload: { name: "Оператор", role: "MEMBER" }, token: member.token })).status, 403);
  assert.equal((await revoke(member.member.id, member.token)).status, 403);
  const revoked = await revoke(member.member.id, organizer.token);
  assert.equal(revoked.status, 200);
  const revokedMember = (await revoked.json()).member;
  assert.ok(revokedMember.revokedAt);
  assert.equal((await edit(member.member.id, organizer.token)).status, 409);
  assert.deepEqual((await (await revoke(member.member.id, organizer.token)).json()).member, revokedMember);
  assert.equal((await api("GET", { token: member.token })).status, 403);

  await db.crewWorkspaceMember.update({
    where: { id: otherOrganizer.member.id }, data: { expiresAt: new Date("2020-01-01") },
  });
  assert.equal((await api("GET", { token: otherOrganizer.token })).status, 403);
  setOwner(site.userId);
  assert.equal((await edit(otherOrganizer.member.id)).status, 409);
  assert.equal((await revoke(organizer.member.id)).status, 200);
  jar.clear();
  assert.equal((await api("GET", { token: organizer.token })).status, 403);
  const untouched = await db.weddingSite.findUniqueOrThrow({ where: { id: site.id } });
  assert.deepEqual(untouched, site);
  const amount = await db.crewWorkspaceMember.count({ where: { weddingSiteId: site.id } });
  await db.crewWorkspaceMember.createMany({ data: Array.from({ length: 119 - amount }, (_, index) => ({
    weddingSiteId: site.id, name: "Участник " + index, role: "MEMBER",
    tokenHash: randomUUID(), expiresAt: persisted.expiresAt,
  })) });
  setOwner(site.userId);
  const last = await Promise.all(["Звук", "Свет"].map(name => api("POST", { payload: { name, role: "MEMBER" } })));
  assert.deepEqual(last.map(response => response.status).sort(), [201, 409]);
  assert.equal(await db.crewWorkspaceMember.count({ where: { weddingSiteId: site.id } }), 120);

  const ownerActor = await getCrewActor(site.id, new Request("https://example.test/team/" + site.id));
  assert.equal(ownerActor?.role, "OWNER");
  await db.weddingSite.update({ where: { id: site.id }, data: { userId: otherSite.userId } });
  const retainsAuthority = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT "weddingSiteId" FROM "CrewWorkspace" WHERE "weddingSiteId" = ${site.id} FOR UPDATE`;
    return lockCrewActor(site.id, ownerActor, tx);
  });
  assert.equal(retainsAuthority, false, "A previously read owner is invalid after the project changes hands");
  assert.equal((await api("GET")).status, 403);
  setOwner(otherSite.userId);
  assert.deepEqual((await roster()).actor, { role: "OWNER", memberId: null, name: "Владелец" });
});
