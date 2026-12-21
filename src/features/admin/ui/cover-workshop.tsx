"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Eye, History, Monitor, Redo2, RotateCcw, Save, Smartphone, Undo2, X } from "lucide-react";
import { layers, limits, variant, type Layer, type Layout, type Property, type Tuning, type Workshop } from "@/invitations/kadr/layout";
import { CoverCanvas } from "./cover-canvas";
import { Controls, normal, titles } from "./cover-controls";
import s from "./cover-workshop.module.css";

type Steps = { past: Layout[]; current: Layout; future: Layout[] };
const clean = (current: Layout): Steps => ({ past: [], current, future: [] });
const equal = (a: Layout,b: Layout) => JSON.stringify(a) === JSON.stringify(b);
const actionPath = "/api/admin/templates/eshche-kadr";

export function CoverWorkshop({ initial }: { initial: Workshop }) {
  const [server, setServer] = useState(initial);
  const [history, record] = useState(() => clean(initial.draft));
  const [busy, saving] = useState(false);
  const [message, notify] = useState("");
  const [width, resize] = useState(390);
  const [full, zoom] = useState(false);
  const [count, photos] = useState(3);
  const [preview, show] = useState(false);
  const [names, sample] = useState<[string,string]>(["Анна","Лев"]);
  const [welcome, greet] = useState(true);
  const [chosen, choose] = useState<Layer>("names");
  const [dialog, open] = useState<"publish" | "history" | "samples">("samples");
  const modal = useRef<HTMLDialogElement>(null);
  const merging = useRef("");
  const desktop = width >= 760;
  const key = variant(desktop,count);
  const { current, past, future } = history;
  const group = current[key] ?? {};
  const dirty = !equal(server.draft,current);
  const release = server.releases[0];
  const unpublished = !equal(release?.layout ?? {},current);
  const list = layers.filter(layer => {
    if (layer === "clip") return !count;
    if (layer === "arrow") return !desktop && count === 3;
    if (layer === "strip" || layer === "tape") return !!count;
    return true;
  });
  const selected = list.includes(chosen) ? chosen : "names";
  const value = group[selected] ?? {};

  useEffect(() => {
    if (!dirty) return;
    function leave(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = true; }
    window.addEventListener("beforeunload",leave);
    return () => window.removeEventListener("beforeunload",leave);
  },[dirty]);

  function change(layout: Layout, merge = "") {
    if (busy || equal(layout,current)) return;
    const extend = merge && merge === merging.current;
    merging.current = merge;
    record({ current:layout, past:extend ? past : [...past.slice(-59),current], future:[] });
    notify("");
  }
  function revert(redo: boolean) {
    merging.current = "";
    if (!redo && past.length) record({ current:past[past.length-1], past:past.slice(0,-1), future:[current,...future] });
    if (redo && future.length) record({ current:future[0], past:[...past,current], future:future.slice(1) });
    notify("");
  }
  function edit(layer: Layer, values: Tuning, merge = false) {
    const next = { ...group };
    const tuning: Tuning = { ...group[layer], ...values };
    for (const prop of Object.keys(limits) as Property[]) {
      const n = tuning[prop];
      if (n === undefined) continue;
      const [min,max] = limits[prop];
      tuning[prop] = Math.min(max,Math.max(min, Math.round(n*100)/100));
      if (tuning[prop] === normal(prop)) delete tuning[prop];
    }
    if (tuning.font === (layer === "names" ? "Kadr" : "Pen")) delete tuning.font;
    if (tuning.color === "#0a1389") delete tuning.color;
    if (Object.keys(values).length && Object.keys(tuning).length) next[layer] = tuning;
    else delete next[layer];
    const layout = { ...current, [key]:next };
    if (!Object.keys(next).length) delete layout[key];
    change(layout, merge ? key + layer + Object.keys(values).join() : "");
  }
  function popup(type: typeof dialog) {
    open(type);
    modal.current?.showModal();
  }
  async function save(action: "publish" | "save") {
    if (busy) return;
    modal.current?.close();
    saving(true);
    merging.current = "";
    notify("");
    try {
      const res = await fetch(actionPath, {
        method:"PATCH", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ action, revision:server.revision, layout:current }),
      });
      const response = await res.json();
      if (!res.ok) throw new Error(response.error || "Не удалось записать изменения.");
      setServer(response);
      record({ ...history, current:response.draft });
      notify(action === "publish" ? "Опубликовано" : "Черновик сохранён");
    } catch (e) {
      notify(e instanceof Error && e.message.startsWith("В другой") ? e.message : "Не удалось сохранить. Попробуйте ещё раз.");
    } finally { saving(false); }
  }
  const state = busy ? "Сохраняю…" : message || (dirty ? "Есть изменения" : unpublished ? "Черновик" :
    release ? "Опубликовано · " + release.number : "Исходный макет");
  return <main className={s.root} data-preview={preview}
    onPointerDownCapture={() => { merging.current = ""; }}
    onKeyDown={event => {
      if (busy || modal.current?.open || (event.target as Element).matches("input,select")) return;
      if (event.key === "Escape") show(false);
      if (!event.metaKey && !event.ctrlKey) return;
      if (event.code === "KeyZ") { event.preventDefault(); revert(event.shiftKey); }
      if (event.code === "KeyS") { event.preventDefault(); if (dirty) void save("save"); }
    }}>
    <div className={s.header}>
      <a href="/admin/dashboard" aria-label="В админку" title="В админку"><ArrowLeft size={20}/></a>
      <div className={s.title}><h1>Ещё кадр</h1><span>Обложка</span></div>
      <span className={s.status} role="status" data-long={state.length>30}>{state}</span>
      <div className={s.actions}>
        {!preview && <>
          <button title="Отменить" aria-label="Отменить" onClick={()=>revert(false)} disabled={busy || !past.length}><Undo2/></button>
          <button title="Повторить" aria-label="Повторить" onClick={()=>revert(true)} disabled={busy || !future.length}><Redo2/></button>
          <button title="История версий" aria-label="История версий" onClick={()=>popup("history")} disabled={busy}><History/></button>
        </>}
        <button className={s.view} onClick={()=>show(!preview)} aria-label={preview?"К правкам":"Посмотреть"}>
          {preview?<X/>:<Eye/>}<span>{preview?"К правкам":"Просмотр"}</span>
        </button>
        {!preview && <>
          <button className={s.save} aria-label="Сохранить черновик" title="Сохранить черновик" disabled={!dirty || busy} onClick={()=>save("save")}>
            <Save/><span>Сохранить</span>
          </button>
          <button className={s.primary} disabled={busy || !unpublished} onClick={()=>popup("publish")}>Опубликовать</button>
        </>}
      </div>
    </div>
    <div className={s.tools}>
      <div className={s.tabs} aria-label="Версия обложки">
        <button onClick={()=>resize(390)} aria-pressed={!desktop} aria-label="Телефон"><Smartphone/><span>Телефон</span></button>
        <button onClick={()=>resize(1440)} aria-pressed={desktop} aria-label="Компьютер"><Monitor/><span>Компьютер</span></button>
      </div>
      <div className={s.width}>
        <input aria-label="Ширина экрана" type="range" min={320} max={1920} step={1} value={width} onChange={event=>resize(+event.target.value)}/>
        <select aria-label="Ширина макета" value={width} onChange={event=>resize(+event.target.value)}>
          {Array.from(new Set([320,360,375,390,430,600,759,760,1024,1280,1440,1920,width])).sort((a,b)=>a-b).map(n=>
            <option key={n} value={n}>{n} px</option>)}
        </select>
        <button aria-pressed={full} onClick={()=>zoom(!full)} title={full?"Вписать в окно":"Реальный размер"}>{full?"Вписать":"100%"}</button>
      </div>
      <div className={s.tabs} aria-label="Число фотографий">
        {[0,1,2,3].map(n=><button key={n} aria-label={n ? n+" фото" : "Без фото"} aria-pressed={count===n}
          onClick={()=>photos(n)}>{n || "Без фото"}</button>)}
      </div>
      <button className={s.samples} onClick={()=>popup("samples")}>Пример <ChevronDown/></button>
    </div>
    <div className={s.body}>
      {!preview && <aside className={s.layers}>
        <h2>Слои</h2>
        {list.map(id=><button key={id} onClick={()=>choose(id)} aria-pressed={selected===id}
          data-child={["arrow","underline","tape","clip"].includes(id) || id === "label" && count>0}>
          {titles[id]}{group[id] && <i title="Изменён"/>}
        </button>)}
        <p>Двигайте слой мышью или стрелками. С Shift шаг 10 px. Alt отключает привязку к центру.</p>
      </aside>}
      <CoverCanvas {...{width,full,count,selected,names,welcome,preview,group}} layout={current} select={choose} update={edit}/>
      {!preview && <aside className={s.panel} aria-label="Параметры слоя">
        <select className={s.layerSelect} aria-label="Слой" value={selected} onChange={event=>choose(event.target.value as Layer)}>
          {list.map(id=><option key={id} value={id}>{titles[id]}</option>)}
        </select>
        <Controls key={key+selected} layer={selected} value={value} width={width}
          reset={()=>edit(selected,{})} update={(values,merge)=>edit(selected,values,merge)}/>
        <div className={s.note}>
          <b>{desktop?"Компьютер":"Телефон"} · {count ? count+" фото" : "без фото"}</b>
          <p>Правки относятся только к этому варианту. При смене ширины сдвиг меняется пропорционально.</p>
        </div>
      </aside>}
    </div>
    <dialog className={s.dialog} ref={modal} aria-label={dialog==="history"?"История версий":dialog==="publish"?"Выпуск макета":"Пример"}>
      <div className={s.row}>
        <h2>{dialog==="history"?"История версий":dialog==="publish"?"Опубликовать обложку?":"Данные примера"}</h2>
        <button onClick={()=>modal.current?.close()} aria-label="Закрыть"><X/></button>
      </div>
      {dialog === "publish" ? <>
        <p>Все варианты «Ещё кадра» станут доступны в демо и при создании новых проектов. Существующие приглашения останутся как есть.</p>
        <button className={s.primary} onClick={()=>save("publish")}>Подтвердить публикацию</button>
      </> : dialog === "history" ? <>
        <p>Загрузите версию в рабочий макет. Публикация останется прежней, пока вы не выпустите изменения.</p>
        {[...server.releases,{ number:0,at:"",layout:{} }].map(item=>
          <button className={s.version} disabled={equal(item.layout,current)} key={item.number}
            onClick={()=>{ change(item.layout); modal.current?.close(); }}>
            <RotateCcw/>{item.number ? "Версия "+item.number+" · "+new Date(item.at).toLocaleDateString("ru-RU") : "Исходный макет"}
          </button>)}
      </> : <>
        <p>Эти имена и приветствие используются только для проверки вёрстки.</p>
        <div className={s.fields}>
          {names.map((name,i)=><input key={i} maxLength={32} aria-label={i?"Второе имя":"Первое имя"} value={name}
            onChange={event=>sample(i?[names[0],event.target.value]:[event.target.value,names[1]])}/>)}
        </div>
        <div className={s.fields}>
          <button onClick={()=>sample(["Анна","Лев"])}>Короткие имена</button>
          <button onClick={()=>sample(["Александра","Константин"])}>Длинные имена</button>
        </div>
        <label><input type="checkbox" checked={welcome} onChange={event=>greet(event.target.checked)}/> С приветствием</label>
        <button className={s.primary} onClick={()=>modal.current?.close()}>Посмотреть</button>
      </>}
    </dialog>
  </main>;
}
