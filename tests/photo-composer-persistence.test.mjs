import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Exercise both handlers, editor state, the draft mapper and guest projection
// against a single isolated row. No session cookies, network or real guests.
const stubs = new Map([
  ["next/server", "export const NextResponse=Response, after=()=>{}"],
  ["@/lib/auth/session", "export const getCurrentUser=async()=>({id:'owner'}), isSiteOwnerOrAdmin=async()=>true, setSessionCookie=()=>{};"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin=async()=>globalThis.__studioAdmin;"],
  ["@/lib/prisma", "export const prisma=globalThis.__studioDb;"],
  ["@/features/notifications/server/send-wedding-welcome-email", "export const sendWeddingWelcomeEmail=()=>{throw Error('No email expected')};"],
]);
registerHooks({
  resolve(s, context, next) {
    if (stubs.has(s)) return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(stubs.get(s)) };
    if (s.startsWith("@/")) return { shortCircuit: true, url: new URL("../src/" + s.slice(2) + ".ts", import.meta.url).href };
    if (s === "./creation-limit") return next(s + ".ts", context);
    return next(s, context);
  },
});
let row;
const db = globalThis.__studioDb = {
  $transaction: fn => fn(db),
  systemSetting: { findUnique: async () => null, findMany: async () => [] },
  platformContent: { findUnique: async () => null },
  crewTiming: { findMany: async () => row.crewTimings },
  weddingSite: {
    create: async ({ data }) => row = {
      ...data, id: "site", status: "DRAFT", modules: data.modules.create, musicTrackId: null, guests: [], crewTimings: [],
      data: { ...data.data.create, mapLatitude: null, mapLongitude: null, updatedAt: new Date("2031-02-01T00:00:00Z") },
    },
    findUnique: async () => row,
    findFirst: async () => null,
    update: async ({ data }) => {
      Object.assign(row, data, { crewTimings: [] });
      return row;
    },
  },
  weddingData: {
    findUnique: async () => ({ ...row.data, weddingSite:{theme:row.theme, status:row.status} }),
    updateMany: async ({ data }) => {
      Object.assign(row.data, data);
      return { count: 1 };
    },
  },
};
const { POST } = await import("@/app/api/wedding-sites/route");
const { PATCH } = await import("@/app/api/wedding-sites/[siteId]/content/route");
const { getWeddingBuilderData } = await import("@/features/constructor/server/get-wedding-builder-data");
const { defaultPhotoComposer } = await import("@/features/constructor/lib/photo-composer");
const { defaultPhotoChapterIcons } = await import("@/features/constructor/lib/photo-chapters");
const freshPhotoComposer = { ...defaultPhotoComposer, textMode:"NAMES", edition:"MINIMAL", overlay: "BALANCED", palette: "LAKE", lettering: "JOURNAL", chapterFinish: "JOURNAL", chapterIcons: defaultPhotoChapterIcons };
const { useWeddingStore: store } = await import("@/features/constructor/model/wedding-store");
const { editorContent } = await import("@/features/constructor/lib/persist-site-extras");
const { readPreviewInvitation } = await import("@/features/wedding/server/publication");
const { publishedView } = await import("@/features/wedding/server/publication-policy");

const composer = {
  palette: "OLIVE", caption: "PAPER", overlay: "DEEP", textMode: "CUSTOM", customText: "Наш день\nв июле",
  mobile: { x: 0.1, y: 1 }, desktop: { x: 0.8, y: 0 },
};
function requestCreation(theme, templateStyle, extra) {
  return POST(new Request("https://example.test/api/wedding-sites", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      partnerOneName: "Лев", partnerTwoName: "Рита", weddingDate: "2031-07-07", ceremonyTime: "16:00",
      modules: [], acceptedTerms: true, theme, templateStyle, ...extra,
    }),
  }));
}
async function create(theme = "EDITORIAL", templateStyle = "photo-studio", extra = {}) {
  const response = await requestCreation(theme, templateStyle, extra);
  assert.equal(response.status, 201);
  return getWeddingBuilderData(row.id);
}
function save(content) {
  return PATCH(new Request("https://example.test/api/wedding-sites/site/content", {
    method: "PATCH", body: JSON.stringify({ draftVersion: row.data.updatedAt.toISOString(), ...content }),
  }), { params: Promise.resolve({ siteId: row.id }) });
}

test("Sea uses the pier for new invitations without upgrading saved links", async () => {
  const draft = await create("EDITORIAL","more-na-dvoih");
  assert.equal(draft.photoComposer.seaEdition, "PIER");
  store.getState().initialize(draft);
  const footerPhoto = "data:image/jpeg;base64,/9j/" + "abcd".repeat(12);
  store.setState({ footerPhoto });
  const content = editorContent(store.getState());
  assert.equal((await save(content)).status,200);
  const preview = await readPreviewInvitation(row.id);
  assert.equal(preview.photoComposer.seaEdition, "PIER");
  assert.equal(preview.footerPhoto,footerPhoto);
  assert.equal((await save({...content,hiddenBlocks:["FOOTER"]})).status,200);
  assert.equal((await readPreviewInvitation(row.id)).footerPhoto,undefined);
  const legacy = {...content.photoComposer};
  delete legacy.seaEdition;
  assert.equal((await save({...content,photoComposer:legacy})).status,200);
  const original = await readPreviewInvitation(row.id);
  assert.equal(original.photoComposer.edition,"SEA");
  assert.equal(original.photoComposer.seaEdition,undefined);
  assert.equal(original.footerPhoto,undefined);
});

test("Flash keeps the final photo private when hidden or switched, and saves the photo treatment", async () => {
  const draft = await create("EDITORIAL","vspyshka");
  assert.equal(draft.photoComposer.flashEdition, "LAB");
  assert.equal(draft.photoComposer.colorPhotos, undefined);
  store.getState().initialize(draft);
  const footerPhoto = "data:image/jpeg;base64,/9j/" + "abcd".repeat(12);
  store.setState({ footerPhoto, photoComposer: {...draft.photoComposer, colorPhotos:true} });
  const content = editorContent(store.getState());
  assert.equal((await save({...content, footerPhoto:"/invitations/flash/kiss.webp"})).status,400);
  assert.equal((await save(content)).status,200);
  const owner = await getWeddingBuilderData(row.id);
  const shown = await readPreviewInvitation(row.id);
  assert.equal(owner.footerPhoto,footerPhoto);
  assert.equal(shown.footerPhoto,footerPhoto);
  assert.equal(shown.photoComposer.colorPhotos,true);
  assert.equal(shown.postWeddingHeroImage,null);
  assert.equal((await save({...content, hiddenBlocks:["FOOTER"], footerPhoto:undefined})).status,200);
  assert.equal((await readPreviewInvitation(row.id)).footerPhoto,undefined);
  assert.equal((await save({...content, photoComposer:{...content.photoComposer,edition:"PARTY"}, footerPhoto:undefined})).status,200);
  const party = await readPreviewInvitation(row.id);
  assert.equal(party.footerPhoto,undefined);
  assert.equal(party.photoComposer.colorPhotos,true);
  assert.equal((await getWeddingBuilderData(row.id)).footerPhoto,footerPhoto);
  assert.equal((await save({...content, footerPhoto:null, photoComposer:{...content.photoComposer,colorPhotos:false}})).status,200);
  assert.equal((await getWeddingBuilderData(row.id)).footerPhoto,null);
  assert.equal((await readPreviewInvitation(row.id)).photoComposer.colorPhotos,false);
  store.getState().initialize({...draft,footerPhoto});
  const old = {...draft};
  delete old.footerPhoto;
  store.getState().initialize(old);
  assert.equal(store.getState().footerPhoto,null);
});

test("choosing a new recording keeps the catalog ID without changing old invitations", async () => {
  const { weddingTracks } = await import("@/features/constructor/lib/wedding-tracks");
  const track = weddingTracks.find(track => track.id === "vowly-suite-dew");
  const original = "/vowly/audio/suite-dew.mp3";
  const encore = "/vowly/audio/encore/suite-dew.mp3";
  await create();
  row.musicTrackId = track.id;
  row.musicTrack = { ...track, fileUrl: original };
  store.getState().initialize(await getWeddingBuilderData(row.id));
  store.getState().setMusicTrack(row.musicTrack);
  assert.equal((await save(editorContent(store.getState()))).status, 200);
  const oldView = await readPreviewInvitation(row.id);
  assert.equal(oldView.musicTrackUrl, original);
  for (const edition of ["romance", "sunrise"]) {
    const previous = "/vowly/audio/" + edition + "/suite-dew.mp3";
    store.getState().setMusicTrack({ ...track, fileUrl: previous });
    assert.equal((await save(editorContent(store.getState()))).status, 200);
    store.getState().initialize(await getWeddingBuilderData(row.id));
    assert.equal(store.getState().musicTrackUrl, previous);
    assert.equal((await save(editorContent(store.getState()))).status, 200);
    assert.equal((await readPreviewInvitation(row.id)).musicTrackUrl, previous);
  }
  store.getState().setMusicTrack(track);
  assert.equal((await save(editorContent(store.getState()))).status, 200);
  assert.equal(row.musicTrackId, track.id);
  assert.equal((await getWeddingBuilderData(row.id)).musicTrackUrl, encore);
  assert.equal((await readPreviewInvitation(row.id)).musicTrackUrl, encore);
  assert.equal(oldView.musicTrackUrl, original);
});

test("gallery positions follow individual copies through reorder, deletion, saving and publication", async () => {
  const draft = await create("EDITORIAL","barhatny-sezon");
  store.getState().initialize(draft);
  const edit = store.getState();
  edit.addGalleryPhotos(["/same.webp","/remove.webp","/same.webp"]);
  const left = {x: 0, y: 50}, right = {x: 93, y: 50};
  edit.setGalleryFocus(0,left);
  edit.setGalleryFocus(2,right);
  edit.reorderGalleryPhotos(2,0);
  edit.removeGalleryPhoto(2);
  const payload = editorContent(store.getState());
  assert.deepEqual(payload.galleryFocus,[right,left]);
  assert.equal((await save(payload)).status,200);
  assert.deepEqual((await getWeddingBuilderData(row.id)).galleryFocus,[right,left]);
  assert.deepEqual((await readPreviewInvitation(row.id)).galleryFocus,[right,left]);
  assert.equal((await save({...payload,galleryFocus:[{x:101,y:0}]})).status,400);
  assert.equal((await save({...payload,hiddenBlocks:["GALLERY"]})).status,200);
  assert.equal((await readPreviewInvitation(row.id)).galleryFocus,undefined);
  store.getState().initialize(draft);
  assert.ok(!store.getState().galleryFocus?.length);
});

test("calendar and countdown can move and hide independently after saving", async () => {
  const draft = await create("EDITORIAL","more-na-dvoih");
  assert.deepEqual(draft.blockOrder.slice(0,5),["WELCOME","CALENDAR","GALLERY","MAP","TIMELINE"]);
  assert.deepEqual(draft.blockOrder.slice(-3),["RSVP","FAQ","COUNTDOWN"]);
  store.getState().initialize(draft);
  store.getState().reorderBlocks("CALENDAR","MAP");
  store.getState().toggleExtraBlock("CALENDAR");
  assert.equal((await save(editorContent(store.getState()))).status,200);
  const reopened = await readPreviewInvitation(row.id);
  assert.deepEqual(reopened.blockOrder.slice(0,4),["WELCOME","GALLERY","MAP","CALENDAR"]);
  assert.ok(reopened.hiddenBlocks.includes("CALENDAR"));
  assert.equal(reopened.moduleVisibility.COUNTDOWN,true);
});

test("Welcome stays below the cover, dates move and a new coordinator starts hidden", async () => {
  const { designOrder } = await import("@/invitations/presets");
  const draft = await create("EDITORIAL","in-frame");
  assert.ok(draft.hiddenBlocks.includes("COORDINATOR"));
  const rest = draft.blockOrder.filter(code => code !== "WELCOME");
  store.getState().initialize({...draft, blockOrder:[...rest, "WELCOME"]});
  const expected = ["WELCOME", ...rest];
  assert.deepEqual(designOrder(store.getState()), expected);
  store.getState().reorderBlocks("WELCOME","GALLERY");
  store.getState().reorderBlocks("MAP","WELCOME");
  assert.deepEqual(designOrder(store.getState()), expected);
  store.getState().reorderBlocks("COUNTDOWN","GALLERY");
  store.getState().toggleExtraBlock("COORDINATOR");
  assert.equal((await save(editorContent(store.getState()))).status,200);
  const reopened = await readPreviewInvitation(row.id);
  assert.deepEqual(reopened.blockOrder.slice(0,4),["WELCOME","CALENDAR","COUNTDOWN","GALLERY"]);
  assert.ok(!reopened.hiddenBlocks.includes("COORDINATOR"));
});

test("Kiss starts blank, keeps the calendar hidden and preserves a moved countdown through design switches", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const { rendererFor } = await import("@/invitations/registry");
  const { composerForDesign } = await import("@/features/studio/design-proof");
  const draft = await create("EDITORIAL","gorko");
  assert.equal(draft.photoComposer.edition,"KISS");
  assert.deepEqual(draft.blockOrder,["WELCOME","CALENDAR","COUNTDOWN","GALLERY","TIMELINE","MAP","TRANSFER",
    "DRESS_CODE","WISHLIST","FAQ","COORDINATOR","RSVP"]);
  assert.doesNotMatch(JSON.stringify(draft),/invitations\/kiss\/|Дорогие Аня и Ваня/);
  assert.equal(draft.photoComposer.soundtrack ?? false,false);
  store.getState().initialize(draft);
  store.getState().toggleExtraBlock("CALENDAR");
  store.getState().reorderBlocks("COUNTDOWN","MAP");
  store.setState({storyText:"Мы встретились на концерте.", photoComposer:{...draft.photoComposer,vowStoryIntro:true}});
  const content = editorContent(store.getState());
  assert.equal((await save({...content,heroImageDesktop:"/invitations/kiss/couple.webp"})).status,400);
  for (const edition of ["KISS","TABLE","KISS"]) {
    const editor = store.getState();
    editor.setPhotoComposer(composerForDesign(editor.photoComposer,edition));
    assert.equal((await save(editorContent(store.getState()))).status,200);
    const reopened = await readPreviewInvitation(row.id);
    assert.equal(rendererFor(reopened),edition.toLowerCase());
    assert.deepEqual(reopened.blockOrder.slice(0,6),["WELCOME","CALENDAR","GALLERY","TIMELINE","MAP","COUNTDOWN"]);
    const invite = toInvitation(reopened,{},null,"",false,false);
    assert.equal(invite.portrait,undefined);
    assert.equal(invite.message,content.storyText);
    assert.equal(invite.chapters.includes("CALENDAR"),false);
    assert.ok(invite.chapters.includes("COUNTDOWN"));
    store.getState().initialize(await getWeddingBuilderData(row.id));
  }
});

for (const [edition,slug,opening,closing,example] of [
  ["LUNA","do-luny-i-obratno",["CALENDAR","GALLERY"],["RSVP","FAQ","COUNTDOWN"],"Лена и Артём!"],
  ["WINDOWS","okna-naprotiv",["GALLERY","CALENDAR"],["RSVP","COUNTDOWN"],"Дорогие Даша и Миша"],
  ["BLOOM","v-tsvetu",["CALENDAR","GALLERY"],["COUNTDOWN","RSVP"],"Лена и Артём!"],
  ["LAKE","dva-lebedya",["GALLERY","CALENDAR"],["COUNTDOWN","RSVP"],"Лена и Костя!"],
]) test(edition+" starts blank and keeps the couple’s content through saving, reordering and switching designs", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const { coverSources } = await import("@/features/constructor/lib/cover-sources");
  const draft = await create("EDITORIAL",slug);
  const render = (data,guest=null) => toInvitation(data,coverSources(data),guest,"",false,false);
  assert.equal(draft.photoComposer.edition,edition);
  const middle = edition === "LUNA"
    ? ["MAP","TIMELINE","DRESS_CODE","WISHLIST","COORDINATOR","TRANSFER"]
    : ["TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ"];
  assert.deepEqual(draft.blockOrder,["WELCOME",...opening,...middle,...closing]);
  const folder = "/invitations/"+edition.toLowerCase()+"/";
  assert.ok(!JSON.stringify(draft).includes(folder));
  assert.ok(!JSON.stringify(draft).includes(example));
  assert.equal(render(draft).portrait,undefined);
  assert.equal(draft.photoComposer.soundtrack ?? false,false);
  store.getState().initialize(draft);
  store.getState().reorderBlocks("RSVP","GALLERY");
  const cropMobile = {x:.35,y:.25,zoom:1.75};
  const storyText = "Соседи позвали нас на чай.";
  const invitationText = "Будем рады видеть вас!";
  const photoComposer = {...draft.photoComposer,cropMobile,vowStoryIntro:true};
  store.setState({heroImageDesktop:"/wide.jpg",heroImageMobile:"/phone.jpg",galleryPhotos:["/us.jpg"],photoComposer,storyText,invitationText});
  const payload = editorContent(store.getState());
  assert.equal((await save({...payload,heroImageDesktop:folder+"couple.webp"})).status,400);
  assert.equal((await save({...payload,heroImageMobile:"https://example.org"+folder+"couple.webp?v=2"})).status,400);
  assert.equal((await save({...payload,venuePhoto:folder+"venue.webp"})).status,400);
  assert.equal((await save(payload)).status,200);
  const reopened = await readPreviewInvitation(row.id);
  assert.deepEqual(reopened.blockOrder.slice(0,4),["WELCOME",...opening.flatMap(code=>code==="GALLERY"?["RSVP",code]:[code])]);
  assert.deepEqual(reopened.photoComposer.cropMobile,cropMobile);
  assert.equal(render(reopened).portrait.url,"/wide.jpg");
  assert.equal(render(reopened).mobilePortrait.url,"/phone.jpg");
  assert.deepEqual(render(reopened).gallery,["/us.jpg"]);
  assert.equal(render(reopened).message,storyText);
  assert.equal(render(reopened).storyText,undefined);
  const guest = {name:"Иван", personalLetter:"Мы познакомились благодаря тебе."};
  assert.equal(render(reopened,guest).message,guest.personalLetter);
  assert.equal(render(reopened,guest).storyText,storyText);
  for (const edition of ["TABLE","SVET","KISS","LAKE","BLOOM","LUNA","WINDOWS"]) {
    assert.equal((await save({...payload,photoComposer:{...photoComposer,edition}})).status,200);
    const next = await readPreviewInvitation(row.id);
    assert.deepEqual(next.blockOrder,reopened.blockOrder);
    assert.equal(render(next,guest).message,guest.personalLetter);
    assert.equal(render(next).message,storyText);
  }
  assert.equal((await getWeddingBuilderData(row.id)).invitationText,invitationText);
});

test("Table starts with no sample photos and remembers a custom order, mobile crop and story preference", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const draft = await create("EDITORIAL","vashe-mesto");
  assert.equal(draft.photoComposer.edition,"TABLE");
  assert.deepEqual(draft.blockOrder,["WELCOME","CALENDAR","MAP","TRANSFER","TIMELINE","DRESS_CODE","GALLERY",
    "WISHLIST","COORDINATOR","RSVP","FAQ","COUNTDOWN"]);
  assert.doesNotMatch(JSON.stringify(draft),/invitations\/table\//);
  const { coverSources } = await import("@/features/constructor/lib/cover-sources");
  const invitation = (data,guest=null) => toInvitation(data,coverSources(data),guest,"",false,false);
  assert.equal(invitation(draft).portrait,undefined);
  store.getState().initialize(draft);
  store.getState().reorderBlocks("TIMELINE","MAP");
  const cropMobile = {x:.5,y:.25,zoom:1.5};
  const storyText = "Наше первое свидание было в кино.";
  const photoComposer = {...draft.photoComposer,cropMobile,vowStoryIntro:true};
  store.setState({heroImageDesktop:"/wide.jpg",heroImageMobile:"/phone.jpg",photoComposer,storyText,invitationText:"Общее приглашение"});
  const payload = editorContent(store.getState());
  assert.equal((await save({...payload,heroImageDesktop:"/invitations/table/couple.webp"})).status,400);
  assert.equal((await save(payload)).status,200);
  const reopened = await readPreviewInvitation(row.id);
  assert.deepEqual(reopened.blockOrder.slice(0,5),["WELCOME","CALENDAR","TIMELINE","MAP","TRANSFER"]);
  assert.equal(invitation(reopened).portrait.url,"/wide.jpg");
  assert.equal(invitation(reopened).mobilePortrait.url,"/phone.jpg");
  assert.deepEqual(reopened.photoComposer.cropMobile,cropMobile);
  assert.equal(reopened.photoComposer.vowStoryIntro,true);
  assert.equal(reopened.invitationText,"");
  assert.equal(invitation(reopened).message,storyText);
  assert.equal(invitation(reopened).storyText,undefined);
  const guest = {name:"Иван", personalLetter:"До встречи за нашим столом!"};
  assert.equal(invitation(reopened,guest).message,guest.personalLetter);
  assert.equal(invitation(reopened,guest).storyText,storyText);
  assert.equal((await getWeddingBuilderData(row.id)).invitationText,"Общее приглашение");
});

test("Vow starts with blank stationery and preserves captions, crops and a custom order only where applicable", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const { vowLineLimit } = await import("@/features/constructor/lib/photo-composer");
  const layout = {phone3:{names:{size:92}}};
  db.systemSetting.findMany = async () => [{ key:"TEMPLATE_LAYOUT_VOW_V1", value: JSON.stringify({
    draft:{}, revision:1, releases:[{number:1, at:"2026-01-01", layout}],
  }) }];
  const draft = await create("EDITORIAL","do-vstrechi");
  db.systemSetting.findMany = async () => [];
  assert.deepEqual(draft.templateLayouts.VOW,layout);
  assert.equal(draft.photoComposer.edition,"VOW");
  assert.deepEqual(draft.blockOrder,["WELCOME","CALENDAR","TIMELINE","MAP","TRANSFER","DRESS_CODE","GALLERY",
    "WISHLIST","COORDINATOR","RSVP","FAQ","COUNTDOWN"]);
  const invitation = (data,after=false) => toInvitation(data,{},null,"",after,false);
  assert.deepEqual(invitation(draft).strip,[]);
  assert.equal(draft.photoComposer.vowLines,undefined);
  assert.doesNotMatch(JSON.stringify(draft),/invitations\/vow\//);
  store.getState().initialize(draft);
  store.getState().reorderBlocks("MAP","TIMELINE");
  const stripPhotos = ["/his.webp","/together.webp"];
  const stripCrops = [{x:0,y:.5},{x:.5,y:.5,zoom:2},{x:1,y:.3}];
  const vowLines = ["Я писала ему письмо","А я уже летел к ней"];
  const photoComposer = {...draft.photoComposer,stripCrops,vowLines,vowStoryIntro:true};
  const storyText = "Наше первое свидание было в кино.";
  store.setState({heroImageDesktop:"/hers.webp",stripPhotos,photoComposer,storyText,invitationText:"Общее приглашение"});
  const payload = editorContent(store.getState());
  assert.equal((await save({...payload,photoComposer:{...photoComposer,vowLines:["x".repeat(vowLineLimit+1),""]}})).status,400);
  assert.equal((await save({...payload,stripPhotos:["/invitations/vow/groom.webp"]})).status,400);
  assert.equal((await save(payload)).status,200);
  const reopened = await readPreviewInvitation(row.id);
  assert.deepEqual(reopened.templateLayouts.VOW,layout);
  assert.deepEqual(reopened.blockOrder.slice(0,4),["WELCOME","CALENDAR","MAP","TIMELINE"]);
  assert.deepEqual(invitation(reopened).strip.map(item=>item.url),["/hers.webp",...stripPhotos]);
  assert.equal(invitation(reopened).strip[1].zoom,2);
  assert.equal(invitation(reopened).strip[2].position,"100% 30%");
  assert.equal(reopened.photoComposer.vowStoryIntro,true);
  assert.equal(reopened.invitationText,"");
  assert.equal(invitation(reopened).message,storyText);
  assert.equal(invitation(reopened).storyText,undefined);
  assert.equal((await getWeddingBuilderData(row.id)).invitationText,"Общее приглашение");
  assert.deepEqual(invitation(reopened).vowLines,vowLines);
  assert.equal(invitation(reopened,true).vowLines,undefined);
  assert.equal(invitation(reopened,true).strip,undefined);
  for (const extra of [[],stripPhotos.slice(0,1)]) {
    assert.equal((await save({...payload,stripPhotos:extra})).status,200);
    const reduced = await readPreviewInvitation(row.id);
    assert.equal(invitation(reduced).strip.length,extra.length+1);
    assert.equal(reduced.photoComposer.vowLines,undefined);
    assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer.vowLines,vowLines);
  }
  for (const edition of ["KADR","SVET"]) {
    assert.equal((await save({...payload,photoComposer:{...photoComposer,edition}})).status,200);
    const other = await readPreviewInvitation(row.id);
    assert.equal(other.photoComposer.vowLines,undefined);
    assert.equal(other.photoComposer.vowStoryIntro,true);
    assert.equal(other.invitationText,"");
    assert.equal(invitation(other).message,storyText);
    assert.equal(invitation(other).storyText,undefined);
    assert.equal((await getWeddingBuilderData(row.id)).invitationText,"Общее приглашение");
    assert.deepEqual(other.blockOrder,reopened.blockOrder);
    assert.deepEqual(other.stripPhotos,edition==="KADR" ? stripPhotos : undefined);
  }
});

test("Kadr pins the opening and only shares extra frames in its own design", async () => {
  const { designOrder } = await import("@/invitations/presets");
  const pinned = { desktop1: { names: { size: 87, font: "Georgia" } } };
  db.systemSetting.findMany = async () => [{ key:"TEMPLATE_LAYOUT_KADR_V1", value: JSON.stringify({
    draft: { phone2: { date: { x: 12 } } }, revision: 3, releases: [{ number: 1, at: "2026-01-01", layout: pinned }],
  }) }];
  const draft = await create("EDITORIAL","eshche-kadr");
  db.systemSetting.findMany = async () => [];
  assert.deepEqual(draft.templateLayout, pinned);
  assert.equal(draft.photoComposer.edition,"KADR");
  store.getState().initialize(draft);
  const order = designOrder(draft);
  assert.deepEqual(order.slice(0,4),["WELCOME","CALENDAR","GALLERY","MAP"]);
  store.getState().reorderBlocks("MAP","WELCOME");
  assert.deepEqual(designOrder(store.getState()),order);
  store.getState().reorderBlocks("COUNTDOWN","RSVP");
  assert.deepEqual(designOrder(store.getState()).slice(-3),["COUNTDOWN","RSVP","FAQ"]);
  store.getState().reorderBlocks("TIMELINE","GALLERY");
  assert.equal(store.getState().blockOrder[2],"TIMELINE");
  const stripPhotos = ["/second.webp","/third.webp"];
  const stripCrops = [{x:0,y:.5},{x:.5,y:.5,zoom:2},{x:1,y:.3}];
  store.setState({heroImageDesktop:"/first.webp",stripPhotos,photoComposer:{...draft.photoComposer,stripCrops}});
  const content = editorContent(store.getState());
  assert.equal((await save({...content,stripPhotos:[...stripPhotos,"/extra.webp"]})).status,400);
  assert.equal((await save(content)).status,200);
  assert.deepEqual((await readPreviewInvitation(row.id)).stripPhotos,stripPhotos);
  assert.deepEqual((await readPreviewInvitation(row.id)).templateLayout,pinned);
  assert.equal((await save({...content,templateLayout:{phone3:{names:{size:160}}}})).status,200);
  assert.deepEqual((await readPreviewInvitation(row.id)).templateLayout,pinned);
  assert.equal("templateLayout" in content, false);
  assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer.stripCrops,stripCrops);
  assert.equal((await save({...content,stripPhotos:undefined,photoComposer:{...content.photoComposer,edition:"SVET"}})).status,200);
  const guest = await readPreviewInvitation(row.id);
  assert.equal(guest.stripPhotos,undefined);
  assert.equal(guest.templateLayout,undefined);
  assert.equal(guest.photoComposer.stripCrops,undefined);
  const owner = await getWeddingBuilderData(row.id);
  assert.deepEqual(owner.stripPhotos,stripPhotos);
  assert.deepEqual(owner.photoComposer.stripCrops,stripCrops);
  assert.equal((await save({...content,stripPhotos:undefined})).status,200);
  assert.deepEqual((await readPreviewInvitation(row.id)).stripPhotos,stripPhotos);
  assert.deepEqual((await readPreviewInvitation(row.id)).templateLayout,pinned);
});

test("creation rejects archived designs before writing a project", async t => {
  const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const insert = t.mock.method(db.weddingSite, "create");
  for (const { code, slug } of editorialThemes) {
    if (code === "EDITORIAL" && !["limoni-amalfi","vecher-v-opere","evening-fields","krasny-uzor","granatovy-sad","zemlyanika","bumazhnaya-skazka","veter","reznoy-terem"].includes(slug)) continue;
    assert.equal((await requestCreation(code, slug)).status, 400, slug);
  }
  assert.equal(insert.mock.callCount(), 0);
});

for (const edition of ["LIMONAIA","AMALFI","OPERA","MEADOW","FIELDS","UZOR7","UZOR","GARDEN","ZEMLYANIKA","PAPER","WIND","TEREM"]) {
  test(edition + " remains editable only while the project uses that archived edition", async () => {
    const draft = await create();
    const archived = { ...freshPhotoComposer, edition };
    assert.equal((await save({ ...editorContent(draft), photoComposer: archived })).status, 400);
    row.data.customContent = JSON.stringify({ designPolicy:"TEMPLATE_TIERS", photoComposer: archived });
    const saved = await getWeddingBuilderData(row.id);
    assert.equal(saved.photoComposer.edition, edition);
    assert.equal((await save({ ...editorContent(saved), partnerOneName:"Антон" })).status, 200);
    assert.equal((await readPreviewInvitation(row.id)).photoComposer.edition, edition);
    const update = { ...editorContent(await getWeddingBuilderData(row.id)), photoComposer:freshPhotoComposer };
    assert.equal((await save(update)).status, 200);
    assert.equal((await save({ ...editorContent(await getWeddingBuilderData(row.id)), photoComposer:archived })).status, 400);
  });
}

test("archived designs remain editable in saved projects", async () => {
  for (const theme of ["WHISPER", "FIREBIRD", "FOLK", "VILLA_TOSCANA", "FOLK_FROST"]) {
    await create();
    row.theme = theme;
    row.data.customContent = JSON.stringify({ designPolicy: "TEMPLATE_TIERS" });
    const draft = await getWeddingBuilderData(row.id);
    assert.equal(draft.currentTheme, theme);
    assert.equal((await save({ ...editorContent(draft), partnerOneName: "Сергей" })).status, 200);
    const preview = await readPreviewInvitation(row.id);
    assert.equal(preview.currentTheme, theme);
    assert.equal(preview.partnerOneName, "Сергей");
  }
});

test("current and archived invitations retain template policy with an older editor", async () => {
  for (const theme of ["EDITORIAL", "WHISPER", "FIREBIRD"]) {
    await create();
    if (theme !== "EDITORIAL") {
      row.theme = theme;
      row.data.customContent = JSON.stringify({ designPolicy:"TEMPLATE_TIERS",
        ...(theme==="WHISPER" ? {minimalEdition:"ALBUM"} : {russianEdition:"BOOK"}) });
    }
    const draft = await getWeddingBuilderData(row.id);
    assert.equal(draft.currentTheme, theme);
    assert.equal(draft.designPolicy, "TEMPLATE_TIERS");
    store.getState().initialize(draft);
    const { designPolicy, ...olderEditor } = editorContent(store.getState());
    assert.equal(designPolicy, "TEMPLATE_TIERS");
    assert.equal((await save(olderEditor)).status, 200);
    assert.equal((await getWeddingBuilderData(row.id)).designPolicy, "TEMPLATE_TIERS");
    const preview = await readPreviewInvitation(row.id);
    assert.equal(preview.designPolicy, "TEMPLATE_TIERS");
    if (theme === "FIREBIRD") {
      assert.equal(preview.russianEdition, "BOOK");
      assert.equal((await save({...olderEditor, russianEdition:"SUMMER"})).status, 200);
      assert.equal((await readPreviewInvitation(row.id)).russianEdition, "SUMMER");
      assert.equal((await save({...olderEditor, russianEdition:"unregistered"})).status, 400);
    }
    for (const invalid of [null, "LEGACY", { plan: "PAID" }]) {
      const failed = await save({ ...olderEditor, designPolicy: invalid });
      assert.equal(failed.status, 400);
      assert.equal((await failed.json()).field, "designPolicy");
    }
    assert.equal(JSON.parse(row.data.customContent).designPolicy, "TEMPLATE_TIERS");
  }
});

test("the policy never crosses projects or follows a theme switch; explicit opt-in alone autosaves", async (t) => {
  const { watchEditorSaves, persistSiteExtras } = await import("@/features/constructor/lib/persist-site-extras");
  store.getState().initialize(await create());
  row.data.customContent = JSON.stringify({ photoComposer: composer, calendarStyle: "STRIP", timerStyle: "TILES" });
  const legacy = await getWeddingBuilderData(row.id);
  assert.equal("designPolicy" in legacy, false);
  store.getState().initialize(legacy);
  assert.equal(store.getState().designPolicy, undefined);
  store.getState().setCurrentTheme("FOLK");
  assert.equal((await save(editorContent(store.getState()))).status, 400);
  assert.equal(row.theme,"EDITORIAL");
  assert.equal("designPolicy" in JSON.parse(row.data.customContent), false);
  store.getState().initialize(await getWeddingBuilderData(row.id));
  t.mock.method(globalThis, "fetch", async (_url, { body }) => save(JSON.parse(body)));
  t.after(watchEditorSaves(() => {}));
  store.setState({ designPolicy: "TEMPLATE_TIERS" });
  await persistSiteExtras();
  const saved = await getWeddingBuilderData(row.id);
  assert.equal(saved.designPolicy, "TEMPLATE_TIERS");
  assert.deepEqual(saved.photoComposer, composer);
  assert.equal(saved.calendarStyle, "STRIP");
  assert.equal(saved.timerStyle, "TILES");
});

test("new EDITORIAL projects always start with a composer; existing fixed covers never acquire one on load", async () => {
  for (const style of ["photo-studio", "in-frame"]) {
    const draft = await create("EDITORIAL", style);
    assert.deepEqual(draft.photoComposer, freshPhotoComposer);
    assert.deepEqual((await readPreviewInvitation(row.id)).photoComposer, freshPhotoComposer);
    store.getState().initialize(draft);
  }
  row.data.customContent = "{}";
  const { photoComposer, ...legacyDraft } = await getWeddingBuilderData(row.id);
  assert.equal(photoComposer, undefined);
  store.getState().initialize(legacyDraft);
  assert.equal(store.getState().photoComposer, undefined);
  assert.equal((await readPreviewInvitation(row.id)).photoComposer, undefined);
  assert.equal(row.data.customContent, "{}");
});

test("new minimalist covers ignore legacy palette and font inputs", async () => {
  const trial = { photoPalette: "BLUE", coverFont: "MARCK" };
  for (const style of ["photo-studio", "in-frame"]) {
    const draft = await create("EDITORIAL", style, trial);
    assert.deepEqual(draft.photoComposer, freshPhotoComposer);
    assert.notEqual(draft.coverFont, "MARCK");
  }
  assert.equal((await requestCreation("WHISPER", "photo-studio", trial)).status,400);
});

test("photo settings round-trip independently, survive omitted patches and never leak to unrelated themes", async () => {
  store.getState().initialize(await create());
  store.getState().setPhotoComposer(composer);
  const content = editorContent(store.getState());
  assert.deepEqual(content.photoComposer, composer);
  const saved = await save(content);
  assert.equal(saved.status, 200, await saved.text());
  assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, composer);
  assert.equal(JSON.parse(row.data.customContent).quizFeatures.privateWedding, false);
  const invitation = await readPreviewInvitation(row.id);
  const snapshot = { version: 1, invitation: JSON.parse(JSON.stringify(invitation)) };
  assert.deepEqual(publishedView(snapshot).photoComposer, composer);
  const switched = { ...content, currentTheme: "WHISPER" };
  delete switched.photoComposer;
  assert.equal((await save(switched)).status, 400);
  row.theme = "WHISPER";
  assert.equal((await save(switched)).status, 200);
  assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, composer);
  assert.equal((await readPreviewInvitation(row.id)).photoComposer, undefined);
  assert.equal((await save({ ...content, photoComposer: null })).status, 200);
  assert.equal((await getWeddingBuilderData(row.id)).photoComposer, undefined);
  assert.deepEqual(publishedView(snapshot).photoComposer, composer);
});

test("untrusted positions fail on write, damaged extras fall back, hidden text and editor-only properties stay private", async () => {
  const content = editorContent(await create());
  const invalid = { ...composer, mobile: { x: 1.01, y: 0.9 } };
  const failed = await save({ ...content, photoComposer: invalid });
  assert.equal(failed.status, 400);
  assert.equal((await failed.json()).field, "photoComposer");
  for (const textMode of ["NAMES", "DETAILS", "HIDDEN"]) {
    const edit = { ...composer, textMode, draftToken: "private", mobile: { ...composer.mobile, extra: "private" } };
    row.data.customContent = JSON.stringify({ photoComposer: edit });
    assert.equal((await getWeddingBuilderData(row.id)).photoComposer.customText, composer.customText);
    const invitation = await readPreviewInvitation(row.id);
    const expected = { ...composer, textMode, customText: "" };
    assert.deepEqual(invitation.photoComposer, expected);
    assert.deepEqual(publishedView({ version: 1, invitation: { ...invitation, photoComposer: edit } }).photoComposer, expected);
    assert.equal(publishedView({ version: 1, invitation: { ...invitation, photoComposer: invalid } }).photoComposer, undefined);
  }
  row.data.customContent = JSON.stringify({ photoComposer: invalid, invitationText: "Старый текст" });
  const draft = await getWeddingBuilderData(row.id);
  assert.equal(draft.photoComposer, undefined);
  assert.equal(draft.invitationText, "Старый текст");
});

test("autosave preserves unfamiliar settings on unrelated edits and serializes an explicit reset", async (t) => {
  const { watchEditorSaves, persistSiteExtras } = await import("@/features/constructor/lib/persist-site-extras");
  await create();
  const unknown = { ...composer, caption: "FUTURE" };
  row.data.customContent = JSON.stringify({ photoComposer: unknown });
  store.getState().initialize(await getWeddingBuilderData(row.id));
  const requests = [];
  t.mock.method(globalThis, "fetch", async (_url, { body }) => {
    const patch = JSON.parse(body);
    requests.push(patch);
    return save(patch);
  });
  const unsubscribe = watchEditorSaves(() => {});
  t.after(unsubscribe);
  store.getState().setNames("Мира", "Пётр");
  await persistSiteExtras();
  assert.equal("photoComposer" in requests[0], false);
  assert.deepEqual(JSON.parse(row.data.customContent).photoComposer, unknown);
  store.getState().setPhotoComposer(composer);
  await persistSiteExtras();
  assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, composer);
  store.getState().setPhotoComposer();
  await persistSiteExtras();
  assert.equal(requests[2].photoComposer, null);
  assert.equal("photoComposer" in JSON.parse(row.data.customContent), false);
});

test("cover lettering, both device scales and active headline survive save and publish but not a template switch", async () => {
  const content = editorContent(await create());
  const custom = {
    ...composer, lettering: "VOWS", scaleMobile: .8, scaleDesktop: 1.3,
    kicker: "Однажды в июле", cropMobile: { x: .3, y: .55, fit: "COVER", zoom: 1.75 },
  };
  for (const textMode of ["DETAILS", "NAMES", "CUSTOM", "HIDDEN"]) {
    const photoComposer = { ...custom, textMode };
    const saved = await save({ ...content, photoComposer });
    assert.equal(saved.status, 200, await saved.text());
    assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, photoComposer);
    const invitation = await readPreviewInvitation(row.id);
    for (const guest of [invitation, publishedView({ version: 1, invitation })]) {
      assert.equal(guest.photoComposer.lettering, "VOWS");
      assert.equal(guest.photoComposer.scaleMobile, .8);
      assert.equal(guest.photoComposer.scaleDesktop, 1.3);
      assert.equal(guest.photoComposer.kicker, textMode === "DETAILS" ? custom.kicker : undefined);
      assert.equal(JSON.stringify(guest).includes(custom.kicker), textMode === "DETAILS");
      assert.equal(guest.photoComposer.customText, textMode === "CUSTOM" ? custom.customText : "");
    }
  }
  assert.equal((await save({ ...content, currentTheme:"FIREBIRD" })).status,400);
  row.theme = "FIREBIRD";
  assert.equal((await save({ ...content, currentTheme: "FIREBIRD", photoComposer: custom })).status, 200);
  assert.equal((await readPreviewInvitation(row.id)).photoComposer, undefined);
  assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, custom);
});

test("chapter icon choices survive a complete save and invalid packs cannot replace the last valid choice", async () => {
  const draft = await create();
  for (const chapterIcons of ["INK", "RELIEF", "CUTOUT", "PORCELAIN", "ETCHING", "NONE"]) {
    const chosen = { ...composer, chapterIcons, cropMobile: { x: .3, y: .9, zoom: 2 } };
    store.getState().initialize(draft);
    store.getState().setPhotoComposer(chosen);
    assert.equal((await save(editorContent(store.getState()))).status, 200);
    assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, chosen);
    assert.deepEqual((await readPreviewInvitation(row.id)).photoComposer, chosen);
  }
  for (const invalid of ["CARVED", null, { icon: "RELIEF" }]) {
    const response = await save({ ...editorContent(draft), photoComposer: { ...composer, chapterIcons: invalid } });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).field, "photoComposer");
    assert.equal((await getWeddingBuilderData(row.id)).photoComposer.chapterIcons, "NONE");
  }
});

test("chapter finishes survive an owner save independently of icons and palette", async () => {
  const draft = await create();
  for (const chapterFinish of ["JOURNAL", "LINE", "PAPER", "RELIEF", "BOTANIC", "LACE"]) {
    const chosen = { ...composer, chapterIcons: "NONE", chapterFinish, palette: "OLIVE" };
    store.getState().initialize(draft);
    store.getState().setPhotoComposer(chosen);
    assert.equal((await save(editorContent(store.getState()))).status, 200);
    assert.deepEqual((await getWeddingBuilderData(row.id)).photoComposer, chosen);
    if (chapterFinish !== "LINE") {
      assert.deepEqual((await readPreviewInvitation(row.id)).photoComposer, chosen);
    }
  }
  for (const invalid of ["NOPE", null]) {
    const response = await save({ ...editorContent(draft), photoComposer: { ...composer, chapterFinish: invalid } });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).field, "photoComposer");
    assert.equal((await getWeddingBuilderData(row.id)).photoComposer.chapterFinish, "LACE");
  }
});

test("Only admins can release a typed template, a stale draft cannot replace it", async t => {
  const { PATCH: edit } = await import("@/app/api/admin/templates/eshche-kadr/route");
  const { publishedLayout } = await import("@/features/admin/server/template-layout");
  const initial = db.systemSetting;
  let value;
  const logs = [];
  t.after(() => {
    db.systemSetting = initial;
    delete globalThis.__studioAdmin;
    delete db.adminAuditLog;
  });
  db.adminAuditLog = { create: async ({data}) => logs.push(data.action) };
  db.systemSetting = {
    findUnique: async () => value ? { value } : null,
    create: async ({data}) => {
      if (value) throw Object.assign(new Error(), {code:"P2002"});
      value = data.value;
    },
    updateMany: async ({where,data}) => {
      if (where.value !== value) return {count:0};
      value = data.value;
      return {count:1};
    },
  };
  const submit = (layout, revision = 0, action = "save") => edit(new Request("http://localhost", {
    method:"PATCH", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ layout, revision, action }),
  }));
  const draft = {
    phone3: { names: { x:3, color:"#135789" }, decal1:{art:"camera",anchor:{target:"strip",point:"ne"}} },
    "phone-GALLERY": { background:{color:"#ABC123"}, title:{font:"Prata",align:"center",text:"Как всё началось",leading:125},
      free1:{text:"Плёнка № 7",stretchX:135,stretchY:80,angle:-5}, decal1:{art:"foil",angle:25} },
    "desktop-TIMELINE": { dinner:{art:"plate",color:"#123456"} },
    "desktop-POST_WEDDING": { copy:{size:88} },
  };
  assert.equal((await submit(draft)).status,403);
  globalThis.__studioAdmin = {id:"admin"};
  for (const bad of [{ invalid: {} }, { phone3:{ date:{x:999} } }, { phone1:{ tape:{ css:"display:none" } } },
    { "phone-FAQ":{ decal1:{ art:"unknown" } } },
    { phone3:{decal1:{art:"camera",anchor:{target:"decal2",point:"n"}}} },
    { phone3:{decal1:{art:"camera",anchor:{target:"strip",point:"bogus"}}} },
    { phone3:{names:{anchor:{target:"date",point:"ne"}}} },
    { phone0:{decal1:{art:"camera",anchor:{target:"strip",point:"n"}}} },
    { phone3:{ names:{ text:"Подменить имена" } } },
    { "phone-GALLERY":{ copy:{ text:"Подменить историю пары" } } },
    { "phone-FAQ":{ title:{ text:"Я".repeat(121) } } },
    { phone3:{ free1:{ text:"x".repeat(401) } } },
    { phone3:{ free1:{ align:"justify" } } },
    { "desktop-MAP":{ picture:{ stretchX:-1 } } },
    { "phone-RSVP":{ title:{ leading:600 } } },
    { "desktop-MAP":{ background:{ color:"url(invalid)" } } },
    { desktop1:{ names:{ font:"url(evil)" } } }]) assert.equal((await submit(bad)).status,400);
  const two = await Promise.all([submit(draft),submit(draft)]);
  assert.deepEqual(two.map(r => r.status).sort(),[200,409]);
  assert.equal(await publishedLayout(),undefined);
  assert.equal((await submit(draft,1,"publish")).status,200);
  assert.equal((await submit({},1,"publish")).status,409);
  assert.equal((await submit({},2)).status,200);
  assert.deepEqual(await publishedLayout(),draft);
  assert.deepEqual(logs,["template.save","template.publish","template.save"]);
  for(let n=3;n<12;n++) assert.equal((await submit({},n,"publish")).status,200);
  assert.equal(JSON.parse(value).releases.length,8);
});

test("Workshop isolates each active design, demo drafts and owner snapshots", async t => {
  const { PATCH } = await import("@/app/api/admin/templates/[theme]/route");
  const { readWorkshop, publishedCatalogue } = await import("@/features/admin/server/template-layout");
  const initial = db.systemSetting;
  const records = new Map();
  t.after(() => {
    db.systemSetting = initial;
    delete globalThis.__studioAdmin;
    delete db.adminAuditLog;
  });
  db.adminAuditLog = { create: async () => {} };
  db.systemSetting = {
    findUnique: async ({where}) => records.get(where.key),
    findMany: async () => [...records.values()],
    create: async ({data}) => records.set(data.key,data),
    updateMany: async ({where,data}) => {
      if (records.get(where.key)?.value!==where.value) return {count:0};
      records.set(where.key,{...data,key:where.key});
      return {count:1};
    },
  };
  const submit = (theme, body) => PATCH(new Request("http://localhost", {
    method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body),
  }),{params:Promise.resolve({theme})});
  const sea = "more-na-dvoih";
  const layout = {phone1:{names:{size:90}}};
  const demo = {first:"Роза",second:"Павел",gallery:["/uploads/admin/image-1234567890123-12345678-1234-4234-8234-123456789abc.jpg"]};
  const publish = {action:"publish",layout,revision:0};
  assert.equal((await submit(sea,publish)).status,403);
  globalThis.__studioAdmin = {id:"admin"};
  assert.equal((await submit("veter",publish)).status,404);
  assert.equal((await submit("reznoy-terem",publish)).status,404);
  assert.equal((await submit(sea,{...publish,layout:{phone0:{names:{x:1}}}})).status,400);
  assert.equal((await submit(sea,publish)).status,200);
  assert.equal((await readWorkshop("svet")).state.revision,0);
  const edit = {action:"saveDemo",demo,revision:1};
  for (const bad of [{photo:"https://other.invalid/a.png"},{first:""},{date:"2027-02-31"},{siteId:"real"},{gallery:["/api/invitation-media/private/a.jpg"]}]) {
    assert.equal((await submit(sea,{...edit,demo:bad})).status,400);
  }
  assert.equal((await submit(sea,edit)).status,200);
  assert.deepEqual((await readWorkshop(sea)).state.demoDraft,demo);
  assert.equal((await publishedCatalogue())[sea].demo,undefined);
  assert.equal((await submit(sea,{...edit,action:"publishDemo"})).status,409);
  assert.equal((await submit(sea,{...edit,action:"publishDemo",revision:2})).status,200);
  assert.deepEqual((await publishedCatalogue())[sea],{layout,demo});
  const draft = await create("EDITORIAL","photo-studio");
  assert.equal(draft.templateLayouts.SEA.phone1.names.size,90);
  assert.doesNotMatch(JSON.stringify(draft),/Роза|123456789abc/);
  assert.equal((await submit(sea,{...publish,revision:3,layout:{}})).status,200);
  assert.deepEqual((await publishedCatalogue())[sea].demo,demo);
  store.getState().initialize(draft);
  const content = editorContent(store.getState());
  const forged = {templateLayouts:{SEA:{phone1:{names:{size:160}}}}};
  assert.equal((await save({...content,...forged,photoComposer:{...content.photoComposer,edition:"SEA"}})).status,200);
  const guest = await readPreviewInvitation(row.id);
  assert.deepEqual(guest.templateLayouts,{SEA:layout});
  assert.equal(guest.templateLayout,undefined);
  assert.equal("templateLayouts" in content,false);
});

test("Kadr pins follow the target in scaled previews and stay local to the selected device", async () => {
  const { pinPosition } = await import("@/invitations/kadr/anchors");
  const { editDecoration } = await import("@/features/admin/ui/paired-decor");
  const base = {left:20,top:50}, box = {left:40,top:60,width:90,height:25};
  assert.deepEqual(pinPosition("ne",base,box,.5),{x:220,y:20});
  assert.deepEqual(pinPosition("s",base,{...box,height:50},.5),{x:130,y:120});
  const anchor = {target:"strip",point:"sw"};
  const pair = {phone3:{decal1:{art:"roll"}},desktop3:{decal1:{art:"roll",x:7}}};
  const moved = editDecoration(pair,"phone3","decal1",{art:"roll",anchor,y:4});
  assert.deepEqual(moved.desktop3,pair.desktop3);
  assert.deepEqual(editDecoration(moved,"desktop3","decal1",{art:"pin"}).phone3.decal1,{art:"pin",anchor,y:4});
});

test("Layout checks tolerate touching edges and flag clipped or obscured content at any zoom", async () => {
  const { clips, obscures } = await import("@/features/admin/ui/layout-checks");
  const frame = {left:0,top:10,right:100,bottom:200};
  const text = {left:25,top:15,right:75,bottom:25};
  assert.equal(clips(frame,text,1),false);
  assert.equal(clips(frame,{...text,top:9.75},.5),false);
  assert.equal(clips(frame,{...text,right:103},.5),true);
  assert.equal(obscures({...frame,bottom:15},text),false);
  assert.equal(obscures({...frame,bottom:16},text),false);
  assert.equal(obscures({...frame,bottom:22},text),true);
  assert.equal(obscures({left:35,right:40,top:17,bottom:22},text),true);
});

test("Kadr handles resize from either side and rotate through the angle boundary", async () => {
  const {rotation,stretch} = await import("@/features/admin/ui/transform-math");
  assert.equal(stretch(100,25,200,1),125);
  assert.equal(stretch(125,10,100,-1),100);
  assert.equal(rotation(0,{x:1,y:0},{x:0,y:1},false),90);
  assert.equal(rotation(5,{x:-1,y:.1},{x:-1,y:-.1},true),15);
});

test("Vow demo editing validates each voice and the shared photo sequence", async () => {
  const { command,validVariant } = await import("@/features/admin/server/template-layout");
  const { vowLineLimit } = await import("@/features/constructor/lib/photo-composer");
  const input = {action:"saveDemo",revision:0,demo:{
    count:3, brideLine:"Ехала на автобусе", groomLine:"А я пришёл пешком",
    frames:["/invitations/vow/groom.webp","/invitations/vow/couple.webp"],
  }};
  const validated = command.parse(input);
  assert.equal(validVariant("do-vstrechi",validated),true);
  assert.equal(validVariant("eshche-kadr",validated),false);
  assert.equal(validVariant("svet",validated),false);
  assert.equal(validVariant("do-vstrechi",{...input,demo:{desktop:"/invitations/vow/bride.webp"}}),false);
  assert.equal(command.safeParse({...input,demo:{brideLine:"a".repeat(vowLineLimit+1)}}).success,false);
});

test("Vow workshop exposes the date and the extra photograph only where they are drawn", async () => {
  const { availableLayers } = await import("@/features/admin/ui/cover-layers");
  for (const wide of [false,true]) {
    const layers = (block,count) => availableLayers(block,wide,count,{},false,"VOW");
    assert.deepEqual(layers("CALENDAR",0),["picture","caption","title","action"]);
    assert.ok(layers("DRESS_CODE",1).includes("copy"));
    assert.ok(layers("TIMELINE",3).includes("picture"));
    assert.ok(!layers("TIMELINE",2).includes("picture"));
    assert.ok(!layers("HERO",0).includes("strip"));
    assert.ok(layers("HERO",2).includes("strip"));
  }
});

for (const edition of ["TABLE","WINDOWS","KISS","LAKE","BLOOM","LUNA"]) test(edition+" workshop controls match the optional portrait and chapter layers", async () => {
  const { availableLayers } = await import("@/features/admin/ui/cover-layers");
  for (const wide of [false,true]) {
    const layers = (block,count=1) => availableLayers(block,wide,count,{},false,edition);
    assert.deepEqual(layers("HERO",0),["names","label"]);
    assert.deepEqual(layers("HERO"),["names","label","strip"]);
    assert.deepEqual(layers("CALENDAR"),["picture","caption","title","action"]);
    assert.ok(layers("TRANSFER").includes("caption"));
    assert.ok(layers("DRESS_CODE").includes("copy"));
    assert.ok(layers("DRESS_CODE").includes("action"));
    assert.ok(layers("COORDINATOR").includes("copy"));
  }
});

test("The workshop derives cover states from the same rules as the builder", async () => {
  const { designPreset, coverPhotoCounts } = await import("@/invitations/presets");
  const { photoCounts } = await import("@/invitations/kadr/layout");
  assert.deepEqual(coverPhotoCounts("VOW"),[0,1,2,3]);
  assert.deepEqual(coverPhotoCounts("TABLE"),[0,1]);
  assert.deepEqual(coverPhotoCounts("WINDOWS"),[0,1]);
  assert.deepEqual(coverPhotoCounts("KISS"),[0,1]);
  assert.deepEqual(coverPhotoCounts("LAKE"),[0,1]);
  assert.deepEqual(coverPhotoCounts("BLOOM"),[0,1]);
  assert.deepEqual(coverPhotoCounts("LUNA"),[0,1]);
  assert.deepEqual(coverPhotoCounts("KADR"),[0,1,2,3]);
  assert.deepEqual(coverPhotoCounts("SVET"),[0,1]);
  assert.deepEqual(coverPhotoCounts("FLASH"),[1]);
  assert.deepEqual(photoCounts,coverPhotoCounts("KADR"));
  assert.equal(photoCounts.at(-1),designPreset("KADR").coverLimit);
});

test("The same decoration belongs to both screens but retains independent geometry", async () => {
  const { editDecoration, prepareDecorations, extendCoverArt } = await import("@/features/admin/ui/paired-decor");
  const phone="phone-GALLERY", desktop="desktop-GALLERY";
  const old = { [phone]:{decal1:{art:"camera",x:26,y:53,angle:18}},[desktop]:{title:{font:"Prata"}} };
  const joined = prepareDecorations(old);
  assert.equal(old[desktop].decal1,undefined);
  assert.equal(joined[desktop].decal1.art,"camera");
  assert.equal(joined[desktop].decal1.x,undefined);
  assert.equal(joined[desktop].title.font,"Prata");
  assert.equal(prepareDecorations(joined),joined);
  const moved = editDecoration(joined,desktop,"decal1",{art:"camera",x:-13,size:92});
  assert.deepEqual(moved[phone],old[phone]);
  const changed = editDecoration(moved,phone,"decal1",{art:"roll",x:4});
  assert.deepEqual(changed[desktop].decal1,{art:"roll",x:-13,size:92});
  assert.deepEqual(editDecoration(changed,phone,"decal1",undefined),{[desktop]:{title:{font:"Prata"}}});
  const manual = { ...old, [desktop]:{decal2:{art:"camera",x:4}} };
  assert.equal(prepareDecorations(manual),manual);
  assert.deepEqual(editDecoration(manual,phone,"decal1",{art:"pin"})[desktop],{decal2:{art:"pin",x:4}});
  assert.deepEqual(editDecoration(manual,desktop,"decal2",undefined),{});
  const conflict = { ...old, [desktop]:{decal1:{art:"pin",angle:-20}} };
  assert.equal(prepareDecorations(conflict),conflict);
  assert.deepEqual(editDecoration(conflict,phone,"decal1",{art:"roll"})[desktop],conflict[desktop]);
  const single = editDecoration({},"desktop2","decal1",{art:"camera",x:20},{x:-6});
  assert.deepEqual(single.phone2.decal1,{art:"camera",x:-6});
  assert.equal(single.phone1,undefined);
  const spread = extendCoverArt({...single,phone0:{decal1:{art:"roll"}}},"camera",
    (count,desktop)=>({x:count+(desktop ? 10 : 0)}));
  assert.equal(spread.phone3.decal1.x,3);
  assert.equal(spread.desktop3.decal1.x,13);
  assert.equal(spread.phone0.decal1.art,"roll");
  assert.equal(spread.desktop0.decal2.art,"camera");
  assert.equal(spread.desktop2.decal1.x,20);
  assert.equal(spread.phone3.decal1.art,"camera");
  assert.equal(extendCoverArt(spread,"camera"),spread);
});

test("Kadr supports every chapter and isolates photo variants from shared scenes", async () => {
  const { variant, variants, blockIds, layerProps, backgroundProps, artKeys, fonts } = await import("@/invitations/kadr/layout");
  const custom = { "desktop-MAP":{title:{size:90,align:"right",leading:135,stretchX:134,stretchY:80}} };
  const title = layerProps(custom,0,"title","MAP");
  assert.equal(title.style["--desktop-scale"],"1.34 0.8");
  assert.equal(title.style["--desktop-leading"],"1.35");
  assert.equal(title["data-desktop-align"],"right");
  assert.equal(title["data-phone-align"],undefined);
  assert.equal(new Set(variants).size,36);
  assert.equal(new Set(artKeys).size,artKeys.length);
  assert.ok(artKeys.length>=32);
  assert.match(layerProps({phone1:{decal1:{art:"sea/boat"}}},1,"decal1").style["--phone-image"],/sea\/boat\.webp/);
  assert.equal(Object.keys(fonts).length,19);
  for (const id of blockIds) {
    for (const count of [0,1,2,3]) {
      const phone = variant(false,count,id);
      assert.ok(variants.includes(phone));
      assert.notEqual(phone,variant(true,count,id));
      assert.equal(phone===variant(false,3,id), id!=="HERO" || count===3);
    }
  }
  const opts = { "phone-WELCOME":{title:{font:"Marck"}, background:{color:"#113366"}, decal1:{art:"heart"}} };
  assert.equal(backgroundProps(opts,"WELCOME").style["--paper-phone"],"#113366");
  assert.equal(backgroundProps(opts,"WELCOME").style["--paper-desktop"],undefined);
  assert.match(layerProps(opts,0,"decal1","WELCOME").style["--phone-mask"],/doodles\.webp/);
  assert.equal(layerProps(opts,0,"title","WELCOME").style["--phone-font"],fonts.Marck);
  assert.deepEqual(layerProps(opts,0,"title","FAQ").style,{});
});

test("workshop isolates schedule rows and restores inherited column settings", async () => {
  const { layerProps, withRow } = await import("@/invitations/kadr/layout");
  const { command } = await import("@/features/admin/server/template-layout");
  const column = { x: 2, color: "#012345" };
  const entry = withRow(column, 1, { ...column, x: 9 });
  const layout = { "phone-TIMELINE": { caption: entry }, "desktop-TIMELINE": { caption: column } };
  const style = i => layerProps(layout, 0, "caption", "TIMELINE", i).style;
  assert.deepEqual([0,1,2].map(i=>style(i)["--phone-move"]), ["2cqw 0cqw","9cqw 0cqw","2cqw 0cqw"]);
  assert.equal(style(1)["--desktop-move"], "2cqw 0cqw");
  assert.deepEqual(withRow(entry, 1), column);
  assert.equal(withRow(withRow(undefined, 2, {y:3}), 2), undefined);
  const valid = layout => command.safeParse({ action:"publish", revision:0, layout }).success;
  assert.ok(valid(layout));
  const album = {"phone-GALLERY":{background:{gallery:"arch",spacing:125}}};
  assert.ok(!valid(album));
  assert.ok(valid({...album,"desktop-GALLERY":{background:{gallery:"arch"}}}));
  assert.ok(!valid({"phone-MAP":{caption:entry}}));
  assert.ok(!valid({"phone-TIMELINE":{copy:{rows:{"-1":{x:1}}}}}));
  assert.ok(!valid({"phone-TIMELINE":{copy:{rows:{0:{x:999}}}}}));
  assert.ok(!valid({"phone-MAP":{background:{gallery:"arch"}}}));
  assert.ok(!valid({"phone-GALLERY":{background:{spacing:999}}}));
});

test("Workshop accepts a full composition, not arbitrary CSS or remote assets", async () => {
  const { command } = await import("@/features/admin/server/template-layout");
  const { layerProps, sprite } = await import("@/invitations/kadr/layout");
  const art="/uploads/admin/decor-12345678-1234-4234-8234-123456789abc.webp";
  const layer={ art, depth:12, locked:true, group:2, shadow:8, flipX:true, angle:135 };
  const submit=patch=>command.safeParse({revision:0,action:"save",layout:{phone1:{
    decal64:{...layer,...patch}, free20:{text:"Весна",group:2},
  }}});
  const result=submit({anchor:{target:"free20",point:"n"}});
  assert.equal(result.success,true);
  assert.match(sprite(art),/decor-/);
  const props=layerProps(result.data.layout,1,"decal64");
  assert.equal(props.style["--phone-scale"],"-1 1");
  assert.equal(props.style["--phone-depth"],"12");
  for (const patch of [{art:"https://bad.example/x.png"},{art:"/uploads/admin/../secret"},{depth:5000},{shadow:-2},{group:0},{flipX:"true"}])
    assert.equal(submit(patch).success,false);
});

test("Independent canvases stay private until publication and retain their own slug", async t => {
  const { newCanvas, visibleTheme, saveWorkshop, publishedCatalogue } = await import("@/features/admin/server/template-layout");
  const { showcase, collectionCovers } = await import("@/features/onboarding/lib/demo-content");
  const { fixedSlug, rendererFor } = await import("@/invitations/registry");
  const initial=db.systemSetting;
  const records=new Map();
  t.after(()=>{db.systemSetting=initial});
  db.systemSetting={
    findUnique:async({where})=>records.get(where.key),
    findMany:async()=>[...records.values()],
    create:async({data})=>records.set(data.key,data),
    updateMany:async({where,data})=>{
      records.set(where.key,{...records.get(where.key),...data});
      return {count:1};
    },
  };
  const id=await newCanvas("Февраль","admin");
  assert.equal(await visibleTheme(id),undefined);
  assert.deepEqual(await publishedCatalogue(),{});
  const layout={phone1:{decal5:{art:"heart",anchor:{target:"background",point:"n"}}}};
  await saveWorkshop({action:"publish",layout,revision:0},"admin",id);
  await saveWorkshop({action:"save",layout:{},revision:1},"admin",id);
  const theme=await visibleTheme(id);
  assert.equal(theme.name,"Февраль");
  const sample=showcase(theme);
  assert.equal(fixedSlug(sample.photoComposer.edition),id);
  assert.equal(rendererFor(sample),"duet");
  const covers=collectionCovers(await publishedCatalogue());
  assert.deepEqual(covers[id].layout,layout);
  assert.equal(covers["in-frame"].layout,undefined);
});

test("Decoration upload checks type and size without a native image codec", async t => {
  const { POST:upload }=await import("@/app/api/admin/decor/route");
  const submit=(body,type="image/png")=>upload(new Request("http://localhost",{method:"POST",headers:{"Content-Type":type},body}));
  assert.equal((await submit("invalid")).status,403);
  globalThis.__studioAdmin={id:"admin"};
  t.after(()=>delete globalThis.__studioAdmin);
  assert.equal((await submit("bad")).status,400);
  assert.equal((await submit("bad","text/html")).status,415);
  assert.equal((await submit(Buffer.alloc(4194305))).status,413);
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lFEAAAAASUVORK5CYII=","base64");
  assert.equal((await submit(png,"image/webp")).status,400);
  png.writeUInt32BE(5000,16);
  assert.equal((await submit(png)).status,400);
});
