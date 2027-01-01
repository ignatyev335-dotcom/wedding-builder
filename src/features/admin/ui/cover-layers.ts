import { isCanvas } from "@/invitations/registry";
import { coverLayers, events, stickerSlots, textSlots, type Block, type Layer, type Tuning } from "@/invitations/kadr/layout";

const names: Record<Layer,string> = {
  free1:"Надпись 1", free2:"Надпись 2", free3:"Надпись 3",
  names: "Имена", date: "Дата", strip: "Фотоплёнка", tape: "Скотч",
  label: "Мы женимся", clip: "Скрепка", arrow: "Стрелка", underline: "Росчерк",
  title: "Заголовок", copy: "Текст", picture: "Фото", action: "Кнопки", caption: "Подпись",
  background: "Фон блока", decal1: "Декор 1", decal2: "Декор 2", decal3: "Декор 3", symbol: "Рисунок",
  welcome: "Сбор гостей", vows: "Церемония", dinner: "Ужин", dance: "Танцы",
  cake: "Торт", photo: "Фотосессия", travel: "Трансфер", flowers: "Букет", party: "Вечеринка",
  heart: "Сердце", neutral: "Другое событие",
};

const panels: Record<Exclude<Block,"HERO">,Partial<Record<Layer,string>>> = {
  WELCOME: {title:"Приветствие",copy:"Приглашение"},
  CALENDAR: {picture:"Календарь"},
  COUNTDOWN: {title:"Заголовок",copy:"Отсчёт"},
  GALLERY: {title:"Заголовок",picture:"Галерея",copy:"История"},
  TIMELINE: {title:"Заголовок",symbol:"Знак у заголовка",caption:"Время",copy:"События"},
  MAP: {title:"Заголовок",picture:"Фото площадки",caption:"Название",copy:"Адрес",action:"Карта и маршрут"},
  TRANSFER: {title:"Заголовок",symbol:"Транспорт",copy:"Место и время"},
  DRESS_CODE: {title:"Заголовок",copy:"Пояснение",picture:"Палитра",action:"Образы"},
  WISHLIST: {title:"Заголовок",symbol:"Иллюстрация",copy:"Пожелания"},
  COORDINATOR: {title:"Заголовок",picture:"Портрет",caption:"Имя",action:"Связаться"},
  FAQ: {title:"Заголовок",caption:"Вопросы",copy:"Ответы"},
  RSVP: {title:"Заголовок",copy:"Форма ответа"},
  FOOTER: {title:"Финальная фраза",picture:"Снимок"},
  POST_WEDDING: {title:"Заголовок",picture:"Снимок",caption:"Имена",copy:"Благодарность"},
};
export const isSticker = (id: Layer) => stickerSlots.some(slot=>slot===id);
export const isIcon = (id: Layer) => id==="symbol" || events.some(kind=>kind===id);
export const layerTitle = (block:Block, id:Layer) => (block!=="HERO" && panels[block][id]) || names[id] || id.replace(/^free/,"Надпись ").replace(/^decal/,"Декор ");

export function availableLayers(block:Block, desktop:boolean, count:number, group:Partial<Record<Layer,Tuning>>, allEvents:boolean, edition="KADR", icons:Layer[]=events.slice(0,4)) {
  const result: Layer[] = block === "HERO" ? coverLayers.filter(layer => {
    if (layer === "clip") return !count;
    if (layer === "arrow") return !desktop && count === 3;
    if (layer === "strip" || layer === "tape") return !!count;
    return true;
  }) : (Object.keys(panels[block]) as Layer[]).filter(layer=>!(block==="FOOTER" && !count && layer==="picture"));
  if (edition!=="KADR") {
    if (block==="HERO") result.splice(0,result.length,"names","label",...count ? ["strip" as const] : []);
    for (let i=result.length-1;i>=0;i--) {
      const layer=result[i];
      if (layer==="symbol" || (layer==="action" && block!=="MAP") ||
          (block==="FOOTER" && layer==="picture") || (block==="POST_WEDDING" && layer==="caption") ||
          (block==="DRESS_CODE" && layer==="copy" && !isCanvas(edition) && !["LUNA","BLOOM","LAKE","KISS","WINDOWS","TABLE","VOW","MINIMAL","LIMONAIA","SVET","IRIS","RECORD","VOLGA","VINYL","SWEET","RIVIERA","BLUE","TEREM","SCARF","EMBOSS","PARTY","LILAC","HYDRANGEA"].includes(edition)))
        result.splice(i,1);
    }
  }
  if (["VOW","TABLE","WINDOWS","KISS","LAKE","BLOOM","LUNA"].includes(edition) && block==="CALENDAR") {
    result.push("caption","title");
    if (edition==="VOW") result.push("action");
  }
  if (["TABLE","WINDOWS","KISS","LAKE","BLOOM","LUNA"].includes(edition)) {
    if (block==="TRANSFER") result.push("caption");
    if (block==="DRESS_CODE") result.push("action");
    if (block==="COORDINATOR") result.push("copy");
  }
  if (edition==="VOW" && block==="TIMELINE" && count===3) result.push("picture");
  if (block==="TIMELINE") result.push(...(allEvents ? events : new Set(icons)));
  return [...result,...textSlots.filter(id=>group[id]),...stickerSlots.filter(id=>group[id]?.art)];
}

export function paper(block:Block) {
  if (["WELCOME","CALENDAR","COUNTDOWN","TRANSFER","RSVP"].includes(block)) return "#0a1389";
  if (["HERO","TIMELINE","DRESS_CODE","FOOTER","POST_WEDDING"].includes(block)) return "#cef2c5";
  return "#f9f6f1";
}
export function defaultInk(block:Block, layer:Layer) {
  if (paper(block)!=="#0a1389") return "#0a1389";
  if (block==="COUNTDOWN" || block==="WELCOME" && layer==="title" || block==="TRANSFER" && layer==="symbol") return "#cef2c5";
  return "#ffffff";
}
