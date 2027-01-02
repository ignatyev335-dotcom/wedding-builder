import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import ts from "typescript";

// Inspect the real server page's client props and metadata, including what
// Prisma would read before a valid personal link has passed the PIN gate.
const root = new URL("../src/", import.meta.url);
const jar = globalThis.__letterCookies = new Map();
const stubs = new Map([
  ["@/lib/prisma", "export const prisma = globalThis.__letterDb"],
  ["next/server", "export const connection = async () => {}"],
  ["next/link", "export default function Link() {}"],
  ["./page.module.css", "export default {}"],
  ["@/features/legal/ui/cookie-banner", "export const CookieBanner = () => null"],
  ["./demo-navigation", "export const DemoNavigation = () => null"],
  ["@/features/admin/server/template-layout", "export const readWorkshop = async () => null"],
  ["next/headers", "export const cookies = async () => globalThis.__letterCookies"],
  ["next/navigation", "export const notFound = () => { throw Error('not found') }"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin = async () => null"],
  ["@/lib/auth/session", "export const getCurrentUser = async () => ({ id: 'owner' })"],
  ["@/features/wedding/server/publication", `
    export const readPreviewInvitation = async () => ({});
    export const readPublishedInvitation = async site => site.publishedSnapshot.invitation;`],
  ["@/features/constructor/ui/public-invitation", "export const PublicInvitation = () => null"],
  ["@/features/wedding/ui/private-wedding-gate", "export const PrivateWeddingGate = () => null"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(s)) };
    if (s.startsWith("@/")) return { shortCircuit: true, url: new URL(s.slice(2) + ".ts", root).href };
    return next(s, context);
  },
  load(url, context, next) {
    if (!url.startsWith(root.href) || !url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { readPersonalLetter, savePersonalLetter } = await import("@/features/guests/server/personal-letter");
test("legacy values including future, malformed or ambiguous envelopes survive editing and clearing", () => {
  for (const raw of [null, "", "Старый текст", '{"text":"Не письмо","legacy":null}',
    'vowly:guest-letter:v2:{"text":"Будущее","legacy":null}', "vowly:guest-letter:v1:{",
    'vowly:guest-letter:v1:{"text":"Не письмо","legacy":null,"extra":1}']) {
    assert.equal(readPersonalLetter(raw), null);
    assert.equal(savePersonalLetter(raw, null), raw);
    const first = savePersonalLetter(raw, "Привет!");
    const next = savePersonalLetter(first, "Ждём вас!");
    assert.equal(readPersonalLetter(next), "Ждём вас!");
    assert.equal(savePersonalLetter(next, null), raw);
  }
});

const db = globalThis.__letterDb = {};
const { fixedEditions, archivedDesign } = await import("@/invitations/registry");
const editions = Object.keys(fixedEditions).filter(key => !archivedDesign(fixedEditions[key]));
for (const edition of editions) test(`personal ${edition} letters never enter shared props, metadata, previews or a different wedding`, async () => {
  jar.clear();
  const invitation = {
    currentTheme: "EDITORIAL", photoComposer: { edition }, platformContent: { greetingEnabled: true },
    weddingDate: "2020-05-01", partnerOneName: "Вера", partnerTwoName: "Ян", postWeddingAutoEnabled: false,
  };
  const site = {
    id: "site", slug: "vow", userId: "owner", pinCode: null, status: "PUBLISHED",
    createdAt: new Date(), publishedAt: new Date(), publishedSnapshot: { invitation },
  };
  const guests = [
    { id: "a", siteId: "site", magicToken: "first", name: "Ольга", isCouple: false, salutation: "Здравствуй!",
      message: savePersonalLetter("Старое значение", "Для Ольги") },
    { id: "b", siteId: "site", magicToken: "second", name: "Аня", partnerName: "Иван", isCouple: true,
      message: savePersonalLetter(null, "Для пары") },
    { id: "c", siteId: "other", magicToken: "third", message: savePersonalLetter(null, "Чужое") },
  ];
  let reads = 0;
  Object.assign(db, {
    weddingSite: { findUnique: async () => site },
    guest: { findFirst: async ({ where, select }) => {
      const row = guests.find(g => Object.entries(where).every(([key, value]) => g[key] === value));
      if (!row) return null;
      if (select.message) reads++;
      return Object.fromEntries(Object.keys(select).filter(key => select[key]).map(key => [key, row[key]]));
    } },
  });
  const { default: page, generateMetadata } = await import("../src/app/wedding/[slug]/page.tsx");
  const props = query => ({ params: Promise.resolve({ slug: site.slug }), searchParams: Promise.resolve(query) });
  const view = async (guest, extra = {}) => (await page(props({ guest, ...extra }))).props;
  assert.equal((await view()).personalizedGuest, null);
  assert.equal((await view("first", { preview: "1" })).personalizedGuest, null);
  for (const token of ["third", "invalid", " ", ["first", "second"]]) await assert.rejects(view(token), /not found/);
  const metadata = await generateMetadata(props({ guest: "second" }));
  assert.ok(metadata.openGraph);
  assert.deepEqual(metadata, await generateMetadata(props({})));
  for (const override of [
    { currentTheme: "WHISPER" }, { photoComposer: { edition: "TEREM" } }, { photoComposer: { edition: "UNKNOWN" } }, { hiddenBlocks: ["WELCOME"] },
    { platformContent: { greetingEnabled: false } }, { postWeddingMode: true }, { postWeddingAutoEnabled: true },
  ]) {
    site.publishedSnapshot.invitation = { ...invitation, ...override };
    const first = await view("first");
    assert.equal(first.personalizedGuest.personalLetter, undefined);
    if (override.postWeddingAutoEnabled) assert.equal(first.initialData.postWeddingMode, true);
  }
  site.publishedSnapshot.invitation = invitation;
  site.status = "DRAFT";
  await assert.rejects(view("first"), /not found/);
  site.status = "PUBLISHED";
  site.pinCode = "0000";
  assert.equal((await view("first")).pinLength, 4);
  assert.equal(reads, 0);
  const { weddingAccessCookieName, createWeddingAccessToken } = await import("@/features/wedding/server/private-access");
  jar.set(weddingAccessCookieName(site.id), { value: createWeddingAccessToken(site.id, site.pinCode) });
  const single = await view("first");
  assert.equal(single.personalizedGuest.salutation, "Здравствуй!");
  assert.equal(single.personalizedGuest.personalLetter, "Для Ольги");
  assert.doesNotMatch(JSON.stringify(single), /Старое значение|Для пары|Чужое|guest-letter/);
  assert.doesNotMatch(JSON.stringify(single.initialData), /Для Ольги/);
  const pair = await view("second");
  assert.equal(pair.personalizedGuest.personalLetter, "Для пары");
  assert.doesNotMatch(JSON.stringify(pair), /Для Ольги|Чужое|guest-letter/);
  assert.equal(reads, 2);
});

for (const [slug,name,partner,folder,prefix="Дорогие "] of [
  ["vashe-mesto","Анна","Михаил"],
  ["okna-naprotiv","Даша","Миша"],
  ["gorko","Аня","Ваня","kiss"],
  ["dva-lebedya","Лена","Костя","lake",""],
  ["v-tsvetu","Лена","Артём","bloom",""],
  ["do-luny-i-obratno","Лена","Артём","luna",""],
])
test(slug+" keeps the private letter out of its shared introduction, with or without a portrait", async () => {
  const { DemoInvitation } = await import("../src/app/demo/[theme]/demo-invitation.tsx");
  const { PublicInvitation } = await import("@/features/constructor/ui/public-invitation");
  const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const { toInvitation } = await import("@/invitations/adapt");
  const theme = editorialThemes.find(t => t.slug === slug);
  async function example(options) {
    const tree = await DemoInvitation({ theme, coverOptions:Promise.resolve(options) });
    return tree.props.children.find(child => child.type === PublicInvitation).props;
  }
  if (folder) {
    const poster = (await example({})).initialData;
    assert.deepEqual([poster.coverPhoto,poster.heroImageDesktop,poster.heroImageMobile],[null,null,null]);
    assert.equal((await example({cover:"photo"})).initialData.coverPhoto,"/invitations/"+folder+"/couple.webp");
  }
  for (const cover of ["plain","photo"]) {
    const addressed = await example({ cover });
    const text = addressed.personalizedGuest.personalLetter;
    assert.ok(text);
    assert.equal(addressed.personalizedGuest.name,name);
    assert.equal(addressed.personalizedGuest.partnerName,partner);
    assert.equal(addressed.personalizedGuest.salutation,prefix+name+" и "+partner+"!");
    assert.equal(toInvitation(addressed.initialData,{},addressed.personalizedGuest,"",false,true).message,text);
    const shared = await example({ cover, audience:"shared" });
    assert.equal(shared.personalizedGuest,null);
    assert.equal(!!shared.initialData.coverPhoto,cover === "photo");
    assert.ok(!JSON.stringify(shared).includes(JSON.stringify(text)));
    const welcome = toInvitation(shared.initialData,{},null,"",false,true);
    assert.equal(welcome.greeting,"Дорогие гости!");
    assert.equal(welcome.message,shared.initialData.storyText);
    assert.equal(welcome.storyText,undefined);
  }
});
