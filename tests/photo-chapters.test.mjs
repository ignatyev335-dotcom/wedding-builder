import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

// Render the actual shared invitation tree. Supply only the owner's fixture
// instead of a browser store, and resolve TSX / CSS as the other art tests do.
const root = new URL("../src/", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name === "@/features/constructor/model/wedding-store") {
      return { shortCircuit: true, url: "data:text/javascript,export const useWeddingStore=(select=(value)=>value)=>select(globalThis.__chapterDraft)" };
    }
    if (name.endsWith(".module.css")) return { shortCircuit: true, url: "data:text/javascript,export default {}" };
    if (name === "next/link" || name === "next/image") {
      const file = next(name + ".js", context).url;
      const source = `import component from "${file}"; export default component.default ?? component;`;
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(source) };
    }
    if (name.startsWith("@/") || (context.parentURL?.startsWith(root.href) && name.startsWith("."))) {
      const file = name.startsWith("@/") ? new URL(name.slice(2), root) : new URL(name, context.parentURL);
      const url = file.href + (existsSync(new URL(file.href + ".ts")) ? ".ts" : ".tsx");
      return { shortCircuit: true, url };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (!url.startsWith(root.href) || !url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { InvitationPreview } = await import("@/features/constructor/ui/invitation-preview");
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const { makeEditorialDemo } = await import("@/features/onboarding/lib/editorial-demo");
const { defaultPhotoComposer, photoPalettes } = await import("@/features/constructor/lib/photo-composer");
const { PhotoChapterPicker } = await import("@/features/studio/photo-chapter-picker");
const { StudioDecorPanel } = await import("@/features/studio/studio-decor-panel");

const packs = ["INK", "CUTOUT", "RELIEF", "PORCELAIN", "ETCHING"];

function render({ theme = "EDITORIAL", pack, finish, free = true, published = true, postWedding = false, guest, language = "RU" } = {}) {
  const demo = makeEditorialDemo(editorialThemes.find(({ code }) => code === theme));
  globalThis.__chapterDraft = {
    ...demo, siteId: guest || theme === "EDITORIAL" ? "synthetic-wedding" : demo.siteId,
    venuePhoto:null, coordinatorPhoto:null,
    designPolicy: free ? "TEMPLATE_TIERS" : undefined, postWeddingMode: postWedding, postWeddingAutoEnabled: false,
    photoComposer: { ...defaultPhotoComposer, chapterIcons: pack, chapterFinish: finish },
    moduleVisibility: { ...demo.moduleVisibility, TRANSFER: true },
    hiddenBlocks: [], galleryPhotos: ["/portrait.jpg"], coordinatorName: "Ева", coordinatorPhone: "+79991234567", language,
    faqItems: [{ id: "q", question: "Где встречаемся?", answer: "У пруда" }],
    wishlistText: "Будем рады видеть вас", noFlowersEnabled: true,
  };
  return renderToStaticMarkup(createElement(InvitationPreview, { isPublic: published, personalizedGuest: guest }));
}

function chapter(markup, key) {
  const contents = markup.match(new RegExp(`<section[^>]*data-vowly-block="${key}"[^>]*>(.*?)</section>`, "s"))?.[1];
  assert.ok(contents, `missing ${key}`);
  return contents;
}

test("the pinned greeting precedes the program in preview and guest views", () => {
  for (const theme of ["EDITORIAL", "WHISPER", "FIREBIRD", "VILLA_TOSCANA"]) {
    render({ theme });
    const data = globalThis.__chapterDraft;
    const tail = data.blockOrder.filter(code => !["WELCOME","TIMELINE"].includes(code));
    globalThis.__chapterDraft = { ...data, blockOrder:["TIMELINE", "WELCOME", ...tail] };
    for (const isPublic of [false, true]) {
      const html = renderToStaticMarkup(createElement(InvitationPreview, { isPublic }));
      const chapters = [...html.matchAll(/data-vowly-block="([^"]+)"/g)].map(match => match[1]);
      assert.equal(chapters.filter(code => code === "WELCOME").length, 1, theme);
      assert.ok(chapters.includes("TIMELINE") && chapters.indexOf("WELCOME") < chapters.indexOf("TIMELINE"), theme);
      assert.ok(html.includes("data-invitation-date"), theme);
    }
  }
});

test("coordinator note and both contacts follow the same data in current and saved designs", async () => {
  const { fixedEditions } = await import("@/invitations/registry");
  render();
  const data = globalThis.__chapterDraft;
  const note = "Напишите, если понадобится трансфер.";
  for (const edition of [undefined, ...Object.keys(fixedEditions), "DUET", "ORANGERIE", "FIELDS", "VINYL", "BLUE", "AMALFI"]) {
    globalThis.__chapterDraft = { ...data, coordinatorText:note, photoComposer:{ ...data.photoComposer, edition } };
    const html = renderToStaticMarkup(createElement(InvitationPreview, { isPublic:true }));
    const contact = chapter(html, "COORDINATOR");
    assert.equal(contact.split(note).length, 2, String(edition));
    for (const method of ["tel", "sms"]) assert.ok(contact.includes(method + ":+79991234567"), String(edition));
    globalThis.__chapterDraft = { ...globalThis.__chapterDraft, siteId:"quiz-draft" };
    const demo = renderToStaticMarkup(createElement(InvitationPreview, { isPublic:true }));
    assert.doesNotMatch(chapter(demo, "COORDINATOR"), /href="(?:tel|sms):/, String(edition));
  }
});

test("modern Photo Studio uses real chapter headings instead of repeated miniature captions", () => {
  const chapters = {
    GALLERY: ["Love Story", "Моменты нашей истории"],
    TIMELINE: ["Наш день", "Программа"],
    COUNTDOWN: ["До нашей встречи", "До свадьбы осталось"],
    DRESS_CODE: ["Дресс-код", "Цвета нашей свадьбы"],
    MAP: ["Место проведения", "Царицыно"],
    TRANSFER: ["Как добраться", "Трансфер"],
    WISHLIST: ["Подарки", "Ваше присутствие — уже подарок"],
    COORDINATOR: ["По всем вопросам", "Ева"],
    FAQ: ["Полезно знать", "Частые вопросы"],
    RSVP: ["Ответ на приглашение", "Вы будете с нами?"],
  };
  for (const markup of [render({ pack: "PORCELAIN" }), render({ published: false })]) {
    for (const [key, [rubric, title]] of Object.entries(chapters)) {
      const contents = chapter(markup, key);
      assert.ok(!contents.includes(`>${rubric}<`), `skip redundant ${key} label`);
      assert.ok(contents.includes(`<h2>${title}</h2>`), `accessible ${key} heading`);
    }
    assert.ok(chapter(markup, "WELCOME").includes("<h2>Дорогие гости</h2>"));
    assert.ok(chapter(markup, "WELCOME").includes("Следующий важный кадр хочется"));
    assert.ok(chapter(markup, "MAP").includes("Москва, Дольская улица, 1"));
    assert.ok(chapter(markup, "MAP").includes("data-location-actions"));
    assert.ok(chapter(markup, "TRANSFER").includes("время сбора"));
    assert.ok(chapter(markup, "WISHLIST").includes("О цветах"));
    assert.ok(chapter(markup, "COORDINATOR").includes("Координатор свадьбы"));
    assert.ok(chapter(markup, "FAQ").includes("Где встречаемся?"));
    assert.ok(chapter(markup, "RSVP").includes("Отправить ответ"));
  }
  const after = chapter(render({ pack: "ETCHING", postWedding: true }), "POST_WEDDING");
  assert.ok(!after.includes(">Спасибо, что были рядом<"));
  assert.ok(after.includes("<h2>Этот день стал особенным благодаря вам</h2>"));
});

test("modern greetings retain personalized names and the guest's language as a heading", () => {
  const guest = { id: "guest", name: "Vera", isCouple: true, partnerName: "Leo", status: "PENDING", magicToken: "fixture" };
  const personal = chapter(render({ pack: "INK", guest, language: "EN" }), "WELCOME");
  assert.ok(personal.includes("<h2>Vera &amp; Leo</h2>"));
  assert.ok(!personal.includes(">Dear guests<"));
  assert.ok(chapter(render({ pack: "INK", language: "ZH" }), "WELCOME").includes("<h2>亲爱的来宾</h2>"));
});

test("legacy live and authored chapters keep their existing greeting and presentation", () => {
  const legacy = render();
  assert.ok(chapter(legacy, "WELCOME").includes("<span>Дорогие гости</span>"));
  assert.ok(chapter(legacy, "TIMELINE").includes("<span>Наш день</span>"));
  const folk = render({ theme: "FOLK", pack: "PORCELAIN" });
  assert.ok(chapter(folk, "WELCOME").includes("<h2>Будем счастливы разделить этот день с вами</h2>"));
  assert.ok(chapter(folk, "TIMELINE").includes("<h2>Программа дня</h2>"));
});

test("an existing free draft previews the new edition without changing an older live invitation", () => {
  const live = render();
  assert.ok(live.includes("data-invitation-links="));
  assert.ok(!live.includes("data-photo-chapters="));
  const preview = render({ published: false });
  assert.ok(!preview.includes("data-invitation-links="));
  assert.ok(preview.includes('data-photo-chapters="INK"'));
  for (const edition of [{ free: false, pack: "PORCELAIN" }, { theme: "FOLK", pack: "ETCHING" }, { theme: "CLASSIC", pack: "RELIEF" }]) {
    const other = render(edition);
    assert.ok(!other.includes("data-photo-chapters="));
    assert.ok(!other.includes("data-photo-icon="));
    assert.equal(other.includes("data-invitation-links="), edition.theme !== "FOLK");
  }
});

test("each Photo Studio pack illustrates the actual visible chapters, including post-wedding, with local paint", () => {
  const drawings = new Set();
  for (const pack of packs) {
    const before = render({ pack });
    const after = render({ pack, postWedding: true });
    assert.ok(!before.includes("data-invitation-links="));
    assert.ok(before.includes('href="tel:+79991234567"'));
    assert.ok(before.includes('href="sms:+79991234567"'));
    assert.ok(before.includes("data-location-actions"));
    assert.ok(!after.includes('data-photo-icon="RSVP"'));
    const chapters = [...before.matchAll(/data-photo-icon="(\w+)"/g)].map(([, chapter]) => chapter).sort();
    assert.deepEqual(chapters, ["COORDINATOR", "COUNTDOWN", "DRESS_CODE", "FAQ", "GALLERY", "MAP", "RSVP", "TIMELINE", "TRANSFER", "WELCOME", "WISHLIST"]);
    const icons = Array.from(before.matchAll(/<svg [^>]*data-photo-icon="\w+"[^>]*>.*?<\/svg>/gs), m => m[0]);
    const thankYou = after.match(/<svg [^>]*data-photo-icon="POST_WEDDING"[^>]*>.*?<\/svg>/s)?.[0];
    assert.equal(icons.length, 11);
    assert.ok(thankYou);
    const paint = new Set();
    for (const icon of [...icons, thankYou]) {
      assert.ok(icon.includes('data-photo-pack="' + pack + '"'));
      assert.ok(icon.includes('aria-hidden="true"'));
      const ids = [...icon.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
      for (const [, ref] of icon.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref));
      if (icon !== thankYou) for (const id of ids) {
        assert.ok(!paint.has(id));
        paint.add(id);
      }
      drawings.add([...icon.matchAll(/ d="([^"]+)"/g)].map(([, path]) => path).join(" "));
    }
  }
  assert.equal(drawings.size, 60);
});

test("choosing no icons keeps the modern chapters without an emblem, fallback glyph or caption", () => {
  for (const published of [true, false]) {
    const markup = render({ pack: "NONE", published });
    assert.ok(markup.includes('data-photo-chapters="NONE"'));
    assert.ok(!markup.includes("data-invitation-links="));
    assert.ok(!markup.includes("data-photo-icon="));
    assert.ok(!markup.includes("data-emblem="));
    for (const key of ["WELCOME", "GALLERY", "TIMELINE", "COUNTDOWN", "DRESS_CODE", "MAP", "TRANSFER", "WISHLIST", "COORDINATOR", "FAQ", "RSVP"]) {
      const beforeTitle = chapter(markup, key).split("<h2>")[0];
      assert.ok(!beforeTitle.includes("<svg"), `no fallback icon in ${key}`);
      assert.ok(!beforeTitle.includes("<span"), `no lifted caption in ${key}`);
    }
    assert.ok(chapter(markup, "WELCOME").includes("<h2>Дорогие гости</h2>"));
    assert.ok(chapter(markup, "MAP").includes("data-location-actions"));
    assert.ok(chapter(markup, "COORDINATOR").includes('href="sms:+79991234567"'));
    assert.ok(chapter(markup, "RSVP").includes("Отправить ответ"));
  }
  const after = chapter(render({ pack: "NONE", postWedding: true }), "POST_WEDDING");
  assert.ok(!after.split("<h2>")[0].includes("<svg"));
  const folk = render({ theme: "FOLK", pack: "NONE" });
  assert.ok(!folk.includes("data-photo-chapters="));
  assert.ok(chapter(folk, "WELCOME").includes('data-emblem="WELCOME"'));
});

test("the chooser shows three collections and a separate icon toggle without rewriting legacy packs", () => {
  for (const chosen of ["NONE", "PORCELAIN", "ETCHING"]) {
    const markup = renderToStaticMarkup(createElement(PhotoChapterPicker, {
      settings: { ...defaultPhotoComposer, chapterIcons: chosen },
      onChange: () => { throw new Error("rendering must not overwrite saved settings"); },
    }));
    const choices = [...markup.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*data-chapter-icons-choice="([^"]+)"[^>]*>(.*?)<\/button>/g)];
    assert.deepEqual(choices.map(([, , pack]) => pack), ["INK", "CUTOUT", "PORCELAIN"]);
    assert.ok(markup.includes(`aria-pressed="${chosen === "NONE"}" data-icon-toggle`));
    for (const [, pressed, pack, body] of choices) {
      assert.equal(pressed, String(pack === chosen));
      const sample = [...body.matchAll(/data-photo-icon="([^"]+)" data-photo-pack="([^"]+)"/g)];
      assert.deepEqual(sample.map(([, chapter]) => chapter), ["COUNTDOWN", "TIMELINE", "RSVP"]);
      assert.ok(sample.every(([, , selectedPack]) => selectedPack === pack));
    }
  }
});

test("the icon drawings follow the invitation palette without changing the controls or selection", () => {
  const chooser = palette => renderToStaticMarkup(createElement(PhotoChapterPicker, {
    settings: { ...defaultPhotoComposer, chapterIcons: "PORCELAIN", palette },
    onChange: () => {},
  }));
  const controls = html => html.match(/<button[^>]+>/g);
  for (const [palette, tone] of Object.entries(photoPalettes)) {
    const markup = chooser(palette);
    assert.ok(markup.includes("--theme-accent:" + tone.accent));
    assert.ok(markup.includes("--theme-bg:" + tone.surface));
    assert.deepEqual(controls(markup), controls(chooser("IVORY")));
  }
});

test("chapter finishes dress the same modern guest and editor sections, independently of chapter icons", () => {
  for (const [finish, stored] of [["JOURNAL", "JOURNAL"], ["LINE", undefined], ["PAPER", "PAPER"], ["RELIEF", "RELIEF"], ["LACE", "LACE"], ["BOTANIC", "BOTANIC"]]) {
    for (const published of [true, false]) {
      for (const pack of ["NONE", "PORCELAIN"]) {
        const markup = render({ pack, finish: stored, published });
        assert.ok(markup.includes(`data-chapter-finish="${finish}"`), `missing ${finish} in renderer`);
        assert.ok(markup.includes(`data-photo-chapters="${pack}"`));
        assert.equal(markup.includes('data-photo-icon="WELCOME"'), pack !== "NONE");
        assert.ok(chapter(markup, "WELCOME").includes("<h2>Дорогие гости</h2>"));
        assert.ok(chapter(markup, "MAP").includes("data-location-actions"));
        assert.ok(chapter(markup, "RSVP").includes("Отправить ответ"));
        const order = [...markup.matchAll(/data-vowly-block="([^"]+)"/g)].map(([, key]) => key);
        assert.equal(new Set(order).size, order.length);
        assert.ok(order.indexOf("WELCOME") < order.indexOf("TIMELINE"));
      }
    }
  }
  for (const legacy of [render({ finish: "PAPER" }), render({ finish: "RELIEF", pack: "INK", free: false }),
    render({ finish: "LACE", pack: "NONE", theme: "FOLK" })]) {
    assert.ok(!legacy.includes("data-chapter-finish="));
  }
});

test("the Style tab offers six distinct looks and selects the stored finish", () => {
  function chooser(palette) {
    render({ pack: "NONE", finish: "RELIEF" });
    globalThis.__chapterDraft.photoComposer.palette = palette;
    const markup = renderToStaticMarkup(createElement(StudioDecorPanel));
    const group = markup.match(/<section[^>]*data-decor-group="chapter-finish"[^>]*>(.*?)<\/section>/s)?.[1];
    assert.ok(group);
    return group;
  }
  const warm = chooser("AMBER");
  const cool = chooser("BLUE");
  const proofColors = markup => markup.match(/aria-pressed="true" style="(--theme-bg:[^"]+)"/)?.[1];
  assert.equal(new Set([...warm.matchAll(/data-studio-look="([^"]+)"/g)].map(([, tone]) => tone)).size, 6);
  assert.equal(proofColors(warm), "--theme-bg:#fbefd9;--theme-accent:#915831;--theme-text:#402c1f");
  assert.equal(proofColors(cool), "--theme-bg:#eef3f8;--theme-accent:#416182;--theme-text:#25354a");
  assert.equal(warm.replace(proofColors(warm), ""), cool.replace(proofColors(cool), ""));
  const choices = [...warm.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*data-chapter-finish-choice="([^"]+)"[^>]*>(.*?)<\/button>/g)];
  assert.deepEqual(choices.map(([, pressed, finish]) => [finish, pressed]),
    [["JOURNAL", "false"], ["LINE", "false"], ["PAPER", "false"], ["RELIEF", "true"], ["LACE", "false"], ["BOTANIC", "false"]]);
  for (const [, , finish, body] of choices) {
    assert.ok(body.includes(`data-chapter-finish-sample="${finish}"`));
    const scenes = [...body.matchAll(/data-finish-proof-panel="([^"]+)"/g)].map(([, scene]) => scene);
    assert.deepEqual(scenes, ["WELCOME", "TIMELINE", "RSVP"], "Compare the chapter sequence, not a single card");
  }
});

test("Villa uses authored staging without leaking it into Photo Studio or Red Window", () => {
  const author = render({ theme:"VILLA_TOSCANA", guest: {id:"pair",name:"Vera",isCouple:true,partnerName:"Leo",status:"PENDING",magicToken:"not-a-real-token"}, language:"EN" });
  assert.match(author, /data-villa-narrative=/);
  assert.match(author, /<h1[^>]*>.*?<\/h1>/s);
  assert.match(chapter(author, "WELCOME"), /Vera &amp; Leo/);
  assert.match(chapter(author, "MAP"), /data-location-actions/);
  assert.equal((author.match(/data-vowly-block="COUNTDOWN"/g) ?? []).length, 1);
  assert.equal((author.match(/data-vowly-block="RSVP"/g) ?? []).length, 1);
  assert.ok(!render({pack:"INK"}).includes("data-villa-narrative="));
  assert.ok(!render({theme:"FOLK"}).includes("data-villa-narrative="));
});

test("Villa switches to the existing keepsake behavior after the wedding", () => {
  const markup = render({ theme:"VILLA_TOSCANA", postWedding:true });
  assert.match(markup,/data-vowly-block="POST_WEDDING"/);
  for (const hidden of ["COUNTDOWN","RSVP","WELCOME","TIMELINE","MAP"]) {
    assert.ok(!markup.includes(`data-vowly-block="${hidden}"`), hidden);
  }
});

test("The family book is a standalone invitation with personal greetings, its own calendar and a separate keepsake state", () => {
  const guest = { name:"Лада", isCouple:true, partnerName:"Глеб", status:"PENDING", magicToken:"fixture" };
  const book = render({ theme:"FIREBIRD", pack:"INK", finish:"JOURNAL", guest });
  assert.doesNotMatch(book, /wedding-module|wedding-welcome|data-photo-chapters|data-chapter-finish/);
  assert.match(chapter(book,"HERO"), /data-open="false"/);
  assert.match(chapter(book,"HERO"), /<i> да <\/i>/);
  assert.doesNotMatch(book, /Дорогие Анна и Илья|Как выглядит после свадьбы|Пример маршрута/);
  assert.match(chapter(book,"WELCOME"), /Лада и Глеб/);
  assert.match(chapter(book,"WELCOME"), /data-calendar-style="BOOK"/);
  assert.match(chapter(book,"COUNTDOWN"), /data-countdown-style="BOOK"/);
  assert.match(chapter(book,"TIMELINE"), /invitations\/russian-book\/garden\.webp/);
  assert.match(chapter(book,"MAP"), /data-location-actions/);
  assert.match(chapter(book,"COORDINATOR"), /Ева/);
  assert.match(chapter(book,"RSVP"), /Загружаем анкету/);
  const preview = render({ theme:"FIREBIRD", guest, published:false });
  assert.match(chapter(preview,"RSVP"), /rsvp-form/);
  assert.match(book, /firebird-dawn\.mp3/);
  const after = render({ theme:"FIREBIRD", postWedding:true });
  assert.match(chapter(after,"HERO"), /data-open="true"/);
  assert.match(chapter(after,"GALLERY"), /portrait\.jpg/);
  assert.match(chapter(after,"POST_WEDDING"), /Воспоминания/);
  assert.doesNotMatch(after, /data-vowly-block="(RSVP|TIMELINE|COUNTDOWN|MAP|WELCOME)"/);
});

test("The book demo tells the complete story, while hidden or reordered chapters stay optional", () => {
  const data = makeEditorialDemo(editorialThemes.find(({code})=>code==="FIREBIRD"));
  globalThis.__chapterDraft = data;
  const paint = () => renderToStaticMarkup(createElement(InvitationPreview, {isPublic:false}));
  const full = paint();
  assert.match(chapter(full,"HERO"), /data-invitation-cover="book"/);
  assert.match(full, /data-invitation-theme="RUSSIAN_BOOK"/);
  globalThis.__chapterDraft = {...data, russianEdition:"SUMMER"};
  assert.match(paint(), /data-summer="true"/);
  assert.doesNotMatch(paint(), /RUSSIAN_BOOK/);
  globalThis.__chapterDraft = {...data, russianEdition:undefined};
  assert.doesNotMatch(paint(), /data-summer|RUSSIAN_BOOK/);
  assert.match(paint(), /data-doors="closed"/);
  globalThis.__chapterDraft = data;
  for (const key of ["HERO","WELCOME",...data.blockOrder]) chapter(full,key);
  assert.match(full, /Дорогие Анна и Илья/);
  assert.match(full, /firebird\/after-wedding/);
  assert.doesNotMatch(full, /href="(?:tel|sms):/);
  assert.ok(new Set(data.galleryPhotos).size >= 4);
  assert.ok(data.dressMoodboard.length >= 2 && data.venuePhoto && data.coordinatorPhoto);
  assert.ok(data.transferTime && data.wishlistItems.length && data.customQuestions.length);
  globalThis.__chapterDraft = {
    ...data, blockOrder:["MAP","COUNTDOWN",...data.blockOrder.filter(v=>v!=="MAP" && v!=="COUNTDOWN")],
    hiddenBlocks:["GALLERY","FAQ","COORDINATOR","WISHLIST"],
    moduleVisibility:{ ...data.moduleVisibility, TRANSFER:false, TIMELINE:false, DRESS_CODE:false },
  };
  const short = paint();
  assert.doesNotMatch(short, /data-vowly-block="(TRANSFER|GALLERY|FAQ|COORDINATOR|WISHLIST|TIMELINE|DRESS_CODE)"/);
  assert.ok(short.indexOf(chapter(short,"MAP")) < short.indexOf(chapter(short,"COUNTDOWN")));
});
