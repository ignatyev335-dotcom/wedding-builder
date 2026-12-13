// Run with Node 24+. Exercise the owner DTO and download handler with an in-memory project.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const guest = {
  id: "guest-id", name: 'Лена; "Ким"', phone: "+70000000000", magicToken: "private-token",
  status: "ACCEPTED", isCouple: true, partnerName: "Роман", attendanceChoice: "PARTNER",
  inviteLanguage: "EN", tags: '["FAMILY","FRIENDS","unused"]', needsTransport: true, transportPreference: null,
  hasPlusOne: false, partnerFoodPreference: "Рыба", partnerAllergies: "Орехи",
  alcoholPreferences: '["WINE","unknown"]', musicRequest: "Джаз", createdAt: new Date("2026-10-10T00:00Z"),
  customAnswers: JSON.stringify({ active: "Да", old: "Не забудьте плед", skip: 1 }),
};
const questions = [{ id: "active", type: "TEXT", title: "Нужен столик?", options: [] }];
const fixture = globalThis.__guestExport = {
  id: "site", slug: "first-site", status: "PUBLISHED", theme: "CLASSIC", defaultLanguage: "RU",
  modules: [], guests: [guest], crewTimings: [], user: {},
  data: { updatedAt: new Date(), weddingDate: new Date("2029-01-01"), customQuestions: JSON.stringify(questions) },
};
const src = new URL("../src/", import.meta.url);
const stubs = new Map([
  ["next/server", "export const NextResponse=Response"],
  ["@/lib/auth/session", "export const getCurrentUser=async()=>({id:'owner'}), isSiteOwnerOrAdmin=async()=>true"],
  ["@/lib/prisma", "export const prisma={weddingSite:{findUnique:async()=>globalThis.__guestExport},platformContent:{findUnique:async()=>null}}"],
]);
registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(name)) };
    if (name.startsWith("@/")) return { shortCircuit: true, url: new URL(name.slice(2) + ".ts", src).href };
    return next(name, context);
  },
});
const { getWeddingBuilderData } = await import("@/features/constructor/server/get-wedding-builder-data");
const { csvRows } = await import("@/features/guests/guest-tools");
const { toGuestResponse } = await import("@/features/guests/server/guest-response");
const { GET } = await import("@/app/api/wedding-sites/[siteId]/guests/export/route");
const download = () => GET(new Request("https://example.test/api/wedding-sites/site/guests/export"), {
  params: Promise.resolve({ siteId: fixture.id }),
});

test("The initial editor guest matches the refreshed DTO with site-specific URL, locale and legacy transfer", async () => {
  const builder = await getWeddingBuilderData(fixture.id);
  const initial = builder.guests[0];
  const refreshed = toGuestResponse(guest, fixture.slug, "https://example.test");
  assert.equal(initial.inviteLanguage, "EN");
  assert.equal(initial.invitationUrl, "/wedding/first-site?guest=private-token");
  assert.equal(initial.transportPreference, "TRANSFER");
  assert.deepEqual(initial.tags, ["FAMILY", "FRIENDS"]);
  assert.deepEqual(initial.alcoholPreferences, ["WINE"]);
  assert.deepEqual({ ...initial, invitationUrl: "https://example.test" + initial.invitationUrl }, refreshed);
});

test("Both CSV paths include seats, tags, current and archived answers but not private links", async () => {
  const client = csvRows([toGuestResponse(guest, fixture.slug, "")], questions);
  const response = await download();
  assert.equal(response.status, 200);
  assert.equal(await response.text(), client);
  assert.match(response.headers.get("cache-control"), /private.*no-store/);
  assert.match(client, /"Подтверждённых мест"/);
  assert.match(client, /"Второй гость";"1"/);
  assert.match(client, /"Теги"/);
  assert.match(client, /"Семья, Друзья"/);
  assert.match(client, /"Нужен столик\?";"Архивный вопрос \d+"/);
  assert.match(client, /"Да";"Не забудьте плед"/);
  assert.match(client, /"Лена; ""Ким"""/);
  assert.match(client, /"'\+70000000000"/);
  assert.doesNotMatch(client, /guest-id|private-token|first-site|unknown|unused|skip/);
});

test("One malformed legacy guest cannot block the editor or the rest of the CSV", async (t) => {
  fixture.guests.push({
    ...guest, id: "legacy-id", name: "Ольга", tags: "broken", alcoholPreferences: "null",
    inviteLanguage: "unsupported", customAnswers: '["not a question"]',
  });
  t.after(() => fixture.guests.pop());
  const builder = await getWeddingBuilderData(fixture.id);
  assert.equal(builder.guests.length, 2);
  const legacy = builder.guests[1];
  assert.deepEqual(legacy.tags, []);
  assert.deepEqual(legacy.alcoholPreferences, []);
  assert.deepEqual(legacy.customAnswers, {});
  assert.equal(legacy.inviteLanguage, null);
  const csv = await (await download()).text();
  assert.match(csv, /Ольга/);
  assert.match(csv, /Лена/);
  assert.doesNotMatch(csv, /not a question|broken/);
});
