"use client";

import {useEffect,useRef} from "react";
import type { CoupleAttendanceCode, LanguageCode } from "@/entities/wedding/model";
import type { StudioPresentation } from "../contract";
import {designLayers} from "../layout-layers";
import s from "./reply.module.css";

const lines={
  RU:["Кто придёт?","Вместе","Только ","Не сможем","До встречи под звёздами!","Будем скучать!"],
  EN:["Who's coming?","Both of us","Only ","Neither of us","See you soon!","We'll miss you!"],
  ZH:["谁会来？","两人都来","只有","都不来","到时见！","我们会想念你！"],
};

export function LunaGuests({names,prompt,language,value,onChange}:{
  names:[string,string];prompt?:string;language:LanguageCode;
  value:CoupleAttendanceCode|null;onChange:(choice:CoupleAttendanceCode|null)=>void
}){
  const [title,both,only,none]=lines[language];
  const options:[CoupleAttendanceCode,string][]=[
    ["BOTH",both],["PRIMARY",only+names[0]],["PARTNER",only+names[1]],["NONE",none]
  ];
  return <fieldset className={s.guests}>
    <legend>{prompt||title}</legend>
    <div>{options.map(([code,text])=><button type="button" key={code} aria-pressed={value===code}
      onClick={()=>onChange(code)}>{text}</button>)}
      
    </div>
  </fieldset>;
}

export function LunaReceipt({attending,language}:{attending:boolean;language:LanguageCode}){
  const mark=useRef<HTMLDivElement>(null);
  useEffect(()=>{mark.current?.scrollIntoView({block:"nearest",behavior:"instant"})},[]);
  return <div ref={mark} className={s.receipt}><i aria-hidden="true">✦</i>{lines[language][attending?4:5]}</div>;
}

export function LunaReply({invitation,reply,layout,demo,rehearsal}:StudioPresentation){
  const {part,words}=designLayers(layout);
  const title=invitation.headings?.RSVP||invitation.question;
  return <div className={s.form}>
    <h2 {...part("RSVP","title")}>{words("RSVP","title",title||"Вы с нами?",!demo&&!!title)}</h2>
    {rehearsal&&!invitation.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
    <div {...part("RSVP","copy")}>{reply}</div>
  </div>;
}
