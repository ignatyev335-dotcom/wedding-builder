"use client";

import {useEffect,useRef} from "react";
import type { LanguageCode } from "@/entities/wedding/model";
import { weddingQuestion } from "@/invitations/attendance";
import { CoupleChoice, type CoupleChoiceProps } from "../couple-choice";
import type { StudioPresentation } from "../contract";
import {designLayers} from "../layout-layers";
import s from "./reply.module.css";

const lines = {
  RU: ["Ура, увидимся!", "Спасибо за ответ!"],
  EN: ["See you soon!", "We'll miss you!"],
  ZH: ["到时见！", "我们会想念你！"],
};

export function BloomGuests(props: CoupleChoiceProps) {
  return <CoupleChoice {...props} className={s.petal}><span aria-hidden="true"/></CoupleChoice>;
}

export function BloomReceipt({attending,language}:{attending:boolean;language:LanguageCode}){
  const mark=useRef<HTMLDivElement>(null);
  useEffect(()=>{mark.current?.scrollIntoView({block:"nearest",behavior:"instant"})},[]);
  return <div ref={mark} className={s.receipt}><i aria-hidden="true"/>{lines[language][attending ? 0 : 1]}</div>;
}

export function BloomReply({invitation,reply,layout,demo,rehearsal}:StudioPresentation){
  const {part,words}=designLayers(layout);
  const title=invitation.headings?.RSVP||invitation.question;
  return <div className={s.form}>
    <h2 {...part("RSVP","title")}>{words("RSVP","title",title || weddingQuestion,!demo&&!!title)}</h2>
    {rehearsal&&!invitation.chapters.includes("RSVP")&&<p data-rsvp-hidden="">Анкета скрыта от гостей.</p>}
    <div {...part("RSVP","copy")}>{reply}</div>
  </div>;
}
