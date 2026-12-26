import type { EventIconCode } from "@/entities/wedding/model";
import type { rendererFor } from "./registry";

type Theme = ReturnType<typeof rendererFor>;
type Drawing = Exclude<EventIconCode,"none">;
const illustrated = ["welcome","vows","dinner","dance","cake","neutral"];
const seaNames:Partial<Record<Drawing,string>> = {vows:"rings", dance:"music", welcome:"glass"};

export function eventArt(text:string):Drawing {
  if (/встреч|сбор|аперитив/i.test(text)) return "welcome";
  if (/церемон|роспись|регистрац|клятв|загс/i.test(text)) return "vows";
  if (/ужин|банкет|фуршет/i.test(text)) return "dinner";
  if (/танц|дискотек|танец|музык/i.test(text)) return "dance";
  if (/фото|съёмк|съемк/i.test(text)) return "photo";
  if (/трансфер|отъезд|автобус/i.test(text)) return "travel";
  if (/букет|цветы/i.test(text)) return "flowers";
  if (/вечеринк|весель|салют/i.test(text)) return "party";
  return /торт|десерт/i.test(text) ? "cake" : "neutral";
}

// Missing artwork in earlier editions uses the matching line symbol, never a different event.
export function programArt(theme:Theme, icon:Drawing) {
  if (theme==="vinyl") {
    const cutout:Partial<Record<Drawing,string>>={vows:"rings", dance:"phones", party:"mirror", heart:"charm", neutral:"glint"};
    return cutout[icon] ? "/invitations/vinyl/"+cutout[icon]+".webp" : undefined;
  }
  if (theme==="party" || theme==="riviera" || theme==="blue" || theme==="hydrangea") return "/invitations/"+theme+"/"+icon+".webp";
  if (theme==="paper") return "/invitations/paper/"+icon+".webp";
  if (theme==="meadow" && icon==="neutral") return "/invitations/meadow/sparks.svg";
  if (theme==="meadow") return "/invitations/meadow/"+(icon==="heart"?"love":icon)+".webp";
  if (theme==="flash") return "/invitations/flash/"+icon+".svg";
  if (theme==="iris" || theme==="orangerie") return "/invitations/orangerie/"+icon+".webp";
  if (theme==="limonaia") return "/invitations/limonaia/"+icon+".webp";
  if (theme==="sea") return "/invitations/sea/"+(seaNames[icon]??icon)+".webp";
  if (["amalfi","opera","fields","uzor"].includes(theme) && illustrated.includes(icon)
    && !(theme==="uzor" && icon==="cake")) return "/invitations/"+theme+"/event-"+icon+".webp";
}
