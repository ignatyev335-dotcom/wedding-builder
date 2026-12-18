import Image from "next/image";
import { Camera, Expand, Pencil } from "lucide-react";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { designPortrait } from "./design-proof";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { demoPortraitFor } from "@/features/onboarding/lib/demo-portraits";
import a from "./atelier.module.css";

export function BasicPortrait({editCover,preview,pick}:{
  editCover?:(upload:boolean)=>void;preview:()=>void;pick?:()=>void;
}) {
  const v=useWeddingStore();
  const {photo,postWedding}=designPortrait(v,"mobile");
  const theme=editorialThemes.find(t=>t.code===v.currentTheme);
  return <section className={a.portrait} aria-label="Обложка приглашения">
    <button className={a.image} type="button" onClick={preview} aria-label="Посмотреть приглашение">
      <Image unoptimized src={photo || demoPortraitFor(v.currentTheme) || "/vowly/landing/cover-2027.webp"} alt="" fill priority/>
      <span>{photo ? theme?.name : "Пример фото"}</span><Expand size={18} aria-hidden/>
    </button>
    <div className={a.photoActions}>
      {editCover && !postWedding && <button type="button" onClick={()=>editCover(!photo)}>
        <Camera size={18}/>{photo?"Изменить фото":"Добавить фото"}
      </button>}
      {pick && !postWedding && <button type="button" data-pick-section onClick={()=>pick()}>
        <Pencil size={16}/>Править вживую
      </button>}
    </div>
  </section>;
}
