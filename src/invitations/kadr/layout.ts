import { coverPhotoCounts } from "@/invitations/presets";
import type { Anchor } from "@/invitations/kadr/anchors";
import type { StudioChapter as Chapter } from "../contract";

export const blocks = {
  HERO: "Обложка", WELCOME: "Приветствие", CALENDAR: "Календарь", GALLERY: "Наша история",
  MAP: "Место встречи", TIMELINE: "Программа", DRESS_CODE: "Дресс-код", WISHLIST: "Пожелания",
  COORDINATOR: "Координатор", TRANSFER: "Трансфер", RSVP: "Анкета", FAQ: "Вопросы и ответы",
  COUNTDOWN: "Обратный отсчёт", FOOTER: "До встречи", POST_WEDDING: "После свадьбы",
} satisfies Record<Chapter | "HERO" | "FOOTER" | "POST_WEDDING", string>;
export type Block = keyof typeof blocks;
export const blockIds = Object.keys(blocks) as Block[];
export const photoCounts = coverPhotoCounts("KADR");
type Device = "phone" | "desktop";
export type Variant = `${Device}${number}` | `${Device}-${Exclude<Block,"HERO">}`;
export function variant(desktop: boolean, count: number, block: Block = "HERO"): Variant {
  const device = desktop ? "desktop" : "phone";
  return block==="HERO" ? `${device}${count}` : `${device}-${block}`;
}
export const variantPairs = blockIds.flatMap(block => (block==="HERO" ? photoCounts : [0])
  .map(count=>[variant(false,count,block),variant(true,count,block)] as const));
export const variants = variantPairs.flat();
export const coverLayers = ["names","date","underline","arrow","strip","tape","label","clip"] as const;
export const textSlots = Array.from({length:24},(_,i)=>`free${i+1}` as const);
export const isTextSlot = (id: Layer) => textSlots.some(slot=>slot===id);
export const defaultTitles: Partial<Record<Block,string>> = {
  WELCOME:"Дорогие друзья!", COUNTDOWN:"До свадьбы осталось", GALLERY:"Наша история", TIMELINE:"Программа",
  MAP:"Где встречаемся", TRANSFER:"Трансфер", DRESS_CODE:"Дресс-код", WISHLIST:"Пожелания",
  COORDINATOR:"Координатор", FAQ:"Вопросы и ответы", RSVP:"Вы с нами?", FOOTER:"До встречи!", POST_WEDDING:"Спасибо!",
};
export function templateText(block:Block, layer:Layer) {
  if (layer==="title") return defaultTitles[block];
  if (block==="HERO" && layer==="label") return "Мы женимся";
  if (block==="DRESS_CODE" && layer==="copy") return "Будем рады, если вы поддержите эту палитру.";
  if (block==="DRESS_CODE" && layer==="action") return "Примеры образов";
}
export const alignments = ["left","center","right"] as const;
export const stickerSlots = Array.from({length:64},(_,i)=>`decal${i+1}` as const);
export const events = ["welcome","vows","dinner","dance","cake","photo","travel","flowers","party","heart","neutral"] as const;
export const layers = [...coverLayers, ...stickerSlots, ...textSlots, ...events, "title","copy","picture","caption","action","symbol","background"] as const;
export type Layer = typeof layers[number];
export const fontLabels = {
  Kadr: "Oswald", Pen: "Caveat", Georgia: "Georgia", Arial: "Arial",
  Golos: "Golos Text",
  Inter: "Inter",
  Montserrat: "Montserrat",
  Playfair: "Playfair Display",
  Oranienbaum: "Oranienbaum",
  Prata: "Prata",
  Noto: "Noto Serif Display",
  NotoItalic: "Noto Serif · курсив",
  OldStandard: "Old Standard TT",
  OldItalic: "Old Standard · курсив",
  BadScript: "Bad Script",
  Marck: "Marck Script",
  Vibes: "Great Vibes",
  Ponomar: "Ponomar",
  Triodion: "Triodion",
} as const;
export const fonts = {
  Kadr: "Kadr, Impact, sans-serif", Pen: "Pen, cursive", Georgia: "Georgia, serif", Arial: "Arial, sans-serif",
  Golos: "KadrGolos, sans-serif",
  Inter: "KadrInter, sans-serif",
  Montserrat: "KadrMontserrat, sans-serif",
  Playfair: "KadrPlayfair, serif",
  Oranienbaum: "KadrOranienbaum, serif",
  Prata: "KadrPrata, serif",
  Noto: "KadrNoto, serif",
  NotoItalic: "KadrNotoItalic, serif",
  OldStandard: "KadrOldStandard, serif",
  OldItalic: "KadrOldItalic, serif",
  BadScript: "KadrBadScript, cursive",
  Marck: "KadrMarck, cursive",
  Vibes: "KadrVibes, cursive",
  Ponomar: "KadrPonomar, serif",
  Triodion: "KadrTriodion, serif",
};
export const objects = {
  foil: "Сердце из фольги", binder: "Зажим", camera: "Мыльница", bow: "Бант",
  blueTape: "Синий скотч", negative: "Негатив", sticker: "Сердце", pin: "Булавка",
  stamp: "Марка", disco: "Зеркальный шар", check: "Клетчатая лента", rings: "Обручальные кольца",
  roll: "Катушка", star: "Стеклянная звезда", lips: "Поцелуй", plane: "Самолётик",
};
export const drawings = {
  toast: "Бокалы", vows: "Кольца", plate: "Ужин", dance: "Танцы",
  cake: "Торт", flash: "Фотоаппарат", bus: "Микроавтобус", map: "Карта",
  gift: "Подарок", call: "Телефон", letter: "Письмо", ask: "Вопрос",
  clock: "Будильник", dress: "Платье", heart: "Сердечко", flight: "Полёт",
};
export const themedArt = {
  "hydrangea/sprig":"Веточка гортензии", "hydrangea/rule":"Росчерк", "hydrangea/coach":"Карета",
  "blue/hills":"Берега", "blue/sun":"Закат", "blue/ferry":"Паром", "blue/cabin":"Пристань", "blue/book":"Альбом",
  "riviera/key":"Ключ от номера", "riviera/sun":"Восход над морем", "riviera/stamp":"Марка с поездом",
  "riviera/vine":"Бугенвиллея", "riviera/gulls":"Чайки над бухтой", "riviera/corner":"Латунный уголок",
  "riviera/parasol":"Бумажный зонтик", "riviera/dance":"Граммофон", "riviera/travel":"Кабриолет",
  "sea/boat":"Парусник", "sea/beacon":"Маяк", "sea/compass":"Компас", "sea/letter":"Письмо с моря", "sea/gulls":"Чайки",
  "limonaia/branch":"Лимонная ветка", "limonaia/pitcher":"Кувшин", "limonaia/slice":"Лимон", "limonaia/bowl":"Майолика",
  "orangerie/iris":"Ирис", "orangerie/brooch":"Брошь", "orangerie/key":"Ключ", "orangerie/dragon":"Стрекоза",
  "flash/lip":"Отпечаток", "flash/star":"Вспышка", "flash/clip":"Скрепка", "flash/cherries":"Вишня",
  "sweet/bow":"Атласный бант", "sweet/cherries":"Спелые вишни", "sweet/etching":"Вишнёвая гравюра",
  "sweet/gift":"Веточка с бантом", "sweet/fork":"Винтажная вилка", "sweet/ribbon-fork":"Сервировка",
  "sweet/heart":"Конфета-сердце", "sweet/phone":"Телефон", "sweet/slice":"Кусочек торта", "sweet/ribbon":"Атласная лента",
  "vinyl/vinyl":"Пластинка", "vinyl/glint":"Хромированная искра", "vinyl/charm":"Подвеска",
  "vinyl/phones":"Наушники", "vinyl/tape":"Кассета", "vinyl/rings":"Кольца из серебра",
  "vinyl/mirror":"Диско-шар", "vinyl/pick":"Медиатор", "vinyl/cherries":"Вишни с бантом",
  "svet/rings":"Кольца на свету", "svet/ring":"Кольцо",
};
export const artwork = { ...objects, ...drawings, ...themedArt };
export type Upload = `/uploads/admin/decor-${string}.${"webp"|"png"}`;
export type Art = keyof typeof artwork | Upload;
export const artKeys = Object.keys(artwork) as (keyof typeof artwork)[];
export function isUpload(value:string): value is Upload {
  return /^\/uploads\/admin\/decor-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:webp|png)$/.test(value);
}
export function sprite(id: Art) {
  if (isUpload(id)) return "url("+id+") center / contain no-repeat";
  if (Object.hasOwn(themedArt,id)) return "url(/invitations/"+id+".webp) center / contain no-repeat";
  const pos = artKeys.indexOf(id);
  const index = pos % 16;
  const url = "/invitations/kadr/" + (pos < 16 ? "objects" : "doodles") + ".webp";
  return `url(${url}) ${index%4*100/3}% ${Math.floor(index/4)*100/3}% / 400% 400% no-repeat`;
}
export const limits = { x: [-65,65], y: [-85,85], size: [40,180], stretchX: [25,250], stretchY: [25,250], leading: [75,240], angle: [-180,180], opacity: [0,100] } as const;
export type Property = keyof typeof limits;
export const galleryStyles = {
  panorama:"Панорама", arch:"Арка", pair:"Диптих", trio:"Триптих",
  mosaic:"Мозаика", film:"Киноплёнка", stack:"Внахлёст", grid:"Фотосетка",
} as const;
export type GalleryStyle = keyof typeof galleryStyles;
export const spacingRange = [50,180] as const;
type Adjustment = Partial<Record<Property, number>> & { locked?:boolean; group?:number; depth?:number; flipX?:boolean; flipY?:boolean; shadow?:number; font?: keyof typeof fonts; color?: string; art?: Art; anchor?: Anchor; text?: string; align?: typeof alignments[number] };
type Row = Omit<Adjustment, "art" | "anchor" | "text">;
export type Tuning = Adjustment & { rows?: Record<string,Row>; spacing?:number; gallery?:GalleryStyle };

export function isTimelineRow(block:Block, layer:Layer) {
  return block==="TIMELINE" && (layer==="caption" || layer==="copy");
}

// A row is a snapshot, not an additive transform. Resetting it restores the original column.
export function rowValue(entry:Tuning | undefined, index:number):Tuning | undefined {
  if (!entry?.rows) return entry;
  const {rows,...base}=entry;
  return rows[index] ?? (Object.keys(base).length ? base : undefined);
}

export function withRow(entry:Tuning | undefined, index:number, value?:Row):Tuning | undefined {
  const {rows:previous,...base}=entry ?? {};
  const rows={...previous};
  if (value) rows[index]=value;
  else delete rows[index];
  if (Object.keys(rows).length) return {...base,rows};
  return Object.keys(base).length ? base : undefined;
}

export type Layout = Partial<Record<Variant, Partial<Record<Layer, Tuning>>>>;
export type Revision = { number: number; at: string; layout: Layout };
type Demo = import("@/features/onboarding/lib/demo-content").DemoContent;
export type Workshop = { name?:string; revision: number; draft: Layout; releases: Revision[]; demoDraft?:Demo; demo?:Demo };

export function backgroundProps(layout: Layout | undefined, block: Block, count = 0) {
  const phone = layout?.[variant(false,count,block)]?.background?.color;
  const desktop = layout?.[variant(true,count,block)]?.background?.color;
  return { "data-space-phone":layout?.[variant(false,count,block)]?.background?.spacing,
    "data-space-desktop":layout?.[variant(true,count,block)]?.background?.spacing,
    "data-paper-phone": !!phone, "data-paper-desktop": !!desktop,
    style: { "--paper-phone": phone, "--paper-desktop": desktop } as import("react").CSSProperties };
}

// Only emit style values from the supported vocabulary. Distances follow the cover, not the browser.
export function layerProps(layout: Layout | undefined, count: number, layer: Layer, block: Block = "HERO", index=0) {
  const values: Record<string,string> = {};
  const data: Record<string,boolean|string> = { "data-layer": layer };
  for (const device of ["phone","desktop"] as const) {
    const entry = layout?.[variant(device === "desktop", count, block)]?.[layer];
    const tuning = isTimelineRow(block,layer) ? rowValue(entry,index) : entry;
    if (!tuning) continue;
    data[device === "phone" ? "data-phone" : "data-desktop"] = true;
    data[device === "phone" ? "data-phone-font" : "data-desktop-font"] = !!tuning.font;
    const prefix = "--" + device + "-";
    values[prefix+"move"] = (tuning.x ?? 0)+"cqw "+(tuning.y ?? 0)+"cqw";
    const flow = layer==="title" || (layer==="copy" && block!=="COUNTDOWN" && block!=="RSVP");
    const mixed = layer==="title" && tuning.font && tuning.font!=="Kadr";
    const scale = (tuning.size ?? 100)/100;
    const zoom = flow ? 1 : scale;
    const axis = (amount = 100) => String(Math.round(zoom*amount*100)/10000);
    if (tuning.depth!==undefined) {
      data["data-"+device+"-depth"]=true;
      values[prefix+"depth"]=String(tuning.depth);
    }
    if (tuning.shadow) {
      data["data-"+device+"-shadow"]=true;
      values[prefix+"shadow"]="drop-shadow(0 "+tuning.shadow/2+"px "+tuning.shadow+"px rgb(22 16 11 / 32%))";
    }
    values[prefix+"scale"] = tuning.stretchX || tuning.stretchY || tuning.flipX || tuning.flipY
      ? axis((tuning.stretchX??100)*(tuning.flipX?-1:1))+" "+axis((tuning.stretchY??100)*(tuning.flipY?-1:1)) : flow ? "none" : String(scale);
    if (tuning.align) {
      data["data-"+device+"-align"] = tuning.align;
      values[prefix+"align"] = tuning.align;
      values[prefix+"justify"] = tuning.align==="center" ? "center" : tuning.align==="right" ? "end" : "start";
    }
    if (tuning.leading) {
      data["data-"+device+"-leading"] = true;
      values[prefix+"leading"] = String(tuning.leading/100);
    }
    if (tuning.text?.trim()) data["data-"+device+"-text"] = true;
    values[prefix+"type-size"] = String(scale*(mixed ? .82 : 1));
    if (mixed) data["data-"+device+"-mixed"] = true;
    values[prefix+"angle"] = (tuning.angle ?? 0)+"deg";
    values[prefix+"opacity"] = String((tuning.opacity ?? 100)/100);
    if (tuning.color) {
      data["data-"+device+"-color"] = true;
      values[prefix+"color"] = tuning.color;
    }
    if (tuning.art) {
      const drawing = Object.hasOwn(drawings,tuning.art);
      data["data-"+device+"-art"] = true;
      values[prefix+"mask"] = drawing ? sprite(tuning.art) : "none";
      values[prefix+"image"] = drawing ? "currentColor" : sprite(tuning.art);
    }
    values[prefix+"font"] = tuning.font ? fonts[tuning.font] : "inherit";
  }
  return { ...data, style: values as import("react").CSSProperties };
}
