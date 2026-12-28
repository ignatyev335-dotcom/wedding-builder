"use client";

import {useEffect,useState} from "react";
import {FileClock} from "lucide-react";
import {areas} from "../lib/operations";
import {events} from "../server/operations";
import {downloadTable} from "./download-table";
import s from "./workspace.module.css";

export function AuditLogPanel({initial,scope=""}:{initial:Awaited<ReturnType<typeof events>>;scope?:string}){
  const defaults={q:"",section:scope,from:"",to:"",system:"",page:0};
  const [params,change]=useState(defaults);
  const [data,set]=useState(initial);
  const [loading,busy]=useState(false);
  const [error,warn]=useState(false);
  const {q,section,from,to,system,page}=params;
  function apply(p:Partial<typeof defaults>){
    busy(true);warn(false);change(prev=>({...prev,page:0,...p}));
  }
  useEffect(()=>{
    if(!loading)return;
    let stale=false;
    const timer=setTimeout(async()=>{
      try{
        const result=await events(page,section,q,from,to,system);
        if(!stale)set(result);
      }catch{if(!stale)warn(true);}
      finally{if(!stale)busy(false);}
    },280);
    return ()=>{stale=true;clearTimeout(timer);};
  },[loading,page,section,q,from,to,system]);
  const rows=error||loading?[]:data.rows;
  return <section className={s.paper} aria-label="Записи журнала">
    <div className={s.auditTools}>
      <input type="search" maxLength={120} aria-label="Поиск в журнале" placeholder="Действие, номер или почта" value={q} onChange={e=>apply({q:e.target.value})}/>
      {!scope && <select aria-label="Раздел журнала" value={section} onChange={e=>apply({section:e.target.value})}>
        <option value="">Все разделы</option>
        {Object.entries(areas).map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select>}
      <select aria-label="Кто выполнил" value={system} onChange={e=>apply({system:e.target.value})}>
        <option value="">Все действия</option><option value="person">Администратор</option><option value="auto">Система</option>
      </select>
    </div>
    <div className={s.dates}>
      <label>С <input type="date" value={from} max={to} onChange={e=>apply({from:e.target.value})}/></label>
      <label>По <input type="date" value={to} min={from} onChange={e=>apply({to:e.target.value})}/></label>
      <button className={s.editorLink} onClick={()=>apply(defaults)}>Сбросить</button>
      <button className={s.editorLink} disabled={!rows.length} onClick={()=>downloadTable("journal-"+(page+1),[
        ["Время МСК","Раздел","Автор","Событие","Описание","Объект"],
        ...rows.map(v=>[v.date,v.section,v.actor,v.action,v.description,v.object||""])])}>CSV этой страницы</button>
    </div>
    {rows.length?rows.map(log=><article className={s.auditRow} key={log.id}>
      <FileClock size={17} aria-hidden/>
      <div className={s.ledgerLabel}><strong>{log.description}</strong>
        <small>{log.section} · {log.actor}{log.object && " · "+log.object}</small>
        <small>{log.action}</small>
      </div>
      <time>{log.date} МСК</time>
    </article>):<p role="status">{loading?"Ищем…":error?"Проверьте даты или повторите запрос.":"Нет событий по заданным условиям."}</p>}
    {(page>0||data.more)&&<div className={s.dates}>
      <button className={s.editorLink} disabled={loading||!page} onClick={()=>apply({page:page-1})}>Назад</button>
      Страница {page+1}
      <button className={s.editorLink} disabled={loading||!data.more} onClick={()=>apply({page:page+1})}>Далее</button>
    </div>}
  </section>;
}
