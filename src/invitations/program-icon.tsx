import Image from "next/image";
import iconStyle from "./layout-layers.module.css";
import { CakeSlice, Camera, CarFront, Flower2, Heart, Music2, PartyPopper, Sparkles, Utensils, Wine } from "lucide-react";
import type { EventIconCode } from "@/entities/wedding/model";
import { Icon } from "./keepsakes/art";
import { SweetDrawing } from "./sweet/drawing";
import { SvetDrawing } from "./svet/drawing";
import { EventDrawing } from "./zemlyanika/event-drawing";
import { VowEvent } from "./vow/events";
import { TableEngraving } from "./table/icons";
import { WindowsEvent } from "./windows/icons";
import { KissEvent } from "./kiss/icons";
import { LakeEvent } from "./lake/icons";
import { BloomEvent } from "./bloom/icons";
import { designLayers } from "./layout-layers";
import type { Layout } from "./kadr/layout";
import { eventArt, programArt } from "./program-art";

export const eventLabels: Record<EventIconCode,string> = {
  vows:"Кольца", welcome:"Бокал", dinner:"Ужин", dance:"Музыка", cake:"Торт",
  photo:"Фото", travel:"Машина", flowers:"Цветы", party:"Праздник", heart:"Сердце",
  neutral:"Искры", none:"Без иконки",
};

const symbols = {
  welcome:Wine, dinner:Utensils, dance:Music2, cake:CakeSlice, photo:Camera, travel:CarFront,
  flowers:Flower2, party:PartyPopper, heart:Heart, neutral:Sparkles,
};

export function EventSymbol({icon,size=30}:{icon:EventIconCode;size?:number}) {
  if (icon === "none") return null;
  if (icon === "vows") return <svg viewBox="0 0 32 32" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <circle cx="10.5" cy="17" r="9"/><circle cx="21.5" cy="17" r="9"/>
  </svg>;
  const Icon = symbols[icon];
  return <Icon size={size} strokeWidth={1.4} aria-hidden="true"/>;
}

export function ProgramIcon({icon,title,theme,size=34,layout}:{
  layout?:Layout;
  icon?:EventIconCode;title:string;theme:Parameters<typeof programArt>[0];size?:number;
}) {
  if (icon==="none") return null;
  const kind = icon ?? eventArt(title);
  if (layout) return <i className={iconStyle.event} {...designLayers(layout).part("TIMELINE",kind)}>
    <ProgramIcon {...{icon,title,theme,size}}/>
  </i>;
  if (theme==="record" || theme==="volga") return <Icon theme={theme} name={kind} size={size}/>;
  if (theme==="sweet") return <SweetDrawing icon={kind} size={size}/>;
  if (theme==="svet") return <SvetDrawing icon={!icon && /финал|конец вечера/i.test(title) ? "moon" : kind} size={size}/>;
  if (theme==="zemlyanika") return <EventDrawing icon={kind} size={size}/>;
  if (theme==="vow") return <VowEvent icon={kind} size={size}/>;
  if (theme==="table") return <TableEngraving icon={kind} size={size}/>;
  if (theme==="windows") return <WindowsEvent icon={kind} size={size}/>;
  if (theme==="kiss") return <KissEvent icon={kind} size={size}/>;
  if (theme==="lake") return <LakeEvent icon={kind} size={size}/>;
  if (theme==="bloom") return <BloomEvent icon={kind} size={size}/>;
  const src = programArt(theme,kind);
  if (!src) return <EventSymbol icon={kind} size={size}/>;
  return <Image width={size} height={size} style={{objectFit:"contain"}} unoptimized src={src} alt=""/>;
}
