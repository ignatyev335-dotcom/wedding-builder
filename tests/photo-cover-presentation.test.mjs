import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const themeDir = new URL("../src/features/constructor/ui/theme/", import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (context.parentURL?.endsWith("/collection-card.tsx") && name.startsWith("./") && !name.endsWith(".css"))
      return next(name + ".tsx", context);
    if (name === "@/features/constructor/model/wedding-store")
      return { shortCircuit: true,
        url: "data:text/javascript,export function useWeddingStore() { return globalThis.__photoCoverTestState; }" };
    if (name === "@/invitations/iris/cover" || name === "@/invitations/keepsakes/cover" || name === "@/invitations/scarf/card" || name === "@/invitations/vow/card" || name === "@/invitations/table/card" || name === "@/invitations/kiss/card" || name === "@/invitations/windows/card" || name === "@/invitations/terem/card" || name === "@/invitations/emboss/card" || name === "@/invitations/party/card" || name === "@/invitations/lilac/card" || name === "@/invitations/hydrangea/card" || name === "@/invitations/blue/card" || name === "@/invitations/riviera/card" || name === "@/invitations/sweet/card" || name === "@/invitations/vinyl/card" || name === "@/invitations/kadr/card" || name === "@/invitations/svet/card" || name === "@/invitations/paper/card" || name === "@/invitations/zemlyanika/card" || name === "@/invitations/flash/card" || name === "@/invitations/orangerie/card" || name === "@/invitations/limonaia/card" || name === "@/invitations/meadow/card" || name === "@/invitations/sea/card" || name === "@/features/constructor/ui/theme/photo-composer-cover" || name === "@/invitations/russian-book/binding")
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".tsx", import.meta.url).href };
    if (name === "@/invitations/wind/card") return {shortCircuit:true,url:new URL("../src/invitations/wind/card.tsx",import.meta.url).href};
    if (name === "@/invitations/duet/minimal")
      return { shortCircuit:true, url:new URL("../src/invitations/duet/minimal.tsx",import.meta.url).href };
    if (["./art","./layout-layers","../layout-layers","./kadr/anchored-decal","../interactive-scenes","./gallery-frame","./story","./anchored-decal"].includes(name)) return next(name+".tsx",context);
    if (name.startsWith("@/"))
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    if (["../cover-frame","./celebration","./kadr/layout","./anchors", "./invitation-time", "../theme/invitation-time", "./photo-composer", "./studio-cover-device", "./design-proof"].includes(name))
      return next(name + ".ts", context);
    if (name === "../villa-narrative-hero" || name === "../firebird/cover") return next(name + ".tsx", context);
    if (context.parentURL?.startsWith(themeDir.href) && name.startsWith("./") && !name.endsWith(".module.css"))
      return next(name + ".tsx", context);
    if (name === "next/image") return { shortCircuit: true,
      url: "data:text/javascript,export default function Image() { return null; }" };
    return next(name, context);
  },
  load(url, context, next) {
    if (url.endsWith(".module.css") || url.endsWith("/vow/fonts.css") || url.endsWith("/table/fonts.css") || url.endsWith("/windows/fonts.css") || url.endsWith("/kiss/fonts.css"))
      return { shortCircuit: true, format: "module", source: "export default new Proxy({}, {get: (_, name) => name})" };
    const minimal = ["/collection-card.tsx","/iris/cover.tsx","/keepsakes/cover.tsx","/keepsakes/art.tsx","/layout-layers.tsx","/kadr/card.tsx","/kadr/anchored-decal.tsx","/scarf/card.tsx","/vow/card.tsx","/table/card.tsx","/windows/card.tsx","/kiss/card.tsx","/terem/card.tsx","/emboss/card.tsx","/party/card.tsx","/lilac/card.tsx","/hydrangea/card.tsx","/blue/card.tsx","/riviera/card.tsx","/sweet/card.tsx","/vinyl/card.tsx","/svet/card.tsx","/wind/card.tsx","/duet/minimal.tsx","/interactive-scenes.tsx","/gallery-frame.tsx","/story.tsx"].some(path=>url.endsWith(path));
    if (!minimal && !(url.startsWith(themeDir.href) && url.endsWith(".tsx")) && !url.endsWith("/photo-composer-editor.tsx") && !url.endsWith("/villa-narrative-hero.tsx") && !url.endsWith("/firebird/cover.tsx") && !url.endsWith("/binding.tsx") && !url.endsWith("/paper/card.tsx") && !url.endsWith("/zemlyanika/card.tsx") && !url.endsWith("/flash/card.tsx") && !url.endsWith("/orangerie/card.tsx") && !url.endsWith("/sea/card.tsx") && !url.endsWith("/limonaia/card.tsx") && !url.endsWith("/meadow/card.tsx"))
      return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: url, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { shortCircuit: true, format: "module", source: outputText };
  },
});

const { PhotoComposerCover } = await import("../src/features/constructor/ui/theme/photo-composer-cover.tsx");
const { InvitationCover } = await import("../src/features/constructor/ui/theme/invitation-cover.tsx");
const { PhotoComposerEditor } = await import("../src/features/studio/photo-composer-editor.tsx");
const { defaultPhotoComposer, wholePhotoCrop } = await import("@/features/constructor/lib/photo-composer");
const { designProof } = await import("@/features/studio/design-proof");
const { editorialThemes } = await import("@/features/onboarding/lib/editorial-themes");
const photo = "/my-test-cover.jpg";
const crop = { ...wholePhotoCrop, zoom: 1.8 };
const scene = { slug: "in-frame", first: "Мария", second: "Глеб", weddingDate: "2030-07-14",
  device: "mobile", photo };

test("Kadr compact cover waits for a pin measurement only on an anchored decoration", async () => {
  const { KadrCard } = await import("@/invitations/kadr/card");
  const layout = {phone0:{
    decal1:{art:"camera",anchor:{target:"names",point:"ne"}}, decal2:{art:"rings"},
  }};
  const html = renderToStaticMarkup(createElement(KadrCard, {first:"Мария",second:"Глеб",date:scene.weddingDate,layout}));
  assert.match(html,/data-layer="decal1"[^>]*data-pin="pending"/);
  assert.match(html,/data-layer="decal2"/);
  assert.equal(html.match(/data-pin=/g)?.length,1);
});

test("all collection cards keep the selected layout without replacing a couple's own names", () => {
  for (const edition of ["SEA","FLASH","LIMONAIA","MINIMAL","IRIS","ORANGERIE","SVET","KADR","VINYL","RECORD","VOLGA","SWEET","RIVIERA","BLUE","HYDRANGEA","LILAC","PARTY","EMBOSS","TEREM","SCARF","VOW","TABLE","WINDOWS","KISS"]) {
    const html = renderToStaticMarkup(createElement(InvitationCover, {
      theme:"EDITORIAL", compact:true, partnerOneName:scene.first, partnerTwoName:scene.second,
      weddingDate:scene.weddingDate, photo, photoComposer:{...defaultPhotoComposer,edition},
      templateLayout:{phone1:{names:{size:93},free1:{text:"Проверка"}}},
    }));
    assert.match(html,/data-layer="names"/,edition);
    assert.match(html,/--phone-scale:0\.93/,edition);
    assert.match(html,/Проверка/,edition);
    assert.match(html,/Мария/,edition);
  }
});

for (const [slug,edition] of [["vashe-mesto","TABLE"],["okna-naprotiv","WINDOWS"],["gorko","KISS"]])
test(edition+" keeps the couple’s names but leaves portraits off both sizes of the catalogue print", async () => {
  const { CollectionCard } = await import("../src/invitations/collection-card.tsx");
  const cover = { first:scene.first, second:scene.second, date:scene.weddingDate, photos:[photo] };
  for (const miniature of [false,true]) {
    const html = renderToStaticMarkup(createElement(CollectionCard, { slug, cover, miniature }));
    assert.ok(html.includes('data-invitation-cover="'+edition.toLowerCase()+'"'));
    assert.match(html,/Мария/);
    assert.match(html,/Глеб/);
    assert.doesNotMatch(html,/data-layer="strip"|my-test-cover|couple\.webp|<button|<canvas/);
  }
  const own = renderToStaticMarkup(createElement(InvitationCover, {
    theme:"EDITORIAL", compact:true, partnerOneName:scene.first, partnerTwoName:scene.second,
    weddingDate:scene.weddingDate, photo, photoComposer:{...defaultPhotoComposer,edition},
  }));
  assert.match(own,/data-layer="strip"/);
});

test("Sea uses the chosen portrait and names instead of demo assets in compact covers", () => {
  const html = renderToStaticMarkup(createElement(InvitationCover, {
    theme:"EDITORIAL", compact:true, partnerOneName:scene.first, partnerTwoName:scene.second,
    weddingDate:scene.weddingDate, photo, photoComposer:{...defaultPhotoComposer,edition:"SEA"},
  }));
  assert.match(html,/data-invitation-cover="sea"/);
  assert.match(html,/Мария и Глеб/);
  assert.match(html,/my-test-cover\.jpg/);
  assert.doesNotMatch(html,/sea\/cover\.webp|2030/);
});

test("the cover shows the date, never a ceremony start time, including Photo Studio details and fallback covers", () => {
  for (const theme of [...editorialThemes.map(({ code }) => code), "old-unknown"]) {
    for (const language of ["RU", "EN", "ZH"]) {
      for (const image of [photo, null]) {
        const html = renderToStaticMarkup(createElement(InvitationCover, {
          theme, language, partnerOneName: scene.first, partnerTwoName: scene.second,
          weddingDate: scene.weddingDate, ceremonyTime: "17:42", photo: image,
        }));
        assert.match(html, /<time\b[^>]*\bdateTime="2030-07-14"/, theme + "/" + language);
        assert.doesNotMatch(html, /17:42|dateTime="\d{2}:\d{2}"/, theme + "/" + language);
      }
    }
  }
  const details = renderToStaticMarkup(createElement(PhotoComposerCover, {
    ...scene, settings: { ...defaultPhotoComposer, textMode: "DETAILS" },
    ceremonyTime: "17:42", venueName: "Сад",
  }));
  assert.match(details, /<time dateTime="2030-07-14">14 июля 2030<\/time>/);
  assert.doesNotMatch(details, /17:42/);
  assert.match(details, /data-photo-venue=.*>Сад<\/span>/);
});

test("modern photo cover draws text directly on the photo without disturbing its crop, gradient or caption coordinates", () => {
  for (const caption of ["PLAIN", "PAPER", "GLASS"]) {
    const settings = { ...defaultPhotoComposer, caption, lettering: "CLASSIC", overlay: "DEEP",
      mobile: { x: .25, y: .75 }, cropMobile: crop, kicker: "Наш день" };
    const legacy = renderToStaticMarkup(createElement(PhotoComposerCover, { ...scene, settings }));
    assert.match(legacy, new RegExp(`data-composer-caption="${caption}"`));

    const modern = renderToStaticMarkup(createElement(PhotoComposerCover, { ...scene, settings, plainCaption: true }));
    assert.equal(modern, legacy.replace(`data-composer-caption="${caption}"`, 'data-composer-caption="PLAIN"'));
    assert.match(modern, /data-composer-shade="DEEP"/);
    assert.match(modern, /data-composer-align="left"/);
    assert.match(modern, /data-composer-y="0.75"/);
    assert.match(modern, /--composer-crop-zoom:1.8/);
    assert.match(modern, /Наш день/);
    assert.equal(settings.caption, caption, "the archived caption still lives in the editable JSON");
  }
});

test("photo template proofs flag the current free edition only, not archived designs", () => {
  const draft = { currentTheme: "EDITORIAL", partnerOneName: "Лев", partnerTwoName: "Яна",
    weddingDate: "2030-07-14", language: "RU", heroImageDesktop: photo,
    photoComposer: { ...defaultPhotoComposer, caption: "PAPER" },
  };
  for (const surface of ["catalog", "draft"]) {
    const current = designProof({ ...draft, designPolicy: "TEMPLATE_TIERS" }, "EDITORIAL", surface);
    assert.equal(current.plainCaption, true);
    assert.equal(current.photoComposer.caption, "PAPER");
    assert.equal(Boolean(designProof(draft, "EDITORIAL", surface).plainCaption), false);
    assert.equal(Boolean(designProof({ ...draft, designPolicy: "TEMPLATE_TIERS" }, "FOLK", surface).plainCaption), false);
  }
});

test("cover editing starts with copy and lettering, then placement and optional shading", () => {
  const settings = { ...defaultPhotoComposer, lettering: "CLASSIC", caption: "PAPER" };
  const fixture = { designPolicy: "TEMPLATE_TIERS", currentTheme: "EDITORIAL", language: "RU",
    partnerOneName: "Лев", partnerTwoName: "Яна", weddingDate: "2030-07-14",
    moduleVisibility: { MAP: true }, platformContent: { mapEnabled: true },
  };
  for (const heroImageDesktop of [photo, null]) {
    globalThis.__photoCoverTestState = { ...fixture, heroImageDesktop };
    const markup = renderToStaticMarkup(createElement(PhotoComposerEditor, { slug: "in-frame", settings }));
    assert.doesNotMatch(markup, /data-composer-caption-style|Подложка надписи|data-composer-caption="PAPER"/);
    assert.match(markup, /data-composer-caption="PLAIN"/);
    const order = ["data-composer-text=", "data-lettering-group=", "data-composer-font=", "data-cover-position=", "data-composer-scale="];
    if (heroImageDesktop) order.push("data-composer-overlay=");
    let previous = -1;
    for (const selector of order) {
      const current = markup.indexOf(selector);
      assert.ok(current > previous, selector);
      previous = current;
    }
    assert.equal((markup.match(/data-composer-overlay=/g) ?? []).length, heroImageDesktop ? 4 : 0);
    const noText = renderToStaticMarkup(createElement(PhotoComposerEditor, {
      slug: "in-frame", settings: { ...settings, textMode: "HIDDEN" },
    }));
    assert.doesNotMatch(noText, /data-composer-scale=|data-lettering-group=|data-composer-handle=/);
    assert.equal(noText.includes('data-composer-overlay="NONE"'), !!heroImageDesktop);
  }
});

test("no gradient keeps the photo and caption without painting a shade", () => {
  const html = renderToStaticMarkup(createElement(PhotoComposerCover, {
    ...scene, settings: { ...defaultPhotoComposer, lettering: "JOURNAL", overlay: "NONE" },
  }));
  assert.match(html, /data-cover-portrait=/);
  assert.match(html, /data-photo-names=/);
  assert.doesNotMatch(html, /data-photo-shade=/);
});

test("names-only gets its own headline layout instead of cramming a full pair into the details row", () => {
  const choice = { ...defaultPhotoComposer, lettering: "AIR", cropMobile: crop, scaleMobile: 1.45 };
  const render = (textMode, names = {}, extra = {}) => renderToStaticMarkup(createElement(PhotoComposerCover, {
    ...scene, ...names, plainCaption: true, settings: { ...choice, textMode, ...extra },
  }));
  const details = render("DETAILS", {first: "Михаил", second: "София"});
  const namesOnly = render("NAMES", {first: "Михаил", second: "София"});
  assert.match(details, /data-flow="row"/);
  assert.match(namesOnly, /data-names-focus="" data-flow="stack"/);
  assert.match(namesOnly, /--letter-size:1.45/);
  assert.doesNotMatch(namesOnly, /data-photo-kicker|data-photo-meta|<time/);
  assert.match(namesOnly, /Михаил/);
  assert.match(namesOnly, /София/);
  assert.match(render("NAMES", {first: "Лев", second: "Яна"}), /data-names-focus="" data-flow="row"/);
  assert.doesNotMatch(render("NAMES", {}, {lettering: undefined}), /data-names-focus/);
  assert.doesNotMatch(render("CUSTOM", {}, {customText: "Солнечный август"}), /data-names-focus/);
});

test("minimal card keeps both names and ignores archived text settings", () => {
  const html = renderToStaticMarkup(createElement(InvitationCover, {
    theme:"EDITORIAL", compact:true, partnerOneName:scene.first, partnerTwoName:scene.second,
    weddingDate:scene.weddingDate, photo, photoComposer:{...defaultPhotoComposer,edition:"MINIMAL",textMode:"HIDDEN"},
  }));
  assert.match(html,/data-invitation-cover="in-frame"/);
  assert.match(html,/Мария.*Глеб/);
  assert.doesNotMatch(html,/data-composer-tone|data-cover-font/);
});
