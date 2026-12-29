import test from "node:test";
import assert from "node:assert/strict";
// Exercise the real status handler, DTO projection and snapshot lifecycle, without
// network, production credentials or a running Next server. Only DB/auth are stubs.
const { registerHooks } = await import("node:module");
const { Prisma } = await import("@prisma/client");
const { readFileSync } = await import("node:fs");
const root = new URL("../src/", import.meta.url);
const stubs = new Map([
  ["next/server", "export const NextResponse=Response, after=()=>{}"],
  ["@/lib/auth/session", "export const getCurrentUser=async()=>globalThis.__vowlyOwner, isSiteOwnerOrAdmin=async(user,id)=>user.role==='ADMIN'||(user.id===globalThis.__vowlyRow.userId && id===globalThis.__vowlyRow.id);"],
  ["@/lib/prisma", "export const prisma=globalThis.__vowlyDatabase;"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin=async()=>globalThis.__vowlyAdmin;"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) return {shortCircuit:true, url:"data:text/javascript," + encodeURIComponent(stubs.get(s))};
    if (s.startsWith("@/")) return {shortCircuit:true, url:new URL(s.slice(2) + ".ts", root).href};
    return next(s, context);
  },
});
const {
  guestView, publicationMode, publishedView, crewView, guestLanguage, teamVenue,
} = await import("@/features/wedding/server/publication-policy");

const privateValue = "private-test-value";
const draft = {
  siteId: privateValue, slug: "demo", guests: [{ name: privateValue }],
  telegramProfile: { chatId: privateValue }, pinCode: privateValue,
  crewTimings: [{ id: "c", time: "09:00", description: "Концерт", contactPerson: privateValue }], futureInternal: privateValue,
  partnerOneName: "А", partnerTwoName: "Б", weddingDate: "2030-07-14",
  platformContent: { rsvpEnabled: true, timelineEnabled: true, mapEnabled: true, dressCodeEnabled: true },
  moduleVisibility: { RSVP: true, TIMELINE: true, MAP: true, TRANSFER: true, DRESS_CODE: true },
  currentTheme: "CLASSIC", timelineEvents: [{ id: "1", title: "Ужин", time: "18:00" }],
  language: "RU", hiddenBlocks: [], galleryPhotos: ["public-photo"],
};
test("Draft and archived content are not public; explicit preview requires editor access", () => {
  for (const status of ["DRAFT", "ARCHIVED", "PUBLISHED"]) {
    assert.equal(publicationMode(status, true, false), "deny");
    assert.equal(publicationMode(status, true, true), "preview");
    assert.equal(publicationMode(status, false, true), status === "PUBLISHED" ? "live" : "deny");
    assert.equal(publicationMode(status, false, false), status === "PUBLISHED" ? "live" : "deny");
  }
});
test("A guest receives only invitation fields, never organizer or team state", () => {
  const guest = guestView(draft);
  assert.equal(guest.slug, "demo");
  assert.equal(guest.partnerTwoName, "Б");
  assert.equal(guest.siteId, undefined);
  assert.deepEqual(guest.guests, []);
  assert.deepEqual(guest.crewTimings, []);
  assert.equal(guest.telegramProfile, null);
  assert.equal(guest.pinCode, "");
  assert.equal(JSON.stringify(guest).includes(privateValue), false);
});
test("Published content is isolated from later edits; corrupt and future snapshots fail closed", () => {
  const snapshot = JSON.parse(JSON.stringify({version: 1, invitation: guestView(draft), crew: draft.crewTimings}));
  const updated = {...draft, partnerOneName: "Иное имя"};
  assert.equal(publishedView(snapshot)?.partnerOneName, "А");
  assert.notEqual(publishedView(snapshot)?.partnerOneName, updated.partnerOneName);
  assert.equal(JSON.stringify(publishedView(snapshot)).includes(privateValue), false);
  assert.equal(publishedView({...snapshot, version: 2}), null);
  assert.equal(publishedView({version: 1, invitation: {}}), null);
  assert.equal(publishedView(null), null);
  assert.equal(crewView(snapshot)[0].contactPerson, privateValue);
});
test("a text-only story keeps its heading, hidden stories are absent from guest snapshots", () => {
  const data = {...draft, currentTheme:"EDITORIAL", galleryPhotos:[], storyText:"  В июне.  ", blockHeadings:{GALLERY:"О нас"}};
  const read = patch => publishedView({version:1,invitation:guestView({...data,...patch})});
  assert.equal(read({}).storyText,"В июне.");
  assert.equal(read({}).blockHeadings.GALLERY,"О нас");
  for (const patch of [{hiddenBlocks:["GALLERY"]},{storyText:"  "},{storyText:42}]) {
    assert.equal(read(patch).storyText,undefined);
    assert.equal(read(patch).blockHeadings,undefined);
  }
});
test("Disabled presentation sections do not transmit their hidden content", () => {
  const guest = guestView({
    ...draft, hiddenBlocks: ["COORDINATOR", "GALLERY", "FAQ", "WELCOME", "WISHLIST"],
    galleryPhotos: [privateValue], coordinatorPhone: privateValue,
    faqItems: [{ question: privateValue }], invitationText: privateValue,
    wishlistText: privateValue, wishlistItems: [{ title: privateValue }],
    moduleVisibility: {...draft.moduleVisibility, TIMELINE: false, TRANSFER: false, RSVP: false},
    timelineEvents: [{ title: privateValue }], transferMeetingPoint: privateValue,
    customQuestions: [{ title: privateValue }],
  });
  assert.equal(JSON.stringify(guest).includes(privateValue), false);
});
test("coordinator actions use one normalized number, without accepting links, short codes or mixed recipients", async () => {
  const { coordinatorNumber } = await import("@/entities/wedding/coordinator");
  for (const phone of ["8 (999) 123-45-67", "+7 999 123 45 67", "79991234567", "999 123‑45‑67"]) {
    assert.equal(coordinatorNumber(phone), "+79991234567");
  }
  assert.equal(coordinatorNumber("+44 20 7946 0958"), "+442079460958");
  for (const phone of [null, 123, "", "   ", "112", "+7 999 123-45", "+0123456789",
    "8 (999) 123-45-67 доб. 22", "+79991234567;123", "+79991234567?body=test",
    "tel:+79991234567", "++79991234567", "+79991234567,+79991234568", "+1234567890123456"]) {
    assert.equal(coordinatorNumber(phone), "", String(phone));
  }
});
test("coordinator note is optional, editable and private when the chapter is hidden", async () => {
  const { parseSiteExtras } = await import("@/features/constructor/lib/site-extras");
  const read = text => parseSiteExtras(JSON.stringify({ coordinatorText: text }));
  const site = { ...draft, coordinatorName:"Анна", ...read("Помогу с трансфером.\nЗвоните после 12:00.") };
  assert.equal(guestView(site).coordinatorText, "Помогу с трансфером.\nЗвоните после 12:00.");
  assert.equal(read("").coordinatorText, "");
  assert.equal(read("а".repeat(501)).coordinatorText.length, 500);
  assert.ok(!guestView({ ...site, hiddenBlocks:["COORDINATOR"] }).coordinatorText);
  assert.ok(!guestView({ ...site, coordinatorName:" " }).coordinatorText);
  assert.ok(!guestView({ ...site, coordinatorText:42 }).coordinatorText);
});

test("public and legacy invitations never expose inactive coordinator links or incomplete contacts", () => {
  const legacy = { ...draft, coordinatorName:"Анна", coordinatorPhone:"8 (999) 123-45-67",
    coordinatorTelegram:privateValue, coordinatorWhatsapp:privateValue, coordinatorMapLink:privateValue };
  for (const view of [guestView(legacy), publishedView({ version:1, invitation:legacy })]) {
    assert.equal(view.coordinatorName, "Анна");
    assert.equal(view.coordinatorPhone, "+79991234567");
    assert.equal(JSON.stringify(view).includes(privateValue), false);
  }
  assert.equal(guestView({...legacy, coordinatorName:"   "}).coordinatorPhone, "");
  assert.equal(guestView({...legacy, coordinatorPhone:"неизвестно"}).coordinatorPhone, "");
  assert.equal(guestView({...legacy, hiddenBlocks:["COORDINATOR"]}).coordinatorPhone, "");
  assert.equal(legacy.coordinatorPhone, "8 (999) 123-45-67");
  assert.equal(legacy.coordinatorTelegram, privateValue);
});
test("Personal language overrides the default only when supported", () => {
  assert.equal(guestLanguage("EN", "RU"), "EN");
  assert.equal(guestLanguage(null, "ZH"), "ZH");
  assert.equal(guestLanguage("bad", "RU"), "RU");
});

const owner = {id:"test-owner", role:"USER", provider:"EMAIL"};
const version = "2028-01-01T10:00:00.000Z";
const uploadedPhoto = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
function freshSite() {
  globalThis.__vowlyOwner = owner;
  return globalThis.__vowlyRow = {
    id:"site-1", userId:owner.id, slug:"wedding-1", status:"DRAFT", theme:"EDITORIAL",
    heroImageDesktop:uploadedPhoto,
    pinCode:privateValue, guests:[{name:privateValue}], user:{telegramId:privateValue},
    publishedSnapshot:null, crewShareKey:null, publishedAt:null, defaultLanguage:"RU",
    designTheme:null, decorativeAsset:null, musicTrack:null, removeBranding:false,
    modules:[{ type:"RSVP", isEnabled:true },{type:"TIMELINE", isEnabled:true}],
    data:{
      updatedAt:new Date(version), weddingDate:new Date("2031-09-10T12:00Z"),
      partnerOneName:"Ирина", partnerTwoName:"Олег", ceremonyTime:"18:00",
      venueAddress:privateValue,
      customContent:JSON.stringify({ invitationText:"Ждём вас!", hiddenBlocks:["FAQ"] }),
      timeline:JSON.stringify([{id:"a", time:"19:20", title:"Ужин"}]),
    },
  };
}
function matches(row, where) {
  return Object.entries(where).every(([k,v]) =>
    k === "publishedSnapshot" && v?.equals === Prisma.DbNull ? row[k] === null : row[k] === v,
  );
}
const adminActions = [];
const db = globalThis.__vowlyDatabase = {
  adminAuditLog: {create: async ({data}) => adminActions.push(data.action)},
  $transaction: async fn => fn(db),
  platformContent: { findUnique: async () => null },
  crewTiming: { findMany: async () => draft.crewTimings },
  weddingSite: {
    findUnique: async ({where,select}) => {
      assert(!select.guests && !select.user && !select.orders);
      const row = globalThis.__vowlyRow;
      if (!matches(row, where)) return null;
      return Object.fromEntries(Object.keys(select).map(key=>[key,row[key]]));
    },
    findFirst: async args => db.weddingSite.findUnique(args),
    update: async ({where,data,select}) => {
      const row = globalThis.__vowlyRow;
      assert(matches(row, where));
      Object.assign(row, data, {publishedSnapshot:data.publishedSnapshot === Prisma.DbNull ? null : data.publishedSnapshot});
      return Object.fromEntries(Object.keys(select).map(key=>[key,row[key]]));
    },
    updateMany: async ({where,data}) => {
      const row = globalThis.__vowlyRow;
      if (!matches(row,where)) return {count:0};
      Object.assign(row,data);
      return {count:1};
    },
  },
};
const { readPreviewInvitation, readPublishedInvitation, preserveLegacyPublication } =
  await import("@/features/wedding/server/publication");
const { PATCH } = await import("../src/app/api/wedding-sites/[siteId]/route.ts");
const patch = (status, draftVersion) => PATCH(new Request("https://local.test/api/wedding-sites/site-1", {
  method:"PATCH", body:JSON.stringify({status,draftVersion}),
}), {params:Promise.resolve({siteId:"site-1"})});

async function publicationState(expectedStatus = 200, siteId = "site-1") {
  const { GET } = await import("../src/app/api/wedding-sites/[siteId]/publication-state/route.ts");
  const response = await GET(new Request(`https://local.test/api/wedding-sites/${siteId}/publication-state`), {
    params: Promise.resolve({ siteId }),
  });
  assert.equal(response.status, expectedStatus);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  const result = await response.json();
  assert.equal(JSON.stringify(result).includes(privateValue), false);
  return result;
}

test("publication state is owner/admin only, read-only and never returns snapshot or private fields", async t => {
  const row = freshSite();
  await patch("PUBLISHED");
  const unchanged = structuredClone(row);
  const read = t.mock.method(db.weddingSite, "findUnique");
  for (const actor of [null, { ...owner, id: "another-user" }]) {
    globalThis.__vowlyOwner = actor;
    assert.deepEqual(Object.keys(await publicationState(403)), ["error"]);
  }
  globalThis.__vowlyOwner = { id: "admin", role: "ADMIN" };
  await publicationState(404, "missing");
  assert.deepEqual(await publicationState(), {
    status: "PUBLISHED", publicPath: "/wedding/wedding-1", draftVersion: version,
    publishedAt: row.publishedAt.toISOString(), hasUnpublishedChanges: false, coverRequired: false,
  });
  for (const { arguments: [{ select }] } of read.mock.calls) {
    assert(!select.pinCode && !select.guests && !select.crewTimings && !select.crewShareKey);
  }
  assert.deepEqual(row, unchanged);
});

test("publication state compares the real guest view, not timestamps, slug, private fields or JSON key order", async () => {
  const row = freshSite();
  const draftState = {
    status: "DRAFT", publicPath: null, draftVersion: version,
    publishedAt: null, hasUnpublishedChanges: false, coverRequired: false,
  };
  assert.deepEqual(await publicationState(), draftState);
  await patch("PUBLISHED");
  const live = row.publishedSnapshot.invitation;
  live.platformContent = Object.fromEntries(Object.entries(live.platformContent).reverse());
  row.publishedSnapshot.crew[0].description = privateValue;
  row.pinCode = "5432";
  row.guests.push({ name: "Guest", inviteLanguage: "EN" });
  row.slug = "новое имя";
  row.data.venueAddress = "Private logistics only"; // MAP is disabled.
  row.data.faqItems = JSON.stringify([{ id: "q", question: "Hidden?", answer: "Yes" }]);
  row.data.updatedAt = new Date("2031-02-01T10:00:00Z");
  const draftVersion = row.data.updatedAt.toISOString();
  const clean = {
    ...draftState, status: "PUBLISHED", publicPath: "/wedding/" + encodeURIComponent(row.slug),
    publishedAt: row.publishedAt.toISOString(), draftVersion,
  };
  assert.deepEqual(await publicationState(), clean);
  row.data.partnerOneName = "Елена"; // Identical timestamp but different guest-facing content.
  assert.deepEqual(await publicationState(), { ...clean, hasUnpublishedChanges: true });
  row.data.partnerOneName = live.partnerOneName;
  assert.deepEqual(await publicationState(), clean);
  row.modules.push({ type: "MAP", isEnabled: true });
  assert.equal((await publicationState()).hasUnpublishedChanges, true);
  await patch("PUBLISHED", draftVersion);
  assert.deepEqual(await publicationState(), { ...clean, publishedAt: row.publishedAt.toISOString() });
  await patch("ARCHIVED");
  assert.deepEqual(await publicationState(), { ...draftState, status: "ARCHIVED", draftVersion });
});

test("publication state uses the publish photo guard and never freezes or exposes corrupt or legacy drafts", async () => {
  const row = freshSite();
  row.heroImageDesktop = null;
  assert.equal((await publicationState()).coverRequired, true);
  row.status = "PUBLISHED";
  const legacy = await publicationState();
  assert.equal(legacy.publicPath, "/wedding/wedding-1");
  assert.equal(legacy.coverRequired, false);
  assert.equal(legacy.hasUnpublishedChanges, false);
  assert.equal(row.publishedSnapshot, null);
  await patch("ARCHIVED");
  assert.equal((await publicationState()).coverRequired, false);
  row.theme = "CLASSIC";
  assert.equal((await publicationState()).coverRequired, true);
  row.theme = "PORCELAIN";
  assert.equal((await publicationState()).coverRequired, false);
  await patch("PUBLISHED");
  row.theme = "EDITORIAL";
  for (const invalid of [{ version: 1, invitation: {} }, { version: 2, invitation: privateValue }]) {
    row.publishedSnapshot = invalid;
    const state = await publicationState();
    assert.equal(state.publicPath, null);
    assert.equal(state.hasUnpublishedChanges, true);
    assert.equal(state.coverRequired, true);
    assert.deepEqual(row.publishedSnapshot, invalid);
  }
});

test("publication state masks database errors and cannot be cached on failure", async t => {
  freshSite();
  t.mock.method(db.weddingSite, "findUnique", async () => { throw new Error(privateValue); });
  assert.deepEqual(Object.keys(await publicationState(500)), ["error"]);
});

test("publish captures the checked draft, then only explicit re-publication updates the public page", async () => {
  const row = freshSite();
  assert.equal(await readPublishedInvitation(row),null);
  const draft = await readPreviewInvitation(row.id);
  assert.equal(draft.siteId,"quiz-draft");
  assert.equal(draft.partnerOneName,"Ирина");
  assert.equal((await patch("PUBLISHED","2030-01-01T00:00:00.000Z")).status,409);
  assert.equal(row.status,"DRAFT");
  const response = await patch("PUBLISHED",version);
  assert.equal(response.status,200);
  assert.equal((await response.json()).publicUrl,"https://local.test/wedding/wedding-1");
  const key = row.crewShareKey;
  assert.equal(key.length,43);
  const doc = await readPublishedInvitation(row);
  assert.equal(doc.timelineEvents[0].title,"Ужин");
  assert.equal(doc.moduleVisibility.RSVP,true);
  assert.equal(doc.currentTheme,"EDITORIAL");
  assert.equal(doc.invitationText,"Ждём вас!");
  assert.equal(JSON.stringify(doc).includes(privateValue),false);
  assert.deepEqual(doc.hiddenBlocks,["FAQ"]);
  assert.equal(doc.venueAddress,"");
  assert.equal(teamVenue(row.publishedSnapshot).venueAddress,privateValue);
  row.data.partnerOneName = "Елена";
  row.data.updatedAt = new Date("2028-01-01T10:01:00Z");
  assert.equal((await readPreviewInvitation(row.id)).partnerOneName,"Елена");
  assert.equal((await readPublishedInvitation(row)).partnerOneName,"Ирина");
  assert.equal((await patch("PUBLISHED",version)).status,409);
  assert.equal((await patch("PUBLISHED",row.data.updatedAt.toISOString())).status,200);
  assert.equal((await readPublishedInvitation(row)).partnerOneName,"Елена");
  assert.equal(row.crewShareKey,key);
  const archive = await patch("ARCHIVED");
  assert.equal((await archive.json()).publicUrl,null);
  assert.equal(await readPublishedInvitation(row),null);
  assert.equal(row.crewShareKey,null);
  assert.equal((await patch("PUBLISHED")).status,200);
  assert.notEqual(row.crewShareKey,key);
  assert.equal((await patch("DRAFT")).status,200);
  assert.equal(await readPublishedInvitation(row),null);
});

test("retired templates keep their design when publishing and republishing edits", async () => {
  for (const theme of ["FOLK", "VILLA_TOSCANA"]) {
    const row = freshSite();
    row.theme = theme;
    row.data.customContent = JSON.stringify({ designPolicy: "TEMPLATE_TIERS" });
    if (theme === "VILLA_TOSCANA") row.heroImageDesktop = null;
    assert.equal((await patch("PUBLISHED")).status, 200);
    assert.equal((await readPublishedInvitation(row)).currentTheme, theme);
    row.data.partnerOneName = "Сергей";
    assert.equal((await patch("PUBLISHED")).status, 200);
    const live = await readPublishedInvitation(row);
    assert.equal(live.currentTheme, theme);
    assert.equal(live.partnerOneName, "Сергей");
  }
});

test("legacy snapshots retain their own styling until explicit publication of the new template policy", async () => {
  const row = freshSite();
  row.theme = "FOLK";
  row.data.customContent = JSON.stringify({ timerStyle: "TILES", calendarStyle: "STRIP" });
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal("designPolicy" in (await readPublishedInvitation(row)), false);
  row.data.customContent = JSON.stringify({ designPolicy: "TEMPLATE_TIERS" });
  assert.equal((await readPreviewInvitation(row.id)).designPolicy, "TEMPLATE_TIERS");
  assert.equal((await readPublishedInvitation(row)).timerStyle, "TILES");
  assert.equal("designPolicy" in (await readPublishedInvitation(row)), false);
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).designPolicy, "TEMPLATE_TIERS");
  row.data.customContent = JSON.stringify({ designPolicy: { secret: privateValue } });
  row.publishedSnapshot.invitation.designPolicy = { secret: privateValue };
  assert.equal("designPolicy" in (await readPreviewInvitation(row.id)), false);
  assert.equal("designPolicy" in (await readPublishedInvitation(row)), false);
});

test("private mix-ins stay in the draft; the published and previewed invitation use the active design only", async () => {
  const row = freshSite();
  const settings = { designPolicy: "TEMPLATE_TIERS", customMusicDataUrl: privateValue, customMusicName: privateValue,
    customFont: { id: "x", name: privateValue, family: "Test", fileUrl: privateValue, format: "woff" },
    calendarStyle: "TICKET", timerStyle: "FLIP", coverFont: "CAVEAT" };
  row.data.customContent = JSON.stringify(settings);
  row.theme = "FOLK";
  const preview = await readPreviewInvitation(row.id);
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  const published = await readPublishedInvitation(row);
  for (const doc of [preview, row.publishedSnapshot.invitation, published]) {
    assert.equal(doc.designPolicy, "TEMPLATE_TIERS");
    assert.equal(JSON.stringify(doc).includes(privateValue), false);
    assert.equal(doc.calendarStyle, "AUTO");
    assert.equal(doc.timerStyle, "AUTO");
    assert.equal(doc.coverFont, null);
    assert.equal(doc.musicTrackUrl, preview.musicTrackUrl);
    assert.ok(doc.musicTrackUrl);
  }
  assert.deepEqual(JSON.parse(row.data.customContent), settings);
  row.theme = "EDITORIAL";
  const back = await readPreviewInvitation(row.id);
  assert.equal(back.calendarStyle, "TICKET");
  assert.equal(back.timerStyle, "FLIP");
  assert.equal(back.customMusicDataUrl, null);
  row.data.customContent = JSON.stringify({ ...settings, timerStyle: "CARVED", calendarStyle: "CARVED" });
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  const free = await readPublishedInvitation(row);
  assert.equal(free.calendarStyle, "AUTO");
  assert.equal(free.timerStyle, "AUTO");
});

test("published gallery order survives legacy snapshots, republishing, and hiding without leaking photos", async () => {
  const row = freshSite();
  const legacy = ["TIMELINE", "DRESS_CODE", "MAP", "TRANSFER", "WISHLIST", "COUNTDOWN", "COORDINATOR", "FAQ", "RSVP"];
  row.data.customContent = JSON.stringify({ blockOrder:legacy, galleryPhotos:[uploadedPhoto] });
  const first = ["WELCOME", "GALLERY", ...legacy];
  assert.deepEqual((await readPreviewInvitation(row.id)).blockOrder,first);
  assert.equal((await patch("PUBLISHED",version)).status,200);
  assert.deepEqual((await readPublishedInvitation(row)).blockOrder,first);
  row.publishedSnapshot.invitation.blockOrder = legacy;
  assert.deepEqual((await readPublishedInvitation(row)).blockOrder,first,"snapshot predates moveable Love Story");
  row.publishedSnapshot.invitation.blockOrder = [...legacy, "GALLERY"];
  assert.deepEqual((await readPublishedInvitation(row)).blockOrder, ["WELCOME", ...legacy, "GALLERY"]);
  row.publishedSnapshot.invitation.blockOrder = first;
  const moved = [...legacy, "WELCOME", "GALLERY"];
  row.data.customContent = JSON.stringify({ blockOrder:moved, galleryPhotos:[uploadedPhoto] });
  assert.deepEqual((await readPreviewInvitation(row.id)).blockOrder,moved);
  assert.deepEqual((await readPublishedInvitation(row)).blockOrder,first);
  assert.equal((await patch("PUBLISHED",version)).status,200);
  assert.deepEqual((await readPublishedInvitation(row)).blockOrder,moved);
  assert.deepEqual((await readPublishedInvitation(row)).galleryPhotos,[uploadedPhoto]);
  row.data.customContent = JSON.stringify({ blockOrder:moved, hiddenBlocks:["GALLERY"], galleryPhotos:[privateValue] });
  assert.equal((await patch("PUBLISHED",version)).status,200);
  assert.deepEqual((await readPublishedInvitation(row)).blockOrder,moved);
  assert.deepEqual((await readPublishedInvitation(row)).galleryPhotos,[]);
});

test("a legacy published page stays online; first save freezes its old version exactly once", async () => {
  const row = freshSite();
  row.status="PUBLISHED";
  assert.equal((await readPublishedInvitation(row)).partnerOneName,"Ирина");
  assert.equal(row.publishedSnapshot,null);
  await preserveLegacyPublication(row.id);
  row.data.partnerOneName="Новое имя";
  await preserveLegacyPublication(row.id);
  assert.equal((await readPublishedInvitation(row)).partnerOneName,"Ирина");
  row.publishedSnapshot={version:2};
  assert.equal(await readPublishedInvitation(row),null);
});

test("anonymous owners can publish; strangers cannot publish or archive", async () => {
  const row = freshSite();
  globalThis.__vowlyOwner={...owner,provider:"ANONYMOUS"};
  assert.equal((await patch("PUBLISHED")).status,200);
  assert.ok(row.publishedSnapshot);
  globalThis.__vowlyOwner = null;
  assert.equal((await patch("ARCHIVED")).status,403);
  globalThis.__vowlyOwner={...owner,id:"other",provider:"ANONYMOUS"};
  assert.equal((await patch("PUBLISHED")).status,403);
  assert.equal((await patch("ARCHIVED")).status,403);
  assert.equal(row.status,"PUBLISHED");
  const panel=readFileSync(new URL("features/studio/panels/publication-panel.tsx",root),"utf8");
  assert.doesNotMatch(panel,/Оплатить|СБП|Зарегистрироваться|AUTH_REQUIRED/);
  const page=readFileSync(new URL("app/wedding/[slug]/page.tsx",root),"utf8");
  assert.doesNotMatch(page,/guests: true|telegramProfile:|YandexMetrica/);
});

test("photo covers block first publication without an uploaded image; drafts and preview still work", async () => {
  for (const placeholder of [
    null, "", "   ", "data:image/svg+xml;charset=utf-8,%3Csvg%3E", "data:image/jpeg;base64,",
    "/vowly/editorial-couple.webp", "https://example.test/vowly/collection/alpine.webp",
  ]) {
    const row = freshSite();
    row.heroImageDesktop = placeholder;
    assert.equal((await readPreviewInvitation(row.id)).currentTheme, "EDITORIAL");
    assert.equal((await patch("PUBLISHED", "2029-01-01T00:00:00.000Z")).status, 409);
    const blocked = await patch("PUBLISHED",version);
    assert.equal(blocked.status, 422, String(placeholder));
    assert.equal((await blocked.json()).code, "PHOTO_REQUIRED");
    assert.equal(row.status, "DRAFT");
    assert.equal(row.crewShareKey, null);
    assert.equal(row.publishedSnapshot, null);
    assert.equal((await patch("ARCHIVED")).status, 200);
    assert.equal((await patch("PUBLISHED")).status, 422);
  }
});

test("mobile-only and legacy cover fields count, gallery photos do not", async () => {
  for (const field of ["heroImageMobile","coverPhoto"]) {
    const row = freshSite();
    row.heroImageDesktop = null;
    row.data.customContent = JSON.stringify({ galleryPhotos: [uploadedPhoto] });
    assert.equal((await patch("PUBLISHED")).status, 422);
    if (field === "coverPhoto") row.data.customContent = JSON.stringify({ coverPhoto: uploadedPhoto });
    else row.heroImageMobile = uploadedPhoto;
    assert.equal((await patch("PUBLISHED")).status, 200);
    assert.equal((await readPublishedInvitation(row))[field], uploadedPhoto);
  }
});

test("only the two illustration designs publish without a photo and changing to a photo design is guarded", async () => {
  for (const theme of ["BOTANICAL", "PORCELAIN"]) {
    const row = freshSite();
    row.heroImageDesktop = null;
    row.theme = theme;
    assert.equal((await patch("PUBLISHED")).status, 200);
    const key = row.crewShareKey;
    row.theme = "CLASSIC";
    assert.equal((await patch("PUBLISHED")).status, 422);
    assert.equal((await readPublishedInvitation(row)).currentTheme, theme);
    assert.equal(row.crewShareKey, key);
    row.heroImageMobile = uploadedPhoto;
    assert.equal((await patch("PUBLISHED")).status, 200);
    assert.equal((await readPublishedInvitation(row)).currentTheme, "CLASSIC");
  }
});

test("same previously published photo-free design is grandfathered, including after archive", async () => {
  const row = freshSite();
  row.heroImageDesktop = null;
  row.status = "PUBLISHED";
  assert.equal((await patch("PUBLISHED")).status, 200);
  assert.equal((await patch("PUBLISHED")).status, 200);
  row.theme = "CLASSIC";
  assert.equal((await patch("PUBLISHED")).status, 422);
  assert.equal((await patch("ARCHIVED")).status, 200);
  assert.equal(await readPublishedInvitation(row), null);
  assert.equal(JSON.stringify(row.publishedSnapshot).includes("Ирина"), false);
  assert.equal((await patch("PUBLISHED")).status, 422);
  row.theme = "EDITORIAL";
  assert.equal((await patch("PUBLISHED")).status, 200);
  assert.equal((await readPublishedInvitation(row)).currentTheme, "EDITORIAL");
});

test("a previous real portrait cannot be removed to obtain a legacy exemption, including after archive", async () => {
  const row = freshSite();
  assert.equal((await patch("PUBLISHED")).status, 200);
  const old = row.publishedSnapshot;
  row.heroImageDesktop = null;
  assert.equal((await patch("PUBLISHED")).status, 422);
  assert.deepEqual(row.publishedSnapshot, old);
  assert.equal((await readPublishedInvitation(row)).heroImageDesktop, uploadedPhoto);
  assert.equal((await patch("ARCHIVED")).status, 200);
  assert.equal(row.publishedSnapshot.previousPhotoFreeLegacy, false);
  assert.equal((await patch("PUBLISHED")).status, 422);
  row.publishedSnapshot = { version: 1, previousPublishedTheme: row.theme };
  assert.equal((await patch("PUBLISHED")).status, 422);
  row.heroImageDesktop = uploadedPhoto;
  assert.equal((await patch("PUBLISHED")).status, 200);
});

test("illustrated themes never deliver a hidden portrait to a guest", async () => {
  const row = freshSite();
  row.theme = "BOTANICAL";
  row.heroImageMobile = uploadedPhoto;
  row.data.customContent = JSON.stringify({ coverPhoto: uploadedPhoto });
  assert.equal((await patch("PUBLISHED")).status, 200);
  const live = await readPublishedInvitation(row);
  assert.equal(live.heroImageDesktop, null);
  assert.equal(live.heroImageMobile, null);
  assert.equal(live.coverPhoto, null);
  assert.equal(row.heroImageDesktop, uploadedPhoto);
});

test("admin archive preserves a live legacy photo-free design without preserving private media", async () => {
  const { PATCH: adminUpdate } = await import("../src/app/api/admin/sites/[siteId]/route.ts");
  const change = active => adminUpdate(new Request("https://local.test/api/admin/sites/site-1", {
    method:"PATCH", body:JSON.stringify({active}),
  }), {params:Promise.resolve({siteId:"site-1"})});
  const row = freshSite();
  row.heroImageDesktop = null;
  row.status = "PUBLISHED";
  globalThis.__vowlyAdmin = null;
  assert.equal((await change(false)).status,403);
  assert.deepEqual(adminActions, []);
  globalThis.__vowlyAdmin = {id:"test-admin", role:"ADMIN"};
  assert.equal((await change(false)).status,200);
  assert.equal(row.status,"ARCHIVED");
  assert.equal(row.publishedSnapshot.previousPhotoFreeLegacy,true);
  assert.equal((await change(true)).status,200);
  assert.deepEqual(adminActions, ["site.archive", "site.restore"]);
  assert.equal(row.status,"DRAFT");
  assert.equal((await patch("PUBLISHED")).status,200);
  globalThis.__vowlyAdmin = null;
});

test("mixed style survives theme changes and publishing; later edits do not alter the published snapshot", async () => {
  const row = freshSite();
  const focus = { x: .13, y: .20, width: .68, height: .33 };
  const mixed = { coverFont: "MARCK", coverLayout: "RIGHT", calendarStyle: "STRIP", timerStyle: "FLIP",
    coverFocusDesktop: focus };
  row.data.customContent = JSON.stringify(mixed);
  const fields = Object.keys(mixed);
  const readStyle = doc => Object.fromEntries(fields.map(key => [key, doc[key]]));
  assert.deepEqual(readStyle(await readPreviewInvitation(row.id)), mixed);
  row.theme = "CINEMA";
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.deepEqual(readStyle(await readPublishedInvitation(row)), mixed);
  row.data.customContent = JSON.stringify({ ...mixed, coverFont: "CAVEAT" });
  assert.equal((await readPreviewInvitation(row.id)).coverFont, "CAVEAT");
  assert.equal((await readPublishedInvitation(row)).coverFont, "MARCK");
});

test("publishing freezes both studio positions; switching designs never exposes a saved caption", async () => {
  const row = freshSite();
  const photoComposer = {
    palette: "INK", overlay: "SOFT", caption: "GLASS", textMode: "CUSTOM", customText: "Вместе",
    desktop: { x: .3, y: .4 }, mobile: { x: .6, y: .8 },
  };
  row.data.customContent = JSON.stringify({ photoComposer });
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  photoComposer.mobile.x = .2;
  row.data.customContent = JSON.stringify({ photoComposer });
  assert.equal((await readPreviewInvitation(row.id)).photoComposer.mobile.x, .2);
  assert.equal((await readPublishedInvitation(row)).photoComposer.mobile.x, .6);
  row.theme = "CITRUS";
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal(row.publishedSnapshot.invitation.photoComposer, undefined);
  assert.equal((await readPublishedInvitation(row)).photoComposer, undefined);
  assert.deepEqual(JSON.parse(row.data.customContent).photoComposer, photoComposer);
});

test("old projects keep template defaults; corrupt design options never override renderer styles", async () => {
  const row = freshSite();
  const legacy = await readPreviewInvitation(row.id);
  assert.equal(legacy.coverLayout, undefined);
  assert.equal(legacy.photoComposer, undefined);
  assert.equal(legacy.coverFont, null);
  assert.equal(legacy.calendarStyle, "AUTO");
  assert.equal(legacy.timerStyle, undefined);
  row.data.customContent = JSON.stringify({ coverFont: "bad", coverLayout: "bad", calendarStyle: "bad",
    coverFocusDesktop: { x: .9, y: .2, width: .2, height: .3 } });
  const clean = await readPreviewInvitation(row.id);
  assert.equal(clean.coverLayout, undefined);
  assert.equal(clean.coverFont, null);
  assert.equal(clean.calendarStyle, "AUTO");
  assert.equal(clean.coverFocusDesktop, null);
});

test("publishing two separate sources does not project an obsolete third cover photo", async () => {
  const row = freshSite();
  row.heroImageMobile = "/assets/phone.jpg";
  row.data.customContent = JSON.stringify({ coverPhoto: "/assets/obsolete.jpg" });
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  const live = await readPublishedInvitation(row);
  assert.equal(live.heroImageDesktop, uploadedPhoto);
  assert.equal(live.heroImageMobile, "/assets/phone.jpg");
  assert.equal(live.coverPhoto, null);
});

test("owner publication controls no longer offer hiding the signature, but previously saved choices survive", async () => {
  for (const file of ["features/studio/panels/publication-panel.tsx","app/dashboard/project-actions.tsx"]) {
    const source=readFileSync(new URL(file,root),"utf8");
    assert.doesNotMatch(source,/Скрыть подпись Vowly|\/branding\b/);
  }
  for (const existing of [false,true]) {
    const row=freshSite();
    row.removeBranding=existing;
    assert.equal((await patch("PUBLISHED")).status,200);
    assert.equal(publishedView(row.publishedSnapshot).removeBranding,existing);
    assert.equal(row.removeBranding,existing);
  }
});

test("Photo Studio upgrades chapters on explicit publication only, never on a read, legacy freeze or unrelated design", async () => {
  const row = freshSite();
  const free = { designPolicy: "TEMPLATE_TIERS" };
  row.data.customContent = JSON.stringify(free);
  row.status = "PUBLISHED"; // An old, SQL NULL publication.
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterIcons, undefined);
  await preserveLegacyPublication(row.id);
  assert.ok(row.publishedSnapshot);
  const old = structuredClone(row.publishedSnapshot);
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterIcons, undefined);
  assert.equal((await publicationState()).hasUnpublishedChanges, false);

  const composer = old.invitation.photoComposer;
  const setPack = chapterIcons => {
    row.data.customContent = JSON.stringify({ ...free, photoComposer: { ...composer, chapterIcons } });
  };
  setPack("INK"); // Explicitly choosing the default is an opt-in for this existing site.
  assert.equal((await publicationState()).hasUnpublishedChanges, true);
  assert.deepEqual(row.publishedSnapshot, old);
  row.data.customContent = JSON.stringify(free);
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterIcons, "INK");
  assert.equal((await publicationState()).hasUnpublishedChanges, false);
  assert.equal(row.data.customContent, JSON.stringify(free));
  assert.equal(publishedView(old).photoComposer.chapterIcons, undefined);

  let livePack = "INK";
  for (const pack of ["RELIEF", "PORCELAIN", "ETCHING", "NONE", "INK"]) {
    setPack(pack);
    assert.equal((await readPreviewInvitation(row.id)).photoComposer.chapterIcons, pack);
    assert.equal((await publicationState()).hasUnpublishedChanges, true);
    assert.equal((await readPublishedInvitation(row)).photoComposer.chapterIcons, livePack);
    assert.equal((await patch("PUBLISHED", version)).status, 200);
    assert.equal((await readPublishedInvitation(row)).photoComposer.chapterIcons, pack);
    assert.equal((await publicationState()).hasUnpublishedChanges, false);
    livePack = pack;
  }

  row.theme = "FOLK";
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer, undefined);
  row.theme = "EDITORIAL";
  row.data.customContent = JSON.stringify({ photoComposer: composer }); // Pre-tier editorial.
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterIcons, undefined);
});

test("Photo Studio drops the decorative caption plate only on explicit publication", async () => {
  const row = freshSite();
  const free = { designPolicy: "TEMPLATE_TIERS" };
  row.data.customContent = JSON.stringify(free);
  const projected = await readPreviewInvitation(row.id);
  const photoComposer = { ...projected.photoComposer, caption: "GLASS", chapterIcons: "INK" };
  row.data.customContent = JSON.stringify({ ...free, photoComposer });
  row.status = "PUBLISHED"; // Simulate an existing pre-snapshot invitation.
  assert.equal((await readPublishedInvitation(row)).photoComposer.caption, "GLASS");
  await preserveLegacyPublication(row.id);
  const before = structuredClone(row.publishedSnapshot);
  assert.equal(publishedView(before).photoComposer.caption, "GLASS");
  assert.equal((await publicationState()).hasUnpublishedChanges, true);
  assert.deepEqual(row.publishedSnapshot, before);
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer.caption, "PLAIN");
  assert.equal((await publicationState()).hasUnpublishedChanges, false);
  assert.deepEqual(JSON.parse(row.data.customContent).photoComposer, photoComposer);
  row.data.customContent = JSON.stringify({ photoComposer }); // Legacy layout is still reproducible.
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer.caption, "GLASS");
});

test("Photo Studio section finishes preserve an existing live design and only publish the selected finish", async () => {
  const row = freshSite();
  const free = { designPolicy: "TEMPLATE_TIERS" };
  row.data.customContent = JSON.stringify(free);
  const base = (await readPreviewInvitation(row.id)).photoComposer;
  const setFinish = chapterFinish => {
    row.data.customContent = JSON.stringify({ ...free, photoComposer: { ...base, chapterIcons: "NONE", chapterFinish } });
  };
  setFinish();
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterFinish, undefined);
  const publishedLine = structuredClone(row.publishedSnapshot);
  setFinish("PAPER");
  assert.equal((await readPreviewInvitation(row.id)).photoComposer.chapterFinish, "PAPER");
  assert.equal((await publicationState()).hasUnpublishedChanges, true);
  assert.deepEqual(row.publishedSnapshot, publishedLine);
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterFinish, undefined);
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterFinish, "PAPER");
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterIcons, "NONE");
  assert.equal((await publicationState()).hasUnpublishedChanges, false);
  setFinish("LINE");
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer.chapterFinish, undefined);
  assert.equal((await publicationState()).hasUnpublishedChanges, false);
  setFinish("LACE");
  row.theme = "FOLK";
  assert.equal((await patch("PUBLISHED", version)).status, 200);
  assert.equal((await readPublishedInvitation(row)).photoComposer, undefined);
  assert.equal(JSON.parse(row.data.customContent).photoComposer.chapterFinish, "LACE");
});

test("Venue photos are public on every template only when its location block is visible", () => {
  const venuePhoto = "/images/test-venue.webp";
  for (const currentTheme of ["EDITORIAL", "FOLK", "WHISPER", "MINIMAL", "CINEMA"]) {
    const site = {...draft, currentTheme, venuePhoto};
    assert.equal(guestView(site).venuePhoto, venuePhoto, currentTheme);
    assert.equal(guestView({...site, moduleVisibility:{...site.moduleVisibility, MAP:false}}).venuePhoto, undefined);
    assert.equal(guestView({...site, platformContent:{...site.platformContent, mapEnabled:false}}).venuePhoto, undefined);
    const saved = {version:1, invitation:guestView(site)};
    assert.equal(publishedView(saved).venuePhoto, venuePhoto);
  }
  assert.equal(guestView({...draft, venuePhoto:"/vowly/whisper/venue-demo.webp"}).venuePhoto, undefined);
});

test("Villa guest snapshots exclude all catalog photo slots without stripping genuine uploads", () => {
  const match = "/vowly/villa/demo-couple.jpg";
  const legitimate = "/wedding-uploads/villa-2027.webp";
  const submitted = { ...draft, currentTheme:"VILLA_TOSCANA", heroImageDesktop:match,
    heroImageMobile:"/vowly/folk/portrait.webp?preview=1", coverPhoto:legitimate,
    venuePhoto:"https://cdn.example.test/files/demo-venue.jpg",
    galleryPhotos:[match, legitimate, "/vowly/whisper/story-vase.webp",
      "/vowly/villa/portrait.webp", "/vowly/villa/narrative/arch-mobile.webp",
      "https://example.test/vowly/villa/courtyard.webp?preview=1"],
    dressMoodboard:[legitimate, "/vowly/folk/demo/dress.svg"],
    coordinatorName:"Координатор", coordinatorPhoto:match, postWeddingAutoEnabled:true,
    postWeddingHeroImage:"https://cdn.example.test/demo-horizontal.jpg" };
  const doc = guestView(submitted);
  assert.equal(doc.heroImageDesktop,null);
  assert.equal(doc.heroImageMobile,null);
  assert.equal(doc.coverPhoto,legitimate);
  assert.equal(doc.venuePhoto,undefined);
  assert.deepEqual(doc.galleryPhotos,[legitimate]);
  assert.deepEqual(doc.dressMoodboard,[legitimate]);
  assert.equal(doc.coordinatorPhoto,null);
  assert.equal(doc.postWeddingHeroImage,null);
  const partial = publishedView({version:1,invitation:{...doc, galleryPhotos:[null,legitimate], dressMoodboard:undefined, coordinatorPhoto:123}});
  assert.deepEqual(partial.galleryPhotos,[legitimate]);
  assert.deepEqual(partial.dressMoodboard,[]);
  assert.equal(partial.coordinatorPhoto,null);
  assert.equal(submitted.heroImageDesktop,match);
  assert.equal(guestView({...submitted,currentTheme:"FOLK"}).heroImageDesktop,match);
});

test("Only the chosen author edition survives publication and a guest reload", () => {
  const author = {...draft, minimalEdition:"ALBUM", russianEdition:"BOOK"};
  for (const currentTheme of ["WHISPER","FIREBIRD","EDITORIAL"]) {
    const invitation = guestView({...author,currentTheme});
    const live = publishedView(JSON.parse(JSON.stringify({version:1,invitation})));
    assert.equal(live.minimalEdition, currentTheme==="WHISPER"?"ALBUM":undefined);
    assert.equal(live.russianEdition, currentTheme==="FIREBIRD"?"BOOK":undefined);
  }
  assert.equal(guestView({...draft,currentTheme:"WHISPER",minimalEdition:undefined}).minimalEdition,undefined);
});

for (const design of ["WIND", "SVET", "KADR", "VOW", "TABLE", "WINDOWS", "KISS", "LAKE", "BLOOM", "LUNA", "VINYL", "RECORD", "IRIS", "VOLGA", "SWEET", "RIVIERA", "BLUE", "HYDRANGEA", "LILAC", "PARTY", "EMBOSS", "TEREM", "SCARF"]) test(`${design} publishes without a photo without exempting subsequent portrait templates`, async () => {
  const row = freshSite();
  row.heroImageDesktop = null;
  const policy = {designPolicy:"TEMPLATE_TIERS"};
  row.data.customContent = JSON.stringify(policy);
  const base = (await readPreviewInvitation(row.id)).photoComposer;
  const select = edition => {
    row.data.customContent = JSON.stringify({...policy,photoComposer:{...base,edition}});
  };
  select(design);
  assert.equal((await publicationState()).coverRequired,false);
  assert.equal((await patch("PUBLISHED")).status,200);
  assert.equal((await readPublishedInvitation(row)).photoComposer.edition,design);
  select("PAPER");
  assert.equal((await publicationState()).coverRequired,true);
});
