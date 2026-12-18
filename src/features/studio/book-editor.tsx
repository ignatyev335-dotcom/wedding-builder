"use client";

import { ArrowLeft, ArrowRight, Camera, Eye, List, Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { BindingPrint } from "@/invitations/russian-book/binding";
import { book } from "@/invitations/russian-book/settings";
import type { Chapter } from "@/invitations/contract";
import s from "./book-editor.module.css";

type Page = Chapter | "HERO";
const titles = { ...book.chapters, HERO:"Имена и дата" };

export function BookEditor({page, name, date, photo, change, portrait, read, pick, children, toggle, note, finish}:{
  page:Page; name:[string,string]; date:string; photo:boolean;
  change:(chapter:Page|null)=>void; portrait?: (upload:boolean)=>void;
  read:()=>void; pick?:()=>void; finish:()=>void;
  children:ReactNode; toggle?:ReactNode; note?:string|null;
}) {
  const path: readonly Page[] = book.path;
  const index = path.indexOf(page);
  const next = index >= 0 ? path[index+1] : undefined;
  return <section className={s.panel} data-book-page={page} data-studio-block={page} data-open="true">
    <div className={s.bar}>
      <button type="button" onClick={()=>change(null)}><List size={17}/> Все главы</button>
      {index>=0 && <span>Шаг {index+1} из {path.length}</span>}
    </div>
    {page==="HERO" && <div className={s.intro}>
      <button type="button" aria-label="Открыть книгу" onClick={read}>
        <BindingPrint couple={name} date={date}/>
      </button>
      <div>
        <small>Семейная книга</small>
        <h1>{book.title}</h1>
        {portrait && <button type="button" onClick={()=>portrait(!photo)}>
          <Camera size={17}/>{photo?"Кадрировать фото":"Добавить портрет"}
        </button>}
      </div>
    </div>}
    <div className={s.fields}>
      <div className={s.title}><h2 tabIndex={-1}>{titles[page]}</h2>{toggle}</div>
      {note && <p role="status">{note}</p>}
      {children}
    </div>
    <div className={s.tools}>
      {!note && <button type="button" onClick={read}><Eye size={16}/> Как увидят гости</button>}
      {pick && <button type="button" onClick={pick} data-pick-section><Pencil size={15}/> Править в книге</button>}
    </div>
    <div className={s.steps}>
      {index>0 && <button type="button" aria-label="Предыдущий шаг" onClick={()=>change(path[index-1])}>
        <ArrowLeft size={18}/>
      </button>}
      <button type="button" onClick={()=>next ? change(next) : index<0 ? change(null) : finish()}>
        {next ? titles[next] : index<0 ? "К списку глав" : "Перейти к гостям"} <ArrowRight size={18}/>
      </button>
    </div>
  </section>;
}
