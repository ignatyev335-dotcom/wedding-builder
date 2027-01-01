import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const src = new URL("../src/", import.meta.url);
registerHooks({resolve(specifier, context, next) {
  return specifier.startsWith("@/")
    ? { url: new URL(specifier.slice(2) + ".ts", src).href, shortCircuit: true }
    : next(specifier, context);
}});
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { makeEditorialDemo } = await import("@/features/onboarding/lib/editorial-demo");

test("current designs and saved Terem invitations keep the calendar separate from the countdown", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const { toInvitation } = await import("@/invitations/adapt");
  const standard = ["WELCOME","CALENDAR","GALLERY","MAP","TIMELINE","DRESS_CODE","WISHLIST","COORDINATOR","TRANSFER","RSVP","FAQ","COUNTDOWN"];
  const savedTerem = editorialThemes.find(theme => theme.slug === "reznoy-terem");
  const orders = {
    "do-vstrechi":["WELCOME","CALENDAR","TIMELINE","MAP","TRANSFER","DRESS_CODE","GALLERY","WISHLIST","COORDINATOR","RSVP","FAQ","COUNTDOWN"],
    "vashe-mesto":["WELCOME","CALENDAR","MAP","TRANSFER","TIMELINE","DRESS_CODE","GALLERY","WISHLIST","COORDINATOR","RSVP","FAQ","COUNTDOWN"],
    "v-tsvetu":["WELCOME","CALENDAR","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","COUNTDOWN","RSVP"],
    "dva-lebedya":["WELCOME","GALLERY","CALENDAR","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","COUNTDOWN","RSVP"],
    gorko:["WELCOME","CALENDAR","COUNTDOWN","GALLERY","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","FAQ","COORDINATOR","RSVP"],
    "okna-naprotiv":["WELCOME","GALLERY","CALENDAR","TIMELINE","MAP","TRANSFER","DRESS_CODE","WISHLIST","COORDINATOR","FAQ","RSVP","COUNTDOWN"],
  };
  for (const theme of [...selectableEditorialThemes, savedTerem]) {
    const order = orders[theme.slug] ?? standard;
    const data = makeEditorialDemo(theme);
    const render = patch => toInvitation({...data,...patch}, {}, null, "", false, true);
    assert.deepEqual(data.blockOrder, order, theme.slug);
    const all = render({});
    assert.equal(all.countdown,"До свадьбы осталось",theme.slug);
    assert.deepEqual(all.chapters, order, theme.slug);
    assert.deepEqual(render({hiddenBlocks:["CALENDAR"]}).chapters,order.filter(code=>code!=="CALENDAR"));
    assert.deepEqual(render({moduleVisibility:{...data.moduleVisibility,COUNTDOWN:false}}).chapters,order.filter(code=>code!=="COUNTDOWN"));
    assert.deepEqual(render({blockOrder:order.filter(code=>code!=="CALENDAR")}).chapters,order);
    assert.equal(render({countdownTitle:"До нашей встречи осталось"}).countdown,"До свадьбы осталось");
    assert.equal(render({countdownTitle:"До первого танца"}).countdown,"До первого танца");
    assert.deepEqual(toInvitation(data,{},null,"",true,true).chapters,[]);
  }
});

test("after the wedding only the new portrait can unlock an album link", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const data = makeEditorialDemo(editorialThemes.find(item => item.slug === "in-frame"));
  const album = "https://example.org/album";
  const render = (photo, url = album) => toInvitation({
    ...data, postWeddingPhotoUrl:url, postWeddingHeroImage:photo, galleryPhotos:["story.jpg"],
  }, {photo:"old.jpg", mobilePhoto:"phone.jpg"}, null, "", true, false);
  const plain = render(null);
  assert.equal(plain.portrait, undefined);
  assert.equal(plain.mobilePortrait, undefined);
  assert.equal(plain.thanks.url, undefined);
  assert.deepEqual(plain.chapters, []);
  assert.deepEqual(plain.gallery, []);
  assert.equal(render("new.jpg").portrait.url, "new.jpg");
  assert.equal(render("new.jpg").thanks.url, album);
  assert.equal(render("new.jpg","javascript:test").thanks.url, undefined);
});

test("Love Story supports text without photos, respects hiding and never leaks into thanks", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const data = makeEditorialDemo(editorialThemes.find(item => item.slug === "evening-fields"));
  const render = (patch, after = false) => toInvitation({
    ...data, galleryPhotos: [], storyText: "  Первая встреча.\n\nВторое лето.  ", ...patch,
  }, {}, null, "", after, false);
  assert.ok(render({}).chapters.includes("GALLERY"));
  assert.equal(render({}).storyText, "Первая встреча.\n\nВторое лето.");
  assert.equal(render({hiddenBlocks:["GALLERY"]}).storyText, undefined);
  assert.equal(render({}, true).storyText, undefined);
  assert.equal(render({storyText:"  "}).chapters.includes("GALLERY"), false);
  assert.ok(render({storyText:"", galleryPhotos:["one.jpg"]}).chapters.includes("GALLERY"));
});

test("the complete programme sets have a distinct illustration for each selectable symbol", async () => {
  const { existsSync } = await import("node:fs");
  const { programArt, eventArt } = await import("@/invitations/program-art");
  const { eventIconCodes } = await import("@/entities/wedding/model");
  assert.equal(eventArt("ЗАГС"), "vows");
  for (const theme of ["hydrangea","blue","riviera","flash","orangerie","limonaia","meadow","sea","fields","amalfi","opera","uzor"]) {
    const files = eventIconCodes.filter(code => code !== "none").map(code => programArt(theme,code));
    if (theme === "hydrangea" || theme === "blue" || theme === "riviera" || theme === "flash" || theme === "orangerie" || theme === "limonaia" || theme === "meadow" || theme === "sea") assert.equal(new Set(files.filter(Boolean)).size, files.length);
    for (const path of files.filter(Boolean)) assert.ok(existsSync(new URL("../public"+path,import.meta.url)),path);
  }
  assert.equal(programArt("meadow","heart"),"/invitations/meadow/love.webp");
  assert.equal(programArt("sea","vows"),"/invitations/sea/rings.webp");
});

test("manual event icons survive renaming and old events still use automatic artwork", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const data = makeEditorialDemo(editorialThemes.find(item => item.slug === "in-frame"));
  const events = [{id:"1",time:"16:00",title:"ЗАГС",icon:"vows"}, {id:"2",time:"18:00",title:"Ужин"}];
  const render = () => toInvitation({...data,timelineEvents:events}, {}, null, "", false, false).schedule;
  assert.equal(render()[0].icon,"vows");
  events[0].title = "Ужин";
  assert.equal(render()[0].icon,"vows");
  assert.equal(render()[1].icon,undefined);
  events[0].icon = "none";
  assert.equal(render()[0].icon,"none");
});
test("new Red Pattern invitations use the layered edition without migrating existing links", async () => {
  const { editionForSlug, fixedSlug, rendererFor } = await import("@/invitations/registry");
  const theme = editorialThemes.find(item => item.slug === "krasny-uzor");
  const demo = makeEditorialDemo(theme);
  assert.equal(editionForSlug(theme.slug), "UZOR7");
  assert.equal(demo.photoComposer.edition, "UZOR7");
  assert.equal(demo.heroImageMobile, "/invitations/uzor/cover.webp");
  for (const edition of ["UZOR", "UZOR7"]) {
    assert.equal(fixedSlug(edition), theme.slug);
    assert.equal(rendererFor({...demo, photoComposer: {edition}}), "uzor");
  }
});

test("all demonstrations have an ordered programme and the countdown targets the ceremony, not arrival", () => {
  for (const theme of editorialThemes) {
    const demo = makeEditorialDemo(theme);
    const times = demo.timelineEvents.map(entry => entry.time);
    assert.ok(times.every((time, i) => i === 0 || time > times[i-1]), theme.slug + " has an implausible programme");
    assert.equal(demo.ceremonyTime, times[1], theme.slug + " mismatched ceremony time");
  }
});

test("Garden has a dedicated renderer and its wedding day lives in the calendar", async () => {
  const { editionForSlug, fixedSlug, rendererFor } = await import("@/invitations/registry");
  const demo = makeEditorialDemo(editorialThemes.find(t=>t.slug==="granatovy-sad"));
  assert.equal(editionForSlug("granatovy-sad"),"GARDEN");
  assert.equal(fixedSlug(demo.photoComposer.edition),"granatovy-sad");
  assert.equal(rendererFor(demo),"garden");
  assert.equal(demo.blockOrder[0],"COUNTDOWN");
  assert.equal(demo.galleryPhotos.length,3);
});

test("Both archived Amalfi editions still resolve for saved invitations", async () => {
  const { archivedDesign, editionForSlug, fixedSlug, rendererFor } = await import("@/invitations/registry");
  assert.ok(archivedDesign(fixedSlug("AMALFI")));
  assert.ok(archivedDesign(fixedSlug("LIMONAIA")));
  const demo = makeEditorialDemo(editorialThemes.find(t => t.slug === "limoni-amalfi"));
  assert.equal(editionForSlug("limoni-amalfi"), "LIMONAIA");
  assert.equal(rendererFor(demo),"limonaia");
  assert.equal(fixedSlug("AMALFI"),"limoni-amalfi");
  assert.equal(rendererFor({...demo,photoComposer:{edition:"AMALFI"}}),"amalfi");
  assert.ok(demo.storyText && demo.galleryPhotos.length===3 && demo.venuePhoto && demo.moduleVisibility.TRANSFER);
});

test("Evening Fields replaces the catalog design without converting saved FIELDS invitations", async () => {
  const { editionForSlug, fixedSlug, rendererFor } = await import("@/invitations/registry");
  const demo = makeEditorialDemo(editorialThemes.find(t=>t.slug==="evening-fields"));
  assert.equal(editionForSlug("evening-fields"), "MEADOW");
  assert.equal(rendererFor(demo),"meadow");
  assert.equal(fixedSlug("FIELDS"),"evening-fields");
  assert.equal(rendererFor({...demo,photoComposer:{edition:"FIELDS"}}),"fields");
  assert.equal(demo.galleryPhotos.length,3);
  assert.ok(demo.venuePhoto && demo.coordinatorPhoto && demo.moduleVisibility.TRANSFER);
});

test("all widths follow one chapter order including hidden and moved blocks", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const { contentBlockCodes:legacy, studioBlockOrder } = await import("@/entities/wedding/model");
  for (const slug of ["do-luny-i-obratno","v-tsvetu","dva-lebedya","gorko","okna-naprotiv","vashe-mesto","do-vstrechi","alyy-platok","reznoy-terem","beloe-tisnenie","svadebnaya-vecherinka","mayskaya-siren","svet","oranzhereya","vspyshka","zemlyanika","limoni-amalfi","granatovy-sad","krasny-uzor","more-na-dvoih","evening-fields"]) {
    const demo = makeEditorialDemo(editorialThemes.find(t => t.slug === slug));
    const render = (blockOrder, extra = {}) => toInvitation({...demo, blockOrder, ...extra}, {}, null, "", false, false);
    const contentBlockCodes = demo.blockOrder.includes("CALENDAR") ? studioBlockOrder : legacy;
    const standard = render([...contentBlockCodes]);
    assert.equal(standard.desktopChapters, undefined);
    assert.deepEqual(standard.chapters, contentBlockCodes.filter(key => standard.chapters.includes(key)));
    const hidden = render(contentBlockCodes, {moduleVisibility:{...demo.moduleVisibility, MAP:false}});
    assert.deepEqual(hidden.chapters, standard.chapters.filter(key => key !== "MAP"));
    const manual = render([...contentBlockCodes].reverse());
    assert.equal(manual.desktopChapters, undefined);
    assert.deepEqual(manual.chapters, ["WELCOME", ...standard.chapters.filter(code => code !== "WELCOME").reverse()]);
  }
});

test("the public catalog offers all current editions", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  assert.deepEqual(selectableEditorialThemes.map(({ code, slug, name }) => [code, slug, name]), [
    ["EDITORIAL", "in-frame", "Вдвоём"],
    ["EDITORIAL", "more-na-dvoih", "Море на двоих"],
    ["EDITORIAL", "oranzhereya", "Оранжерея"],
    ["EDITORIAL", "vspyshka", "Вспышка"],
    ["EDITORIAL", "svet", "Свет"],
    ["EDITORIAL", "eshche-kadr", "Ещё кадр"],
    ["EDITORIAL", "na-povtore", "На повторе"],
    ["EDITORIAL", "sladko", "Сладко!"],
    ["EDITORIAL", "barhatny-sezon", "Бархатный сезон"],
    ["EDITORIAL", "siniy-chas", "Синий час"],
    ["EDITORIAL", "golubaya-gortenziya", "Голубая гортензия"],
    ["EDITORIAL", "mayskaya-siren", "Майская сирень"],
    ["EDITORIAL", "svadebnaya-vecherinka", "Свадебная вечеринка"],
    ["EDITORIAL", "beloe-tisnenie", "Белое тиснение"],
    ["EDITORIAL", "alyy-platok", "Алый платок"],
    ["EDITORIAL", "do-vstrechi", "До встречи"],
    ["EDITORIAL", "vashe-mesto", "Ваше место"],
    ["EDITORIAL", "okna-naprotiv", "Тёплый свет"],
    ["EDITORIAL", "gorko", "Горько!"],
    ["EDITORIAL", "dva-lebedya", "Два лебедя"],
    ["EDITORIAL", "v-tsvetu", "В цвету"],
    ["EDITORIAL", "do-luny-i-obratno", "До Луны и обратно"],
  ]);
  assert.ok(selectableEditorialThemes.every((theme) => editorialThemes.includes(theme)));
});

test("catalog covers show the groom before the bride just like the editor", async () => {
  const { collectionCovers } = await import("@/features/onboarding/lib/demo-content");
  const covers = collectionCovers({});
  assert.equal(covers["reznoy-terem"], undefined);
  for (const [slug, groom, bride] of [
    ["in-frame", "Даниил", "Алиса"],
    ["more-na-dvoih", "Лев", "Марина"],
    ["oranzhereya", "Андрей", "Полина"],
    ["vspyshka", "Никита", "Татьяна"],
    ["svet", "Павел", "Вера"],
    ["eshche-kadr", "Иван", "Юлия"],
    ["na-povtore", "Марк", "Кира"],
    ["sladko", "Егор", "Майя"],
    ["barhatny-sezon", "Глеб", "Нина"],
    ["siniy-chas", "Олег", "Яна"],
    ["golubaya-gortenziya", "Степан", "Варвара"],
    ["mayskaya-siren", "Артём", "Мария"],
    ["svadebnaya-vecherinka", "Роман", "Алина"],
    ["beloe-tisnenie", "Михаил", "Елизавета"],
    ["alyy-platok", "Иван", "Варвара"],
    ["do-vstrechi", "Михаил", "София"],
    ["vashe-mesto", "Лев", "Алиса"],
    ["okna-naprotiv", "Илья", "Соня"],
    ["gorko", "Макс", "Лиза"],
    ["dva-lebedya", "Фёдор", "Вера"],
    ["v-tsvetu", "Миша", "Варя"],
    ["do-luny-i-obratno", "Лёва", "Алиса"],
  ]) {
    assert.deepEqual([covers[slug].first, covers[slug].second], [groom, bride], slug);
  }
});

test("each design in the public collection has a different couple", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const couples = new Set();
  for (const theme of selectableEditorialThemes) {
    const { partnerOneName, partnerTwoName } = makeEditorialDemo(theme);
    const names = [partnerOneName, partnerTwoName].map(name => name.trim().toLowerCase());
    assert.ok(names.every(Boolean), theme.slug);
    const pair = names.sort().join(" / ");
    assert.ok(!couples.has(pair), theme.slug);
    couples.add(pair);
  }
});

for (const [slug,folder,date,time,thanksLine] of [
  ["gorko","kiss","2027-07-17","16:00",/конфетти/],
  ["v-tsvetu","bloom","2027-06-12","16:00",/ромашку/],
  ["do-luny-i-obratno","luna","2027-08-14","17:00",/фонариками/],
  ["dva-lebedya","lake","2027-08-21","16:30",/ваши голоса/],
]) test(slug+" offers a portrait or an illustrated cover with the same story and a separate wedding album", async () => {
  const { showcase } = await import("@/features/onboarding/lib/demo-content");
  const { coverSources } = await import("@/features/constructor/lib/cover-sources");
  const { toInvitation } = await import("@/invitations/adapt");
  const { inlineRsvp, demoRsvpOpen, rendererFor } = await import("@/invitations/registry");
  const theme = editorialThemes.find(t => t.slug === slug);
  const photo = name => "/invitations/"+folder+"/"+name+".webp";
  const render = (d,after=false) => toInvitation(d,coverSources(d),null,"",after,true);
  const plain = showcase(theme,{count:0});
  assert.ok(inlineRsvp(rendererFor(plain)) && demoRsvpOpen(plain.photoComposer.edition));
  assert.equal(render(plain).portrait,undefined);
  assert.equal(render(plain).mobilePortrait,undefined);
  const data = showcase(theme,{count:1});
  assert.equal(data.weddingDate,date);
  assert.equal(data.ceremonyTime,time);
  const sample = render(data);
  assert.deepEqual(sample.gallery,["story-1","story-2","story-3","story-4"].map(photo));
  assert.equal(sample.portrait.url,photo("couple"));
  assert.deepEqual(sample.gallery,render(plain).gallery);
  const after = showcase(theme,{},true);
  assert.deepEqual(after.galleryPhotos,["day-1","day-2","day-3","day-4"].map(photo));
  const thanks = render(after,true);
  assert.equal(thanks.portrait.url,photo("after"));
  assert.match(thanks.thanks.text,thanksLine);
  assert.deepEqual(thanks.chapters,[]);
  assert.deepEqual(thanks.gallery,[]);
});

test("Warm Light keeps its original slug and separates the couple’s story from their wedding album", async () => {
  const { showcase } = await import("@/features/onboarding/lib/demo-content");
  const { coverSources } = await import("@/features/constructor/lib/cover-sources");
  const { toInvitation } = await import("@/invitations/adapt");
  const { inlineRsvp, demoRsvpOpen, rendererFor } = await import("@/invitations/registry");
  const theme = editorialThemes.find(t => t.slug === "okna-naprotiv");
  const render = (d,after=false) => toInvitation(d,coverSources(d),null,"",after,true);
  const plain = showcase(theme,{count:0});
  assert.equal(rendererFor(plain),"windows");
  assert.ok(inlineRsvp(rendererFor(plain)) && demoRsvpOpen(plain.photoComposer.edition));
  assert.equal(render(plain).portrait,undefined);
  assert.equal(render(plain).mobilePortrait,undefined);
  const sample = showcase(theme,{count:1});
  assert.equal(sample.weddingDate,"2027-09-04");
  const photo = name=>"/invitations/windows/"+name+".webp";
  assert.equal(render(sample).portrait.url,photo("couple"));
  assert.deepEqual(render(sample).gallery,["date","garden","waltz"].map(photo));
  assert.deepEqual(render(plain).gallery,render(sample).gallery);
  const after = showcase(theme,{},true);
  assert.deepEqual(after.galleryPhotos,["day-1","day-2","after-3","day-4"].map(photo));
  const thanks = render(after,true);
  assert.equal(thanks.portrait.url,photo("veil"));
  assert.match(thanks.thanks.text,/Спасибо/);
  assert.doesNotMatch(JSON.stringify([theme, sample, thanks.thanks]), /Петербург|Фонтанк|Гостиный двор|трамва|Окна напротив/i);
  assert.deepEqual(thanks.chapters,[]);
  assert.deepEqual(thanks.gallery,[]);
  assert.equal(render({...after,postWeddingHeroImage:null},true).portrait,undefined);
});

test("Table offers a single optional portrait, personal notes and a separate wedding album", async () => {
  const { showcase } = await import("@/features/onboarding/lib/demo-content");
  const { toInvitation } = await import("@/invitations/adapt");
  const { inlineRsvp, demoRsvpOpen, rendererFor } = await import("@/invitations/registry");
  const theme = editorialThemes.find(t => t.slug === "vashe-mesto");
  const plain = showcase(theme,{count:0});
  assert.equal(rendererFor(plain),"table");
  assert.ok(inlineRsvp(rendererFor(plain)) && demoRsvpOpen(plain.photoComposer.edition));
  const { coverSources } = await import("@/features/constructor/lib/cover-sources");
  const render = (d,guest=null,after=false) => toInvitation(d,coverSources(d),guest,"",after,true);
  assert.equal(render(plain).portrait,undefined);
  assert.equal(render(plain).mobilePortrait,undefined);
  const album = showcase(theme,{count:1});
  assert.equal(render(album).portrait.url,"/invitations/table/couple.webp");
  assert.equal(album.galleryPhotos.length,4);
  assert.ok(!album.galleryPhotos.includes(render(album).portrait.url));
  const data = {...plain, photoComposer:{...plain.photoComposer, vowStoryIntro:true},
    invitationText:"Приглашаем вас на ужин.",storyText:"Мы встретились в кафе."};
  assert.equal(render(data).message,data.storyText);
  assert.equal(render(data).storyText,undefined);
  const guest = { name:"Аня", partnerName:"Миша", isCouple:true, personalLetter:"  Это вы нас познакомили!  " };
  const addressed = render(data,guest);
  assert.equal(addressed.message,guest.personalLetter.trim());
  assert.equal(addressed.storyText,data.storyText);
  assert.equal(render({...data,hiddenBlocks:["GALLERY"]}).message,data.invitationText);
  assert.ok(!render({...data,hiddenBlocks:["WELCOME"]},guest).chapters.includes("WELCOME"));
  const after = showcase(theme,{},true);
  assert.deepEqual([after.postWeddingHeroImage,...after.galleryPhotos],[1,2,3,4].map(n=>"/invitations/table/after-"+n+".webp"));
  assert.equal(render(after,guest,true).portrait.url,after.postWeddingHeroImage);
  assert.ok(!JSON.stringify(render(after,guest,true)).includes(guest.personalLetter.trim()));
});

test("Vow uses the selected number of frames, custom lines and a separate wedding album", async () => {
  const { showcase } = await import("@/features/onboarding/lib/demo-content");
  const { toInvitation } = await import("@/invitations/adapt");
  const theme = editorialThemes.find(t => t.slug === "do-vstrechi");
  const changes = { brideLine:"Я зашла в кафе",groomLine:"А я был за стойкой" };
  for (const count of [0,1,2,3]) {
    const data = showcase(theme,{...changes,count});
    const result = toInvitation(data,{},null,"",false,true);
    assert.deepEqual(result.strip.map(frame=>frame.url),
      ["bride","groom","couple"].slice(0,count).map(name=>"/invitations/vow/"+name+".webp"));
    assert.deepEqual(result.vowLines,count===3 ? [changes.brideLine,changes.groomLine] : undefined);
    assert.deepEqual(data.galleryPhotos,[1,2,3,4].map(n=>"/invitations/vow/story-"+n+".webp"));
  }
  const after = showcase(theme,{},true);
  assert.deepEqual([after.postWeddingHeroImage,...after.galleryPhotos],[1,2,3,4].map(n=>"/invitations/vow/after-"+n+".webp"));
  assert.match(after.postWeddingThankYouText,/открытки/);
  assert.equal(toInvitation(after,{},null,"",true,true).vowLines,undefined);
});

test("Scarf uses the approved photos and copy across the catalog, invitation and thank-you page", async () => {
  const { showcase, collectionCovers } = await import("@/features/onboarding/lib/demo-content");
  const { inlineRsvp, rendererFor } = await import("@/invitations/registry");
  const { toInvitation } = await import("@/invitations/adapt");
  const theme = editorialThemes.find(t => t.slug === "alyy-platok");
  assert.ok(theme);
  const photo = name => "/invitations/scarf/" + name + ".webp";
  const demo = showcase(theme);
  const cover = collectionCovers({})[theme.slug];
  assert.deepEqual([cover.first, cover.second, cover.date, demo.ceremonyTime], ["Иван","Варвара","2027-07-17","16:30"]);
  assert.deepEqual(cover.photos, [photo("couple")]);
  assert.equal(demo.heroImageMobile, cover.photos[0]);
  assert.equal(demo.heroImageDesktop, cover.photos[0]);
  assert.equal(inlineRsvp(rendererFor(demo)), true);
  assert.equal(demo.rsvpQuestionSettings.labels?.couple, "Анна и Илья, ждём ваш ответ до 1 июня.");
  assert.deepEqual(demo.galleryPhotos, ["walk","apple","ring"].map(photo));
  assert.deepEqual(demo.colorPalette, ["#750d25","#c11118","#d18480","#efdbbf","#888c62"]);
  assert.deepEqual(demo.dressMoodboard, ["dress","suit"].map(photo));
  assert.equal(demo.venuePhoto, photo("venue"));
  assert.equal(demo.coordinatorPhoto, photo("elena"));
  const plain = showcase(theme, {count:0});
  assert.deepEqual([plain.coverPhoto, plain.heroImageMobile, plain.heroImageDesktop], [null,null,null]);
  const after = toInvitation(showcase(theme, {}, true), {}, null, "", true, true);
  assert.equal(after.portrait.url, photo("after"));
  assert.equal(after.thanks.text, "Как же хорошо, что в этот день вы были с нами.");
  assert.deepEqual(after.chapters, []);
});

test("new author editions keep their own slug, renderer and demo content", async () => {
  const { editionForSlug, fixedSlug, rendererFor } = await import("@/invitations/registry");
  for (const [slug, edition] of [["dva-lebedya","LAKE"],["v-tsvetu","BLOOM"],["do-luny-i-obratno","LUNA"],["gorko","KISS"],["okna-naprotiv","WINDOWS"],["vashe-mesto","TABLE"],["do-vstrechi","VOW"],["alyy-platok","SCARF"],["reznoy-terem","TEREM"],["beloe-tisnenie","EMBOSS"],["svadebnaya-vecherinka","PARTY"],["mayskaya-siren","LILAC"],["golubaya-gortenziya","HYDRANGEA"],["siniy-chas","VOLGA"],["barhatny-sezon","RIVIERA"],["sladko","SWEET"],["na-povtore","RECORD"],["svet","SVET"],["oranzhereya","IRIS"],["vspyshka","FLASH"]]) {
    const demo = makeEditorialDemo(editorialThemes.find(t => t.slug === slug));
    assert.equal(editionForSlug(slug), edition);
    assert.equal(fixedSlug(demo.photoComposer.edition), slug);
    assert.equal(rendererFor(demo), edition.toLowerCase());
    assert.ok(demo.galleryPhotos.length >= 3 && demo.dressMoodboard.length && demo.venuePhoto);
  }
});

test("Zemlyanika keeps its own artwork and uses portraits only in the demo", async () => {
  const { fixedSlug, rendererFor } = await import("@/invitations/registry");
  const { toInvitation } = await import("@/invitations/adapt");
  const demo = makeEditorialDemo(editorialThemes.find(t => t.slug === "zemlyanika"));
  assert.equal(fixedSlug(demo.photoComposer.edition), "zemlyanika");
  assert.equal(rendererFor(demo), "zemlyanika");
  assert.equal(demo.coverPhoto, "/invitations/zemlyanika/cover.webp");
  assert.equal(demo.galleryPhotos.length, 3);
  assert.equal(demo.timelineEvents[1].icon, "vows");
  assert.equal(toInvitation(demo, {}, null, "", false, false).portrait, undefined);
});

test("all direct demo links and legacy aliases retain their original designs", async () => {
  const { getEditorialTheme } = await import("@/features/onboarding/lib/editorial-themes");
  assert.equal(editorialThemes.length, 52);
  for (const theme of editorialThemes) {
    for (const link of [theme.slug, "vowly-" + theme.slug]) {
      assert.equal(getEditorialTheme(link), theme);
    }
    assert.equal(makeEditorialDemo(theme).currentTheme, theme.code);
  }
});

test("archived Russian designs remain independent, not aliases of Red Window", async () => {
  const { isPhotoTheme, isFolkCollectionTheme } = await import("@/features/onboarding/lib/editorial-themes");
  const { themeCodes } = await import("@/entities/wedding/model");
  const expected = ["red-window","lacquer-roses","silver-frost","linen-vow"];
  const collection = editorialThemes.filter(({code})=>isFolkCollectionTheme(code));
  assert.deepEqual(collection.map(({slug})=>slug),expected);
  const pages=collection.map(makeEditorialDemo);
  for(const entry of collection) assert.ok(themeCodes.includes(entry.code)&&isPhotoTheme(entry.code));
  assert.equal(new Set(pages.map(page=>page.coverPhoto)).size,4);
  assert.equal(new Set(pages.map(page=>page.partnerOneName + page.partnerTwoName)).size,4);
});

test("Вдвоём uses the fixed minimalist edition and preserves saved Duet links", async () => {
  const { fixedSlug, editionForSlug, rendererFor } = await import("@/invitations/registry");
  const demo = makeEditorialDemo(editorialThemes.find(item => item.slug === "in-frame"));
  assert.equal(editionForSlug("in-frame"), "MINIMAL");
  assert.equal(demo.photoComposer.edition, "MINIMAL");
  assert.equal(fixedSlug(demo.photoComposer.edition), "in-frame");
  assert.equal(rendererFor(demo), "duet");
  assert.equal(fixedSlug("DUET"), undefined);
  assert.equal(rendererFor({...demo,photoComposer:{edition:"DUET"}}), "duet");
});

test("Party keeps the guest itinerary when the portrait is removed and has an independent thank-you scene", async () => {
  const { showcase } = await import("@/features/onboarding/lib/demo-content");
  const theme = editorialThemes.find(t => t.slug === "svadebnaya-vecherinka");
  const data = showcase(theme);
  const plain = showcase(theme, {count:0});
  assert.equal(data.coverPhoto, "/invitations/party/couple.webp");
  for (const key of ["coverPhoto","heroImageDesktop","heroImageMobile"]) assert.equal(plain[key], null);
  for (const key of ["partnerOneName","partnerTwoName","blockOrder","timelineEvents","weddingDate"])
    assert.deepEqual(plain[key], data[key]);
  assert.equal(showcase(theme, {}, true).postWeddingHeroImage, "/invitations/party/night.webp");
});

test("emboss passes the couple’s own fabric palette and outfit images through unchanged", async () => {
  const { toInvitation } = await import("@/invitations/adapt");
  const demo = makeEditorialDemo(editorialThemes.find(t => t.slug === "beloe-tisnenie"));
  const palette = ["#fcfcfc","#da8a93","#b47b52","#43709a","#cec5bb","#efeada","#555258","#080808"];
  for (const n of [0,1,3,5,6,7,8]) {
    const data = {...demo, colorPalette:palette.slice(0,n), dressMoodboard:["/portrait.webp"]};
    const view = toInvitation(data,{},null,"",false,false);
    assert.deepEqual(view.dress,{colors:palette.slice(0,n),photos:["/portrait.webp"]});
    assert.ok(view.chapters.includes("DRESS_CODE"));
  }
});

test("workshop greetings match the two fictional guests in the public example", async () => {
  const { selectableEditorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
  const { demoGuests } = await import("@/features/onboarding/lib/demo-guests");
  const { showcase } = await import("@/features/onboarding/lib/demo-content");
  for (const theme of selectableEditorialThemes) {
    const data = showcase(theme);
    const [guest,partner] = demoGuests(data.photoComposer.edition);
    const greeting = data.blockHeadings?.WELCOME;
    assert.ok(greeting?.includes(guest) && greeting?.includes(partner), theme.slug);
    assert.equal(showcase(theme, {greeting:"Родные!"}).blockHeadings.WELCOME, "Родные!");
  }
});
