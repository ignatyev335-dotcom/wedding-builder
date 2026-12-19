import Image from "next/image";
import { CakeSlice, Camera, CarFront, Flower2, Heart, Music2, PartyPopper, Sparkles, Utensils, Wine } from "lucide-react";
import type { EventIconCode } from "@/entities/wedding/model";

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

export function eventArt(text:string) {
  if (/встреч|сбор|аперитив/i.test(text)) return "welcome";
  if (/церемон|роспись|регистрац|клятв/i.test(text)) return "vows";
  if (/ужин|банкет|фуршет/i.test(text)) return "dinner";
  if (/танц|дискотек|танец/i.test(text)) return "dance";
  return /торт|десерт/i.test(text) ? "cake" : "neutral";
}

export function ProgramIcon({icon,title,art}:{icon?:EventIconCode;title:string;art:string}) {
  if (icon === "none") return <svg width="0" height="0" aria-hidden="true"/>;
  if (icon) return <EventSymbol icon={icon}/>;
  const kind = eventArt(title);
  const name = kind === "cake" && art === "/invitations/uzor/" ? "neutral" : kind;
  return <Image width={34} height={34} unoptimized src={art+"event-"+name+".webp"} alt=""/>;
}
