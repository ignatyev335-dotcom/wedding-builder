import { join } from "node:path";
import sharp, { type OverlayOptions } from "sharp";

import { getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import type { WeddingCard } from "@/features/wedding/server/og/card";
import { portrait } from "@/features/wedding/server/og/portrait";

type Style = {
  art: string;
  caption: string;
  shape: "print" | "oval" | "arch" | "square" | "heart";
  frame?: { asset: string; size: number; width: number; height: number; dy?: number };
  paper?: string;
  ink?: string;
  heading?: "folk" | "display" | "table" | "poster" | "lake" | "bloom";
  accent?: string;
};
const styles: Record<string, Style> = {
  "in-frame": { art: "duet/bands", caption: "Мы женимся", shape: "square" },
  "more-na-dvoih": { art: "sea/boat", caption: "На одной волне", shape: "oval", accent: "#b32828" },
  oranzhereya: { art: "iris/bud", caption: "Наша свадьба", shape: "arch", accent: "#996628" },
  vspyshka: { art: "flash/art-camera", caption: "Ловите момент!", shape: "print", accent: "#bb1c15" },
  svet: { art: "svet/pt-clasp", caption: "В этот светлый день", shape: "oval",
    frame: { asset: "svet/pt-portrait", size: 504, width: 468, height: 468 } },
  "okna-naprotiv": { art: "windows/evening", caption: "Мы женимся", shape: "arch", heading: "display", accent: "#efb563" },
  gorko: { art: "kiss/dance", caption: "Горько!", shape: "print", heading: "poster",
    paper: "#ffb7c6", ink: "#ce281c", accent: "#211d19" },
  "do-luny-i-obratno": { art: "luna/moon", caption: "Приглашение на свадьбу", shape: "print", heading: "display",
    paper: "#04102a", ink: "#fff5db", accent: "#ffda91" },
  "v-tsvetu": { art: "bloom/bouquet", caption: "Мы женимся!", shape: "print", heading: "bloom",
    paper: "#83b9ed", ink: "#1d2852" },
  "dva-lebedya": { art: "lake/shore", caption: "Мы женимся", shape: "print", heading: "lake",
    paper: "#051a2a", ink: "#f3f6f5", accent: "#bad4e5" },
  "vashe-mesto": { art: "table/plate", caption: "Приглашение на свадьбу", shape: "print", heading: "table", accent: "#7c3023" },
  "do-vstrechi": { art: "vow/letter", caption: "Мы женимся", shape: "print", heading: "display", accent: "#795641" },
  "eshche-kadr": { art: "kadr/camera", caption: "Все в кадр!", shape: "print" },
  "na-povtore": { art: "record/lacquer", caption: "Любовь на повторе", shape: "heart" },
  sladko: { art: "sweet/cherries", caption: "Будет сладко!", shape: "oval" },
  "barhatny-sezon": { art: "riviera/stamp", caption: "Открытка для вас", shape: "arch" },
  "siniy-chas": { art: "volga/dawn", caption: "Наш вечер", shape: "oval", paper: "#082751", ink: "#ffedc8",
    frame: { asset: "volga/portrait", size: 506, width: 456, height: 456 } },
  "golubaya-gortenziya": { art: "hydrangea/ornament", caption: "Приглашение на свадьбу", shape: "oval" },
  "mayskaya-siren": { art: "lilac/branch", caption: "Мы женимся", shape: "arch" },
  "svadebnaya-vecherinka": { art: "party/balloons", caption: "Гуляем на свадьбе!", shape: "heart" },
  "beloe-tisnenie": { art: "emboss/doves", caption: "В день нашей свадьбы", shape: "oval",
    frame: { asset: "emboss/cameo", size: 570, width: 328, height: 388, dy: -17 } },
  "reznoy-terem": { art: "terem/swans", caption: "Зовём на свадьбу", shape: "arch", heading: "folk",
    frame: { asset: "terem/window", size: 574, width: 296, height: 394, dy: 18 } },
  "alyy-platok": { art: "scarf/kerchief", caption: "Свадебное приглашение", shape: "oval", heading: "folk" },
};

const geist = join(process.cwd(), "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf");
const terem = join(process.cwd(), "public/invitations/terem/terem.otf");

const display = join(process.cwd(), "public/atelier/title.woff2");
const tableCyrillic = join(process.cwd(), "public/invitations/table/cyrillic-normal.woff2");
const tableLatin = join(process.cwd(), "public/invitations/table/latin-normal.woff2");
const posterCyrillic = join(process.cwd(), "public/invitations/kiss/poster-cyrillic.woff2");
const posterLatin = join(process.cwd(), "public/invitations/kiss/poster-latin.woff2");
// Sharp's bundled FreeType can lack WOFF2 support. Use a single Cyrillic + Latin TTF for the card.
const lakeDisplay = join(process.cwd(), "public/invitations/lake/viaoda-libre.ttf");

async function lettering(value: string, color: string, size: number, heading?: Style["heading"], tracking = 0) {
  // Each Cyrillic display font is a subset. Keep a fallback for mixed scripts.
  const cyrillic = /^[\u0400-\u045F\u0490\u0491\u04B0\u04B1\u0301 ]+$/u.test(value);
  const latin = /^[a-zA-ZÀ-ÿ '-]+$/.test(value);
  const [family, fontfile] = heading === "folk" ? ["Terem Display", terem]
    : heading === "bloom" ? ["Geist Bold", geist]
    : heading === "poster" ? ["Roboto Flex Black", /[\u0400-\u04ff]/u.test(value) ? posterCyrillic : posterLatin]
    : heading === "table" && (cyrillic || latin) ? ["Cormorant Garamond Light", cyrillic ? tableCyrillic : tableLatin]
    : heading === "lake" ? ["Viaoda Libre", lakeDisplay]
    : heading === "display" && cyrillic ? ["Noto Serif Display", display] : ["Geist", geist];
  const escaped = value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return sharp({ text: {
    text: '<span foreground="' + color + '" letter_spacing="' + tracking + '">' + escaped + "</span>",
    font: family + " " + size, fontfile, rgba: true,
  } }).png().toBuffer({ resolveWithObject: true });
}

function svg(width: number, height: number, shapes: string) {
  // Geometry and colors here are constants from the template, never user markup.
  return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '">' + shapes + "</svg>");
}

export async function renderCard(card: WeddingCard, site: { id: string; slug: string }) {
  const template = styles[card.design] ?? styles["in-frame"];
  // A shaped mask would cut away edges the couple explicitly kept.
  const style: Style = card.crop?.fit === "CONTAIN"
    ? { ...template, shape: "print", frame: undefined } : template;
  const theme = getEditorialTheme(card.design) ?? getEditorialTheme("in-frame")!;
  const ink = style.ink ?? theme.color;
  const paper = style.paper ?? theme.background;
  const accent = style.accent ?? ink;
  const layers: OverlayOptions[] = [];
  const stationery = card.design === "do-vstrechi";
  const table = card.design === "vashe-mesto";
  const windows = card.design === "okna-naprotiv";
  const kiss = card.design === "gorko";
  const lake = card.design === "dva-lebedya";
  const bloom = card.design === "v-tsvetu";
  const luna = card.design === "do-luny-i-obratno";
  const vertical = table || windows || kiss || lake || bloom;
  const width = style.frame?.width ?? (vertical ? 400 : stationery ? 300 : style.shape === "heart" ? 380 : 460);
  const height = style.frame?.height ?? (stationery || vertical ? 500 : style.shape === "arch" || style.shape === "oval" ? 530 : width);
  const photo = await portrait(card, site, width, height);
  const wideArt = ["terem/swans", "emboss/doves", "hydrangea/ornament"].includes(style.art);
  const centered = !photo && (wideArt || stationery);
  const axis = stationery ? (centered ? 630 : 495) : centered ? 600 : kiss || lake || bloom || luna ? 315 : 340;

  function place(input: Buffer, w: number, h: number, x: number, y: number) {
    layers.push({ input, left: Math.round(x - w / 2), top: Math.round(y - h / 2) });
  }
  async function art(asset: string, x: number, y: number, w: number, h: number) {
    const { data, info } = await sharp(join(process.cwd(), "public/invitations", asset + ".webp"))
      .resize(w, h, { fit: "inside" }).png().toBuffer({ resolveWithObject: true });
    place(data, info.width, info.height, x, y);
  }
  function finish() {
    return sharp({ create: { width: 1200, height: 630, channels: 3, background: paper } })
      .composite(layers).jpeg({ quality: 88 }).timeout({ seconds: 3 }).toBuffer();
  }
  async function line(value: string, y: number, size: number, color: string, maxWidth: number, tracking = 0, maxHeight = Infinity,
    heading = kiss ? style.heading : undefined) {
    const { data, info } = await lettering(value, color, size, heading, tracking);
    const w = Math.max(1, Math.min(maxWidth, info.width, Math.floor(maxHeight * info.width / info.height)));
    const h = Math.round(info.height * w / info.width);
    place(w < info.width ? await sharp(data).resize(w).png().toBuffer() : data, w, h, axis, y);
  }
  const caption = card.after ? "Спасибо, что были с нами!" : style.caption;
  const names = [card.first, card.second].map(s => Array.from(s).length > 24 ? Array.from(s).slice(0, 23).join("") + "…" : s);
  if (luna) {
    // Let the painting meet the names without clipping an uploaded portrait.
    const fade = svg(1200, 630, '<linearGradient id="moonlight"><stop offset=".2" stop-opacity="0"/><stop offset=".56" stop-opacity="' +
      (photo ? .38 : 1) + '"/></linearGradient><rect width="100%" height="100%" fill="url(#moonlight)"/>');
    const water = await sharp(join(process.cwd(), "public/invitations", style.art + ".webp"))
      .resize(1200, 630, { position: "center" }).ensureAlpha()
      .composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();
    place(water, 1200, 630, 600, 315);
    if (photo) {
      const {width:w, height:h} = photo.info;
      if (card.crop?.fit === "CONTAIN") {
        place(photo.data, w, h, 895, 315);
      } else {
        const disc = svg(w, h, '<circle cx="50%" cy="50%" r="50%" fill="#fff"/>');
        const halo = svg(w + 16, h + 16, '<circle cx="50%" cy="50%" r="49%" stroke="' + accent + '" fill="none"/>');
        const clipped = await sharp(photo.data).ensureAlpha().composite([{ input: disc, blend: "dest-in" }]).png().toBuffer();
        place(halo, w + 16, h + 16, 895, 315);
        place(clipped, w, h, 895, 315);
      }
    }
    const center = card.date ? 315 : 352;
    await line(caption.toUpperCase(), center - 218, 26, accent, 512, 3100);
    await line(names[0], center - 94, 112, ink, 510, 0, 115, style.heading);
    await line("и", center, 43, accent, 46, 0, 40, style.heading);
    await line(names[1], center + 94, 112, ink, 510, 0, 115, style.heading);
    if (card.date) await line(card.date, 536, 37, accent, 510, 1550);
    return finish();
  }
  if (bloom) {
    // The sky fades into the type column. Keep the couple's crop untouched.
    const fade = svg(720, 630, '<linearGradient id="sky"><stop stop-opacity="0"/><stop offset=".62"/></linearGradient>' +
      '<rect width="100%" height="100%" fill="url(#sky)"/>');
    const scene = await sharp(join(process.cwd(), "public/invitations/bloom/sky.webp"))
      .resize(720, 630, { position: "bottom" }).ensureAlpha().composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();
    place(scene, 720, 630, 840, 315);
    const center = card.date ? 315 : 366;
    if (photo) {
      const {width:w, height:h} = photo.info;
      const frame = svg(w + 22, h + 22, '<rect width="100%" height="100%" fill="#fffdf3"/>');
      place(frame, w + 22, h + 22, 852, 315);
      await art("bloom/poppy", 1120, 478, 255, 255);
      await art("bloom/daisy", 1082, 566, 165, 165);
      place(photo.data, w, h, 852, 315);
    } else {
      // The wrist meets the bottom edge regardless of the bouquet's aspect ratio.
      const bouquet = await sharp(join(process.cwd(), "public/invitations", style.art + ".webp"))
        .resize(548, 608, { fit: "inside" }).png().toBuffer({ resolveWithObject: true });
      place(bouquet.data, bouquet.info.width, bouquet.info.height, 895, 630 - bouquet.info.height / 2);
    }
    await line(caption.toUpperCase(), center - 225, 28, ink, 510, 3000);
    // Scale both names together so a long first name never makes the other look larger.
    const labels = await Promise.all(names.map(name => lettering(name.toUpperCase(), ink, 136, style.heading, -1400)));
    const scale = Math.min(1, ...labels.map(({info}) => Math.min(540 / info.width, 113 / info.height)));
    for (const [i, {data, info}] of labels.entries()) {
      const w = Math.max(1, Math.round(info.width * scale));
      const print = await sharp(data).resize(w).png().toBuffer({ resolveWithObject: true });
      place(print.data, w, print.info.height, axis, center + (i ? 114 : -114));
    }
    await art("bloom/daisy", axis, center, 106, 106);
    await line("и", center, 31, ink, 25, 0, 23, style.heading);
    if (card.date) await line(card.date, 540, 40, ink, 510, -400);
    return finish();
  }
  if (lake) {
    const fade = svg(680, 630, '<linearGradient id="mist"><stop stop-opacity="0"/><stop offset=".34" stop-opacity="' +
      (photo ? .6 : 1) + '"/></linearGradient><rect width="100%" height="100%" fill="url(#mist)"/>');
    const scene = await sharp(join(process.cwd(), "public/invitations", style.art + ".webp"))
      .resize(680, 750).extract({ top: 120, left: 0, width: 680, height: 630 })
      .ensureAlpha().composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();
    place(scene, 680, 630, 860, 315);
    if (photo) {
      place(photo.data, photo.info.width, photo.info.height, 880, 315);
    } else {
      // The beaks meet on the moon's axis. Both reflections begin at the waterline.
      const waterline = 466;
      for (const [bird, left, w] of [["left", 585, 278], ["right", 857, 300]] as const) {
        const path = join(process.cwd(), "public/invitations/lake", bird);
        const swan = await sharp(path + ".webp").resize(w).png().toBuffer({ resolveWithObject: true });
        const wave = await sharp(path + "-wave.webp").resize(w, Math.round(swan.info.height / 1.3), { fit: "fill" }).png().toBuffer();
        layers.push({ input: swan.data, left, top: waterline - swan.info.height }, { input: wave, left, top: waterline });
      }
    }
    const center = card.date ? 315 : 365;
    await line(caption.toUpperCase(), center - 216, 27, accent, 500, 4700);
    await line(names[0], center - 92, 112, ink, 510, 0, 119, style.heading);
    await line("и", center, 53, accent, 50, 0, 42, style.heading);
    await line(names[1], center + 92, 112, ink, 510, 0, 119, style.heading);
    if (card.date) await line(card.date, 531, 36, accent, 510, 1500);
    return finish();
  }
  if (kiss) {
    if (photo) {
      // Print the colour offset behind the portrait, leaving the full crop intact.
      const { width: w, height: h } = photo.info;
      const frame = svg(w + 36, h + 36,
        '<rect x="14" y="14" width="' + (w + 22) + '" height="' + (h + 22) + '" fill="' + ink + '"/>' +
        '<rect width="' + (w + 22) + '" height="' + (h + 22) + '" fill="#fff1d6"/>');
      place(frame, w + 36, h + 36, 902, 322);
      place(photo.data, w, h, 895, 315);
    } else await art(style.art, 895, 315, 564, 564);

    // Reserve room above and below the heart even for tall accents and CJK glyphs.
    const center = card.date ? 315 : 354;
    await line(caption.toUpperCase(), center - 231, 55, accent, 510, -1200);
    await line(names[0].toUpperCase(), center - 109, 154, ink, 522, -4900, 117);
    await line(names[1].toUpperCase(), center + 107, 154, ink, 522, -4900, 117);
    const heart = '<path d="M41 69C27 58 2 41 1 21-1 0 25-8 39 15 50-8 79-2 78 19 77 41 53 57 41 69Z" fill="' + accent + '"/>';
    place(svg(79, 70, heart), 79, 70, axis, center + 1);
    await line("и", center - 3, 39, paper, 36);
    if (card.date) await line(card.date, 547, 46, accent, 520, -900);
    return finish();
  }

  if (stationery) {
    const sheet = await sharp(join(process.cwd(), "public/invitations", style.art + ".webp")).resize(1200, 630).toBuffer();
    place(sheet, 1200, 630, 600, 315);
  }
  if (card.design === "svet") await art("svet/organza-wide", 600, 315, 1200, 630);
  if (!windows && style.shape !== "print" && style.shape !== "heart") {
    layers.push({ input: svg(1200, 630, '<rect x="22" y="22" width="1156" height="586" fill="none" stroke="' +
      accent + '" stroke-width="2" opacity=".45"/>') });
  }
  if (windows) {
    // Bleed the night scene to the right edge, keeping all names on solid cobalt.
    const fade = svg(600, 630, '<linearGradient id="edge"><stop stop-opacity="0"/><stop offset=".27" stop-opacity="' + (photo ? .67 : 1) + '"/></linearGradient>' +
      '<rect width="100%" height="100%" fill="url(#edge)"/>');
    const scene = await sharp(join(process.cwd(), "public/invitations", style.art + ".webp"))
      .resize(600, 630, { fit:"cover", position:"bottom" }).ensureAlpha().composite([{ input:fade, blend:"dest-in" }]).png().toBuffer();
    place(scene, 600, 630, 900, 315);
  }
  if (photo) {
    const w = photo.info.width;
    const h = photo.info.height;
    const rx = style.shape === "oval" || style.shape === "arch" ? w / 2 : 0;
    const ry = style.shape === "arch" ? Math.min(h / 2, rx) : rx ? h / 2 : 0;
    const record = style.shape === "heart" && style.art === "record/lacquer";
    const party = style.shape === "heart" && style.art === "party/balloons";
    if (record) await art("record/portrait", 887, 315, 530, 548);
    if (party) await art("party/frame", 870, 315, 612, 612);
    const mask = style.shape === "heart"
      ? await sharp(join(process.cwd(), "public/invitations/party/heart.svg")).resize(w, h, { fit: "fill" }).png().toBuffer()
      : svg(w, h, '<rect width="100%" height="100%" rx="' + rx + '" ry="' + ry + '"/>' +
        (style.shape === "arch" ? '<rect y="50%" width="100%" height="50%"/>' : ""));
    const frame = style.shape === "print";
    const x = stationery ? 935 : party ? 906 : record ? 887 : 895;
    const y = frame ? 299 : party ? 365 : 315 + (style.frame?.dy ?? 0);
    if (windows && style.shape === "arch") {
      const r = w / 2 + 9;
      const trim = '<path d="M1 ' + (h + 19) + 'V' + (r + 1) + 'a' + r + ' ' + r + ' 0 0 1 ' + (2 * r) + ' 0V' +
        (h + 19) + 'Z" fill="' + paper + '" stroke="' + accent + '" stroke-width="2"/>';
      place(svg(w + 20, h + 20, trim), w + 20, h + 20, x, y);
    }
    if (frame) place(svg(w + 36, h + 72, '<rect width="100%" height="100%" fill="white"/>'), w + 36, h + 72, x, 315);
    const clipped = await sharp(photo.data).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
    place(clipped, w, h, x, y);
    if (style.frame) await art(style.frame.asset, 895, 315, style.frame.size, style.frame.size);
    else if (!party && !record && !stationery && !table && !windows) await art(style.art, wideArt ? 895 : 706, 522, wideArt ? 420 : 170, 150);
    if (record) await art("record/arm", 1093, 190, 130, 244);
  } else if (centered) {
    if (!stationery) await art(style.art, 600, 115, 610, 148);
  } else {
    await art(style.art, 886, 315, 475, 500);
    if (table) {
      const initials = [card.first, card.second].map(name => name.match(/^[a-zа-яё]/iu)?.[0].toUpperCase());
      if (initials[0] && initials[1]) {
        const first = await lettering(initials[0], accent, 96, style.heading);
        const second = await lettering(initials[1], accent, 96, style.heading);
        place(first.data, first.info.width, first.info.height, 873 - first.info.width / 2, 282);
        place(second.data, second.info.width, second.info.height, 899 + second.info.width / 2, 348);
        place(svg(90, 196, '<path d="M88 2L2 194" stroke="' + accent + '" stroke-width="2"/>'), 90, 196, 886, 315);
      }
    }
    if (style.art === "record/lacquer") await art("record/bands", 886, 315, 164, 128);
  }

  await line(caption.toUpperCase(), centered ? 220 : 104, 29, accent, centered ? 880 : stationery ? 450 : 542, 2200);
  if (centered) {
    const { data, info } = await lettering(names.join(" и "), ink, 108, style.heading);
    const w = Math.min(info.width, stationery ? 730 : 1040);
    place(await sharp(data).resize(w).png().toBuffer(), w, Math.round(info.height * w / info.width), axis, 348);
  } else {
    const [one, two] = await Promise.all(names.map(n => lettering(n, ink, 108, style.heading)));
    const scale = Math.min(1, (stationery ? 450 : 552) / Math.max(one.info.width, two.info.width));
    for (const [i, name] of [one, two].entries()) {
      const w = Math.round(name.info.width * scale);
      place(await sharp(name.data).resize(w).png().toBuffer(), w, Math.round(name.info.height * scale), axis, 231 + 164 * i);
    }
    await line("и", 315, 42, accent, 72);
  }
  if (card.date) await line(card.date, 525, 46, ink, centered ? 800 : stationery ? 450 : 540);
  return finish();
}
