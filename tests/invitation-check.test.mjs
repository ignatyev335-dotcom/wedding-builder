import test from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";

registerHooks({resolve(id, context, next) {
  return id.startsWith("@/")
    ? {shortCircuit:true, url:new URL("../src/"+id.slice(2)+".ts", import.meta.url).href}
    : next(id, context);
}});
const {selectableEditorialThemes} = await import("@/features/onboarding/lib/editorial-themes");
const {makeEditorialDemo} = await import("@/features/onboarding/lib/editorial-demo");
const {guestView} = await import("@/features/wedding/server/publication-policy");
const {toInvitation} = await import("@/invitations/adapt");
const view = data => toInvitation(data, {}, null, "", false, false);
const empty = {
  venueName:" Место проведения ", venueAddress:" ", venuePhoto:null, mapLatitude:null, mapLongitude:null,
  transferDescription:" ", transferMeetingPoint:"", transferTime:"",
  faqItems:[{id:"1",question:"Не закончено",answer:" "}],
  blockHeadings:{MAP:"Встреча",TRANSFER:"Автобус",FAQ:"Вопросы"},
};

test("a blank place, transfer and unfinished questions stay out of both preview and publication", () => {
  for (const theme of selectableEditorialThemes) {
    const data = {...makeEditorialDemo(theme), ...empty};
    for (const doc of [data,guestView(data)]) {
      const shown = view(doc);
      for (const block of ["MAP","TRANSFER","FAQ"]) assert.ok(!shown.chapters.includes(block), theme.slug+" "+block);
    }
    const published = guestView(data);
    assert.ok(!JSON.stringify(published).includes("Не закончено"));
    assert.equal(published.blockHeadings?.MAP, undefined);
    assert.equal(data.moduleVisibility.MAP, true);
    assert.equal(data.faqItems.length, 1);
  }
});

const sample = {...makeEditorialDemo(selectableEditorialThemes.find(t=>t.slug==="alyy-platok")), ...empty};
test("an intentional venue name, an address or just a map pin can each stand on their own", () => {
  for (const patch of [{venueName:"Усадьба"},{venueAddress:"Москва, Лесная, 1"},{mapLatitude:55,mapLongitude:37}]) {
    const d = {...sample,...patch,transferDescription:"Встретим вас у отеля."};
    for (const doc of [d,guestView(d)]) {
      const rendered = view(doc);
      assert.ok(rendered.chapters.includes("MAP"));
      assert.ok(rendered.chapters.includes("TRANSFER"));
      assert.equal(rendered.venue.name, patch.venueName ?? "");
    }
  }
});

test("checking the invitation offers relevant corrections and always respects hidden chapters", async () => {
  const {publicationChecks} = await import("@/features/studio/publication-checks");
  const check = (d,block)=>publicationChecks(d).find(row=>row.block===block);
  assert.ok(check(sample,"MAP").attention);
  assert.ok(check({...sample,venueName:"Отель"},"MAP").attention);
  assert.ok(!check({...sample,mapLatitude:55,mapLongitude:37},"MAP").attention);
  const hidden = {...sample,moduleVisibility:{...sample.moduleVisibility,MAP:false,TRANSFER:false,RSVP:false}};
  for (const key of ["MAP","TRANSFER","RSVP"]) assert.equal(check(hidden,key),undefined);
  assert.ok(check(sample,"FAQ").attention);
  assert.ok(check(sample,"HERO"));
  assert.equal(check({...sample,postWeddingMode:true},"MAP"),undefined);
});

test("empty gift rows are not a chapter and the review shows real requests before sending", async () => {
  const {publicationChecks} = await import("@/features/studio/publication-checks");
  const blank = {...sample, hiddenBlocks:[], wishlistText:" ", noFlowersEnabled:false,
    wishlistItems:[{title:"   ",url:"",id:"blank",type:"ITEM"}]};
  for (const data of [blank,guestView(blank)]) {
    assert.ok(!view(data).chapters.includes("WISHLIST"));
    assert.ok(!publicationChecks(data).some(r=>r.block==="WISHLIST"));
  }
  const real = {...blank,wishlistText:"Вместо подарков принесите книгу"};
  assert.equal(publicationChecks(real).find(r=>r.block==="WISHLIST").note,real.wishlistText);
  assert.equal(guestView(real).wishlistItems.length,0);
  assert.ok(!publicationChecks({...real,hiddenBlocks:["WISHLIST"]}).some(r=>r.block==="WISHLIST"));
});
