"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X, Settings2 } from "lucide-react";
import { clients, projects } from "../server/directory";
import { workspaceHref, workspaceSections, type WorkspaceSection } from "./workspace-nav";
import s from "./workspace.module.css";

type Result = {title:string; detail:string; href?:string};
const options = [
  ["compact","Уменьшить отступы в списках"],
  ["hideServices","Скрыть строку сервисов на обзоре"],
  ["hideRecent","Скрыть последние приглашения на обзоре"],
  ["hideRank","Скрыть популярные дизайны на обзоре"],
  ["refresh","Обновлять открытый обзор каждые пять минут"],
] as const;
const key = "pz.console.display.v1";
function restore(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    return options.map(([name])=>name).filter(name=>Array.isArray(saved) && saved.includes(name));
  } catch { return []; }
}
function apply(flags:string[]) {
  document.querySelector("[data-admin-workspace]")?.setAttribute("data-display",flags.join(" "));
}
export function Preferences(){
  const [values,set] = useState<string[]>([]);
  const [error,warn] = useState(false);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>set(restore()));
    return ()=>cancelAnimationFrame(frame);
  },[]);
  function save(next:string[]){
    set(next);
    apply(next);
    try { localStorage.setItem(key,JSON.stringify(next)); warn(false); } catch {warn(true);}
  }
  return <section className={s.paper}>
    <h2>Вид панели на этом устройстве</h2>
    {options.map(([name,title])=><label key={name} className={s.option}>
      <input type="checkbox" checked={values.includes(name)} onChange={event=>save(event.target.checked ? [...values,name] : values.filter(v=>v!==name))}/>{title}
    </label>)}
    <button className={s.editorLink} onClick={()=>save([])}>Вернуть исходный вид</button>
    {error && <p role="alert">Браузер не разрешил сохранить настройки.</p>}
    <p>Ctrl / ⌘ + K — поиск по разделам, клиентам и приглашениям. Esc — закрыть поиск.</p>
  </section>;
}

export function CommandBar({active}:{active:WorkspaceSection}) {
  const box = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q,set] = useState("");
  const [matches,update] = useState<Result[]>([]);
  const [status,note] = useState("");
  function open(){box.current?.showModal();input.current?.focus();}
  useEffect(()=>{
    apply(restore());
    box.current?.close();
    function keydown(event:KeyboardEvent){
      if ((event.metaKey || event.ctrlKey) && event.code==="KeyK") {event.preventDefault();open();}
    }
    const timer = active==="overview" && restore().includes("refresh") ? setInterval(()=>{
      if (!document.hidden && !box.current?.open) location.reload();
    },300000) : undefined;
    window.addEventListener("keydown",keydown);
    return ()=>{window.removeEventListener("keydown",keydown);clearInterval(timer);};
  },[active]);
  const term=q.trim();
  useEffect(()=>{
    if (term.length<2) return;
    let stale=false;
    const timer=setTimeout(async()=>{
      try {
        const [p,c]=await Promise.all([projects(term.replace(/^https?:\/\/parazovet\.ru\/wedding\/([^?#]+).*$/,"$1")),clients(term)]);
        if (stale) return;
        const found=[
          ...p.rows.slice(0,5).map(v=>({title:v.couple, detail:v.design+" · "+v.slug,href:"/wedding/"+encodeURIComponent(v.slug)+"?preview=1"})),
          ...c.rows.slice(0,5).map(v=>({title:v.name||v.email||"Без аккаунта",detail:"Клиент · Приглашений: "+v.sitesCount,
            href:workspaceHref("projects")+"&owner="+encodeURIComponent(v.id)})),
        ];
        update(found);note(found.length?"":"Клиентов и приглашений не найдено");
      } catch { if(!stale)note("Поиск недоступен. Проверьте вход в панель."); }
    },320);
    return ()=>{stale=true;clearTimeout(timer);};
  },[term]);
  function search(value:string){
    set(value);
    if(value.trim()!==term){update([]);note(value.trim().length<2?"":"Ищем…");}
  }
  return <div className={s.commands}>
    <button onClick={open}><Search size={18}/>Поиск по панели<kbd>Ctrl K</kbd></button>
    <Link href={workspaceHref("preferences")} aria-label="Настроить панель"><Settings2 size={18}/></Link>
    <dialog ref={box} aria-label="Быстрый поиск" onClose={()=>search("")}>
      <header><input ref={input} placeholder="Раздел, имена, почта или ссылка" aria-label="Быстрый поиск" maxLength={120} value={q} onChange={e=>search(e.target.value)}/>
      <button aria-label="Закрыть" onClick={()=>box.current?.close()}><X size={20}/></button></header>
      {workspaceSections.filter(v=>v.label.toLowerCase().includes(term.toLowerCase())).map(({id,label,icon:Icon})=>
        <Link prefetch={false} key={id} href={workspaceHref(id)} onClick={()=>box.current?.close()}><Icon size={16}/>{label}</Link>)}
      <small role="status">{status}</small>
      {matches.map((v,i)=><a key={i} href={v.href} onClick={()=>box.current?.close()}>{v.title}<small>{v.detail}</small></a>)}
    </dialog>
  </div>;
}
