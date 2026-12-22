"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Check, Clock, Copy, Gift, Heart, HelpCircle, Images, Mail, MapPin, Palette, Phone, List, Bus, Film, ClipboardCheck } from "lucide-react";
import { ArrowLeft, ChevronDown, Columns2, Eye, History, Monitor, Redo2, RotateCcw, Save, Smartphone, Undo2, X } from "lucide-react";
import { StoryPhotos } from "@/invitations/story-gallery";
import { galleryStyles, spacingRange, type GalleryStyle, isTimelineRow, rowValue, withRow, blockIds, blocks, drawings, isTextSlot, limits, stickerSlots, textSlots, variant, type Block, type Layer, type Layout, type Property, type Tuning, type Workshop } from "@/invitations/kadr/layout";
import { CoverSamples, exampleValues, schedule } from "./workshop-example";
import { themesFor } from "@/features/onboarding/lib/editorial-themes";
import { showcase, type DemoContent } from "@/features/onboarding/lib/demo-content";
import { coverPhotoCounts, desktopWidth } from "@/invitations/presets";
import { editionForSlug } from "@/invitations/registry";
import { sweetLayout } from "@/invitations/sweet/pack";
import { vinylLayout } from "@/invitations/vinyl/pack";
import { DesignPack, type Reference } from "./design-pack";
import { CompositionTools, moveGroup } from "./composition-tools";
import { DemoPanel } from "./demo-panel";
import { useLayoutChecks } from "./use-layout-checks";
import { DecalAnchor } from "./decal-anchor";
import { CoverCanvas } from "./cover-canvas";
import { ArtMenu } from "./art-menu";
import { editDecoration, extendCoverArt, otherDevice, partnerSlot, prepareDecorations, vacantSlot } from "./paired-decor";
import { suggestPlacement, suggestOtherPlacement } from "./suggest-placement";
import { availableLayers, isIcon, isSticker, layerTitle, paper } from "./cover-layers";
import { Controls, normal } from "./cover-controls";
import s from "./cover-workshop.module.css";

type Steps = { past: Layout[]; current: Layout; future: Layout[] };
const clean = (current: Layout): Steps => ({ past: [], current, future: [] });
const equal = (a: Layout,b: Layout) => JSON.stringify(a) === JSON.stringify(b);
const blockIcons = {
  HERO:Film, WELCOME:Mail, COUNTDOWN:Clock, GALLERY:Images, TIMELINE:List, MAP:MapPin, TRANSFER:Bus,
  DRESS_CODE:Palette, WISHLIST:Gift, COORDINATOR:Phone, FAQ:HelpCircle, RSVP:ClipboardCheck, FOOTER:Heart, POST_WEDDING:Camera,
};
export function CoverWorkshop({ initial,slug="eshche-kadr",canvases }: { initial: Workshop;slug?:string;canvases:Record<string,{name:string}> }) {
  const designs=useMemo(()=>themesFor(canvases),[canvases]);
  const theme=designs.find(t=>t.slug===slug)!;
  const edition=editionForSlug(slug);
  const boundary=desktopWidth(edition);
  const router=useRouter();
  const photoCounts=coverPhotoCounts(edition);
  const maxCount=photoCounts[photoCounts.length-1];
  const actionPath="/api/admin/templates/"+slug;
  const [server, setServer] = useState(initial);
  const [demoMode,mode]=useState(false);
  const [demo,setDemo]=useState<DemoContent>(initial.demoDraft ?? initial.demo ?? {});
  const published=useMemo(()=>showcase(theme,{...server.demo,count:undefined}),[server.demo,theme]);
  const data=useMemo(()=>demoMode ? showcase(theme,{...demo,count:undefined}) : published,[demoMode,theme,demo,published]);
  const sampleValues=useMemo(()=>exampleValues(data),[data]);
  const [prepared] = useState(()=>prepareDecorations(initial.draft));
  const [history, record] = useState(() => clean(prepared));
  const [busy, saving] = useState(false);
  const [message, notify] = useState("");
  const [width, setWidth] = useState(390);
  const [widths, remember] = useState({phone:390,desktop:1440});
  const [twin, compare] = useState(false);
  useEffect(()=>{
    const wide=window.matchMedia("(min-width:1061px)");
    function restore() {
      try { compare(wide.matches && window.localStorage.getItem("kadr-two-screens")==="yes"); }
      catch { compare(false); }
    }
    restore();
    wide.addEventListener("change",restore);
    return ()=>wide.removeEventListener("change",restore);
  },[]);
  const [full, zoom] = useState(false);
  const [photoCount, photos] = useState(initial.demo?.count ?? maxCount);
  const count=demoMode ? demo.count ?? maxCount : photoCount;
  const [preview, show] = useState(false);
  const [names, sample] = useState<[string,string]>([data.partnerOneName,data.partnerTwoName]);
  const [example, test] = useState(sampleValues);
  const [line, chooseLine] = useState(0);
  const [copied, copy] = useState<Tuning>();
  const [reference,overlay]=useState<Reference>();
  const referenceUrl=reference?.url;
  useEffect(()=>()=>{if(referenceUrl) URL.revokeObjectURL(referenceUrl);},[referenceUrl]);
  const [placing, place] = useState(false);
  const [welcome, greet] = useState(true);
  const [block, focus] = useState<Block>("HERO");
  const [jump, scroll] = useState<{block: Block; layer?: Layer; index?:number; skipWidth?:number} | null>(null);
  const [allEvents, expand] = useState(false);
  const [target, setTarget] = useState<Layer>("decal1");
  const [chosen, choose] = useState<Layer>("names");
  const [dialog, open] = useState<"new" | "publish" | "history" | "samples" | "graphics" | "checks">("samples");
  const modal = useRef<HTMLDialogElement>(null);
  const workarea = useRef<HTMLDivElement>(null);
  const issues=useLayoutChecks(workarea);
  const merging = useRef("");
  const desktop = width >= boundary;
  const key = variant(desktop,count,block);
  const { current, past, future } = history;
  const raw = current[key] ?? {};
  const group = block==="TIMELINE" ? {
    ...raw, caption:rowValue(raw.caption,line), copy:rowValue(raw.copy,line),
  } : raw;
  const layoutDirty = !equal(server.draft,current);
  const demoDirty=JSON.stringify(server.demoDraft ?? server.demo ?? {})!==JSON.stringify(demo);
  const dirty=demoMode ? demoDirty : layoutDirty;
  const adapted = !demoMode && layoutDirty && current===prepared && server.revision===initial.revision;
  const original = edition==="SWEET" ? sweetLayout : edition==="VINYL" ? vinylLayout : {};
  const release = server.releases[0];
  const unpublished = demoMode ? JSON.stringify(server.demo ?? {})!==JSON.stringify(demo) : !equal(release?.layout ?? original,current);
  const list = availableLayers(block,desktop,count,group,allEvents,edition,schedule(data,false).flatMap(({icon})=>icon==="none"?[]:[icon]));
  if (block==="GALLERY" && !example.story.trim() && list.includes("copy") && (edition!=="SEA" || group.background?.gallery))
    list.splice(list.indexOf("copy"),1);
  const selected = list.includes(chosen) ? chosen : list[0];
  const value = group[selected] ?? {};
  const selectedArt = group[target]?.art;
  const spare = vacantSlot(current,key);
  const decoration = isSticker(selected) ? value.art : undefined;
  const paired = decoration ? partnerSlot(current,key,selected) : selected;
  const shared = decoration && current[otherDevice(key)]?.[paired]?.art===decoration;
  const spread = decoration && block==="HERO" ? extendCoverArt(current,decoration,undefined,photoCounts) : current;
  const onCover = (n:number) => stickerSlots.some(id=>{
    const art = current[variant(desktop,n)]?.[id]?.art;
    return decoration && block==="HERO" ? art===decoration : !!art;
  });
  const missing = photoCounts.filter(n=>!onCover(n)).length;
  function activate(next:number) {
    setWidth(next);
    remember(prev=>({...prev,[next>=boundary ? "desktop" : "phone"]:next}));
  }
  function resize(next:number) {
    if (desktop!==(next>=boundary)) {
      if (decoration) choose(paired);
      scroll({block,layer:decoration ? paired : undefined});
    }
    activate(next);
  }
  function changeCount(next:number) {
    if (busy) return;
    if (demoMode) {setDemo({...demo,count:next});notify("");} else photos(next);
    if (block==="HERO") scroll({block,layer:current[variant(desktop,next)]?.[selected] ? selected : undefined});
  }
  const spareText = textSlots.find(id=>!group[id]);
  function focusWriting() {
    requestAnimationFrame(()=>{
      const input = workarea.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>("aside textarea,aside ."+s.writing+" input");
      if (!input) return;
      input.focus({preventScroll:true});
      input.select();
      input.scrollIntoView({block:"nearest"});
    });
  }
  function revealControls(next:Block,layer?:Layer) {
    if (block!==next || selected!==layer) workarea.current?.querySelector("."+s.panel)?.scrollTo(0,0);
  }
  function visit(next: Block, layer?:Layer, index=0) {
    revealControls(next,layer);
    chooseLine(index);
    if (next==="WELCOME") greet(true);
    focus(next);
    choose(layer ?? (next==="HERO" ? "names" : "title"));
    scroll({block:next,layer,index});
  }
  function select(next:Block,layer:Layer,index:number,screen:number) {
    if (screen!==width) activate(screen);
    revealControls(next,layer);
    chooseLine(index);
    focus(next);
    choose(layer);
    scroll(twin && next!==block ? {block:next,skipWidth:screen} : null);
  }
  function graphics(id:Layer) {
    setTarget(id);
    popup("graphics");
  }
  function title(id:Layer) {
    if (edition!=="KADR") {
      if (id==="strip") return "Обложка";
      if (id==="label") return "Подпись";
      if (id==="picture" && block==="COUNTDOWN") return "Календарь";
    }
    return layerTitle(block,id);
  }
  const dialogTitle = dialog==="new" ? "Новый шаблон" : dialog==="history" ? "История версий" : dialog==="publish" ? (demoMode ? "Опубликовать демо?" : "Опубликовать шаблон?")
    : dialog==="checks" ? "Проверка вёрстки" : dialog==="graphics" ? "Библиотека рисунков" : "Данные примера";

  useEffect(() => {
    if (!demoDirty && (!layoutDirty || adapted)) return;
    function leave(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = true; }
    window.addEventListener("beforeunload",leave);
    return () => window.removeEventListener("beforeunload",leave);
  },[demoDirty,layoutDirty,adapted]);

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
  function setGallery(mode?:GalleryStyle) {
    const layout={...current};
    for (const device of ["phone-GALLERY","desktop-GALLERY"] as const) {
      const group={...current[device]};
      const background={...group.background};
      if (mode) background.gallery=mode;
      else delete background.gallery;
      if (Object.keys(background).length) group.background=background;
      else delete group.background;
      if (Object.keys(group).length) layout[device]=group;
      else delete layout[device];
    }
    change(layout);
    scroll({block:"GALLERY",layer:"picture"});
  }
  function edit(layer: Layer, values: Tuning, merge = false) {
    if(group[layer]?.locked && values.locked!==false) return;
    if(isSticker(layer) && current[otherDevice(key)]?.[partnerSlot(current,key,layer)]?.locked &&
      (!Object.keys(values).length || (values.art && values.art!==group[layer]?.art))) {
      notify("Сначала разблокируйте рисунок на втором экране.");
      return;
    }
    const next = { ...raw };
    const tuning: Tuning = { ...group[layer], ...values };
    for (const prop of Object.keys(limits) as Property[]) {
      const n = tuning[prop];
      if (n === undefined) { delete tuning[prop]; continue; }
      const [min,max] = limits[prop];
      tuning[prop] = Math.min(max,Math.max(min, Math.round(n*100)/100));
      if (prop!=="leading" && tuning[prop] === normal(prop)) delete tuning[prop];
    }
    if (!tuning.group) delete tuning.group;
    if (!tuning.locked) delete tuning.locked;
    if (tuning.spacing===100) delete tuning.spacing;
    if (!tuning.anchor) delete tuning.anchor;
    if (!tuning.font) delete tuning.font;
    if (tuning.color===undefined) delete tuning.color;
    if (tuning.align===undefined) delete tuning.align;
    if (tuning.text===undefined) delete tuning.text;
    if (isTimelineRow(block,layer)) {
      const entry=withRow(raw[layer],line,Object.keys(values).length ? tuning : undefined);
      if (entry) next[layer]=entry;
      else delete next[layer];
    } else if (Object.keys(values).length && Object.keys(tuning).length) next[layer] = tuning;
    else delete next[layer];
    const placement = isSticker(layer) && !group[layer]?.art && next[layer]?.art
      ? suggestOtherPlacement(workarea.current,block,layer,!desktop) : undefined;
    const layout = isSticker(layer) ? editDecoration(current,key,layer,next[layer],placement) : { ...current,[key]:next };
    if (!("anchor" in values) && (values.x!==undefined || values.y!==undefined) && layout[key] && group[layer]?.group) {
      moveGroup(layout[key],layer,group[layer],tuning);
    }
    if (!Object.keys(next).length) delete layout[key];
    if (edition==="SVET" && desktop && (block==="FAQ" || block==="RSVP") && values.spacing!==undefined) {
      const pair=block==="FAQ" ? "desktop-RSVP" : "desktop-FAQ";
      const sibling={...layout[pair]};
      const bg={...sibling.background};
      if (tuning.spacing) bg.spacing=tuning.spacing;
      else delete bg.spacing;
      if (Object.keys(bg).length) sibling.background=bg;
      else delete sibling.background;
      if (Object.keys(sibling).length) layout[pair]=sibling;
      else delete layout[pair];
    }
    change(layout, merge ? key + layer + line + Object.keys(values).join() : "");
  }
  function insertText() {
    if (!spareText) return;
    edit(spareText,{...suggestPlacement(workarea.current,block,spareText,desktop),text:"Новая надпись"});
    visit(block,spareText);
    focusWriting();
  }
  function duplicate() {
    const next = isTextSlot(selected) ? spareText : spare;
    if (!next) return;
    edit(next,{...value,x:(value.x ?? 0)+3,y:(value.y ?? 0)+3});
    visit(block,next);
  }
  function popup(type: typeof dialog) {
    open(type);
    modal.current?.showModal();
  }
  async function create(name:string) {
    if (!name.trim() || busy) return;
    saving(true);
    notify("");
    try {
      const result=await fetch("/api/admin/templates",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name})});
      if(!result.ok) throw Error();
      const {slug:created}=await result.json();
      modal.current?.close();
      router.push("/admin/templates/"+created);
    } catch { notify("Не удалось создать шаблон."); modal.current?.close(); }
    finally { saving(false); }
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
        body: JSON.stringify(demoMode ? {action:action+"Demo",demo,revision:server.revision} : { action, revision:server.revision, layout:current }),
      });
      const response = await res.json();
      if (!res.ok) throw new Error(response.error || "Не удалось записать изменения.");
      setServer(response);
      if (demoMode) {
        setDemo(response.demoDraft);
        if (action==="publish") {
          const updated=showcase(theme,response.demo);
          sample([updated.partnerOneName,updated.partnerTwoName]);
          photos(response.demo.count ?? maxCount);
          test(exampleValues(updated));
        }
      } else record({ ...history, current:response.draft });
      notify(action === "publish" ? "Опубликовано" : "Черновик сохранён");
    } catch (e) {
      notify(e instanceof Error && (e.message.startsWith("В другой") || e.message.startsWith("Проверьте")) ? e.message : "Не удалось сохранить. Попробуйте ещё раз.");
    } finally { saving(false); }
  }
  const state = busy ? "Сохраняю…" : message || (adapted ? "Декор перенесён" : dirty ? "Есть изменения" : unpublished ? "Черновик" :
    demoMode ? "Демо на сайте" : release ? "Опубликовано · " + release.number : "Исходный макет");
  return <main className={s.root} data-preview={preview}
    onPointerDownCapture={() => { merging.current = ""; }}
    onKeyDown={event => {
      if (busy || modal.current?.open || (event.target as Element).closest("dialog")) return;
      if ((event.metaKey || event.ctrlKey) && event.code==="KeyS") {
        event.preventDefault();
        if (dirty) void save("save");
        return;
      }
      if (demoMode) return;
      if ((event.target as Element).closest("input,select,textarea")) return;
      if (!preview && (isTextSlot(selected) || stickerSlots.some(id=>id===selected))) {
        if (event.key==="Delete") { event.preventDefault(); edit(selected,{}); return; }
        if ((event.metaKey || event.ctrlKey) && event.code==="KeyD") { event.preventDefault(); duplicate(); return; }
      }
      if (event.key === "Escape") show(false);
      if (!event.metaKey && !event.ctrlKey) return;
      if (event.code === "KeyZ") { event.preventDefault(); revert(event.shiftKey); }
    }}>
    <div className={s.header}>
      <a href="/admin/dashboard" aria-label="В админку" title="В админку"><ArrowLeft size={20}/></a>
      <div className={s.title}>
        <h1 aria-label={theme.name}><b>{theme.name}</b><ChevronDown size={16}/>
          <select aria-label="Шаблон" disabled={busy} value={slug} onChange={event=>{
            if ((demoDirty || (layoutDirty && !adapted)) && !window.confirm("Выйти без сохранения правок?")) return;
            if(event.target.value==="new") return popup("new");
            router.push("/admin/templates/"+event.target.value);
          }}>
            <option value="new">+ Новый шаблон</option>
            {designs.map(t=><option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </h1>
        <select value={block} aria-label="Блок приглашения" onChange={event=>visit(event.target.value as Block)}>
          {blockIds.map(id=><option key={id} value={id}>{blocks[id]}</option>)}
        </select>
      </div>
      <span className={s.status} role="status" data-long={state.length>30}>{state}</span>
      <div className={s.actions}>
        {!preview && !demoMode && <>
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
        <button onClick={()=>resize(twin ? widths.phone : 390)} aria-pressed={!desktop} aria-label="Телефон"><Smartphone/><span>Телефон</span></button>
        <button onClick={()=>resize(twin ? widths.desktop : 1440)} aria-pressed={desktop} aria-label="Компьютер"><Monitor/><span>Компьютер</span></button>
        <button className={s.twin} aria-label="Рядом" aria-pressed={twin} title="Телефон и компьютер рядом"
          onClick={()=>{
            compare(!twin);
            zoom(false);
            scroll({block,layer:selected});
            try { window.localStorage.setItem("kadr-two-screens",twin ? "no" : "yes"); }
            catch { /* The current session still supports side-by-side editing. */ }
          }}><Columns2/><span>Рядом</span></button>
      </div>
      <div className={s.width}>
        <input aria-label="Ширина экрана" type="range" min={320} max={1920} step={1} value={width} onChange={event=>resize(+event.target.value)}/>
        <select aria-label="Ширина макета" value={width} onChange={event=>resize(+event.target.value)}>
          {Array.from(new Set([320,360,375,390,430,600,boundary-1,boundary,1024,1280,1440,1920,width])).sort((a,b)=>a-b).map(n=>
            <option key={n} value={n}>{n} px</option>)}
        </select>
        <button aria-pressed={full} onClick={()=>zoom(!full)} title={full?"Вписать в окно":"Реальный размер"}>{full?"Вписать":"100%"}</button>
      </div>
      {photoCounts.length>1 && <div className={s.tabs} aria-label="Число фотографий на обложке" title="Фотографии на обложке">
        {photoCounts.map(n=><button key={n} aria-label={n ? n+" фото" : "Без фото"} aria-pressed={count===n}
          data-decorated={onCover(n)} onClick={()=>changeCount(n)}>{n || "Без фото"}</button>)}
      </div>}
      <div className={s.samples}>
        {!preview && <button className={s.mode} disabled={busy} aria-pressed={demoMode}
          onClick={()=>{mode(!demoMode);notify("");visit(block);}}>{demoMode?"К макету":"Демо"}</button>}
        {!demoMode && <button onClick={()=>popup("samples")}>Пример <ChevronDown/></button>}
        <button className={s.checks} aria-label="Проверка вёрстки" title="Проверка вёрстки" data-issues={issues.length>0}
          onClick={()=>popup("checks")}><ClipboardCheck/><span>Проверка</span>{issues.length>0 && <b>{issues.length}</b>}</button>
      </div>
    </div>
    <div ref={workarea} className={s.body}>
      {!preview && <aside className={s.layers} aria-label="Блоки приглашения">
        <h2>Блоки приглашения</h2>
        {blockIds.map(id=>{
          const Icon = blockIcons[id];
          const modified = current[variant(desktop,count,id)];
          return <button key={id} type="button" aria-pressed={id===block} onClick={()=>visit(id)} data-block={id}>
            <Icon aria-hidden/>{blocks[id]}{modified && <i title="Есть правки"/>}
          </button>;
        })}
        {demoMode ? <p>Выберите блок, чтобы изменить фотографии и тексты примера. Здесь видна опубликованная вёрстка.</p> : <p>Стрелки сдвигают слой на 1 px, с Shift — на 10 px. Удерживайте Alt для движения без привязки.</p>}
      </aside>}
      <div className={s.boards} data-twin={twin}>
        {(twin ? [widths.phone,widths.desktop] : [width]).map(screen=>{
          const active=screen===width;
          const wide=screen>=boundary;
          const Icon=wide ? Monitor : Smartphone;
          const device=wide ? "Компьютер" : "Телефон";
          return <div key={twin ? device : "single"} className={s.board} data-screen={wide?"desktop":"phone"} data-active={active}>
            {twin && <button className={s.device} aria-pressed={active} onClick={()=>resize(screen)}>
              <Icon size={15}/>{device} · {screen} px
            </button>}
            <CoverCanvas reference={reference?.board===key?reference:undefined} {...{data,boundary,demoMode,active,full,count,selected,preview,group,block,jump,line}}
              names={demoMode ? [data.partnerOneName,data.partnerTwoName] : names} welcome={demoMode || welcome}
              width={screen} layout={demoMode ? release?.layout ?? original : current} allEvents={!demoMode && allEvents}
              select={select} update={edit} sample={demoMode ? sampleValues : example} write={focusWriting}/>
          </div>;
        })}
      </div>
      {!preview && demoMode && <DemoPanel key={block} {...{data,block,slug,count,demo,busy,notify}} lock={saving}
        change={next=>{setDemo(next);notify("");}}/>}
      {!preview && !demoMode && <aside className={s.panel} aria-label="Параметры слоя">
        <div className={s.blockTools}>
          <label className={s.paper} title="Изменить фон блока">
            <input type="color" aria-label="Фон блока" value={group.background?.color ?? paper(block)}
              onChange={event=>edit("background",{color:event.target.value},true)}/>
            Фон
          </label>
          {group.background?.color && <button className={s.clearPaper} aria-label="Вернуть исходный фон"
            title="Вернуть исходный фон" onClick={()=>edit("background",{color:undefined})}><RotateCcw/></button>}
          <button type="button" className={s.add} disabled={!spareText} onClick={insertText}
            title={spareText ? "Добавить надпись" : "Заняты все 24 надписи"}>+ Текст</button>
          <button type="button" className={s.add} disabled={!spare} title={spare ? "Добавить декор" : "Заняты все 64 слоя декора"}
            onClick={()=>spare && graphics(spare)}>+ Декор</button>
        </div>
        <DesignPack {...{current,slug,actionPath,reference,overlay,busy}} board={key} lock={saving}
          apply={next=>{change(prepareDecorations(next));visit(block);}}/>
        <div className={s.blockSpace}>
          <label>Высота блока
            <input type="range" min={spacingRange[0]} max={spacingRange[1]} step={5}
              aria-label="Высота блока" value={group.background?.spacing ?? 100}
              onChange={e=>edit("background",{spacing:Number(e.target.value)},true)}/>
          </label>
          <button type="button" disabled={!group.background?.spacing} aria-label="Вернуть исходную высоту"
            title="Вернуть исходную высоту" onClick={()=>edit("background",{spacing:100})}>
            {group.background?.spacing ?? 100}% <RotateCcw/>
          </button>
        </div>
        {desktop && group.background?.spacing && block!=="HERO" && block!=="POST_WEDDING" && block!=="FOOTER" && <small className={s.spacingNote}>
          В двух колонках меняются отступы. Общая высота ряда зависит от большей колонки.
        </small>}
        {block==="GALLERY" && <details className={s.compositions} open>
          <summary>Фотоистория · {group.background?.gallery ? galleryStyles[group.background.gallery] : "Как в шаблоне"}</summary>
          <div>
            <button type="button" aria-pressed={!group.background?.gallery} onClick={()=>setGallery()}>
              <Images/>Как в шаблоне
            </button>
            {(Object.keys(galleryStyles) as GalleryStyle[]).map(mode=>
              <button type="button" key={mode} aria-pressed={group.background?.gallery===mode} onClick={()=>setGallery(mode)}>
                <span><StoryPhotos photos={data.galleryPhotos} mode={mode}/></span>{galleryStyles[mode]}
              </button>)}
          </div>
          <small>Для телефона и компьютера. Состав зависит от числа фото.</small>
        </details>}
        {decoration && <div className={s.screens}>
          <div><Smartphone/><Monitor/>
            <strong>{shared ? "На обоих экранах" : "Разные рисунки"}</strong>
          </div>
          <p>{shared ? "Положение и размер свои. Замена и удаление общие." : "В другой версии уже есть свой декор. Правки только здесь."}</p>
          {block==="HERO" && photoCounts.length>1 && <button type="button" disabled={spread===current}
            title="Добавить копии в свободные слои других вариантов. Дальше их можно менять отдельно."
            onClick={()=>place(true)}>
            {!missing ? "На всех обложках" : spread===current ? "Нет свободных слоёв" : "На все обложки"}
          </button>}
        </div>}
        <div className={s.layerName}>Слой</div>
        <select className={s.layerSelect} aria-label="Слой" value={selected} onChange={event=>visit(block,event.target.value as Layer,isTimelineRow(block,selected) && isTimelineRow(block,event.target.value as Layer) ? line : 0)}>
          {list.map(id=><option key={id} value={id}>{group[id]?.locked?"Закреплён · ":""}{title(id)}{group[id]?.group?" · гр. "+group[id]?.group:""}</option>)}
        </select>
        <CompositionTools extra={isSticker(selected) || isTextSlot(selected)} value={value}
          update={(patch,merge)=>edit(selected,patch,merge)}/>
        {!value.locked && <><Controls board={workarea} label={title(selected)} {...{sampleValues,edition}} eventCount={data.timelineEvents.length} line={line} chooseLine={i=>visit(block,selected,i)} allEvents={allEvents} sample={example} updateSample={test} names={names} rename={sample} block={block} pick={()=>graphics(selected)} key={key+selected+line} layer={selected} value={value} width={width}
          reset={()=>edit(selected,{})} update={(values,merge)=>edit(selected,values,merge)}>
          {decoration && <DecalAnchor host={workarea} {...{value,list,block,count}} update={patch=>edit(selected,patch)}/>}
        </Controls>
        <div className={s.shortcuts}>
          {(isTextSlot(selected) || stickerSlots.some(id=>id===selected)) &&
            <button type="button" onClick={duplicate} disabled={!(isTextSlot(selected)?spareText:spare)} title="Ctrl+D">
              <Copy/>Дублировать
            </button>}
          <button type="button" onClick={()=>{
            const {font,color,align,size,angle,opacity,stretchX,stretchY,leading}=value;
            copy({font,color,align,size,angle,opacity,stretchX,stretchY,leading});
          }}>Копировать стиль</button>
          {copied && <button type="button" onClick={()=>edit(selected,copied)}><Check/>Применить стиль</button>}
        </div>
        </>}
        <div className={s.note}>
          <b>{desktop?"Компьютер":"Телефон"} · {block==="HERO" ? (count ? count+" фото" : "без фото") : blocks[block]}</b>
          <p>{block==="HERO" ? "У каждого варианта обложки своя вёрстка. Точки отмечают обложки с декором." : "Правки сохранятся при любом числе фото на обложке."}</p>
          {block==="TIMELINE" && <label><input type="checkbox" checked={allEvents} onChange={e=>{expand(e.target.checked);chooseLine(0);}}/> Все типы событий в примере</label>}
        </div>
      </aside>}
    </div>
    {placing && decoration && <CoverSamples {...{data,photoCounts}} layout={current} art={decoration} names={names} sample={example}
      welcome={welcome} done={next=>{place(false);change(next);}}/>}
    <dialog className={s.dialog} ref={modal} aria-label={dialogTitle} data-library={dialog==="graphics"}>
      <div className={s.row}>
        <h2>{dialogTitle}</h2>
        <button onClick={()=>modal.current?.close()} aria-label="Закрыть"><X/></button>
      </div>
      {dialog === "checks" ? <>
        <p>Проверяем изменённые слои {twin ? "на обоих экранах" : "на открытом экране"} при текущем числе фото.
          {" "}Учитываем края блока, текст, кнопки и привязки. Прозрачные области рисунка входят в его рамку.</p>
        {!issues.length && <strong>Замечаний нет</strong>}
        {issues.map(({block:id,layer,width:screen,reason,index})=>
          <button key={[screen,id,layer,index].join("-")} className={s.issue} onClick={()=>{
            modal.current?.close();
            activate(screen);
            visit(id,layer,index);
          }}>
            <small>{screen>=boundary?"Компьютер":"Телефон"} · {screen} px · {blocks[id]}</small>
            <strong>{layerTitle(id,layer)}{index>0 && " №"+(index+1)}</strong>{reason}
          </button>)}
      </> : dialog === "new" ? <form onSubmit={event=>{
        event.preventDefault();
        void create(String(new FormData(event.currentTarget).get("name")??""));
      }}>
        <p>Чистый макет с полями для фото, имён и всех разделов свадьбы. До публикации его видите только вы.</p>
        <div className={s.fields}><input name="name" required maxLength={48} aria-label="Название шаблона" placeholder="Название шаблона"/>
          <button type="submit" className={s.primary} disabled={busy}>Создать шаблон</button></div>
      </form> : dialog === "graphics" ? <ArtMenu edition={edition} key={key+target} current={selectedArt}
        icons={selectedArt ? Object.hasOwn(drawings,selectedArt) : isIcon(target)}
        onChoose={art=>{
          const position = target===spare ? suggestPlacement(workarea.current,block,target,desktop) : {};
          edit(target,{...position,art});
          visit(block,target);
          modal.current?.close();
        }}/> : dialog === "publish" ? <>
        <p>{demoMode ? "Обновится только пример на сайте и в коллекции. Макет не изменится." :
          "Макет «"+theme.name+"» появится в демо и новых проектах. Существующие приглашения не изменятся."}</p>
        {issues.length>0 && <p>Замечаний на открытых макетах — {issues.length}. Проверьте их перед публикацией.</p>}
        <button className={s.primary} onClick={()=>save("publish")}>Подтвердить публикацию</button>
      </> : dialog === "history" ? <>
        <p>Загрузите версию в рабочий макет. Публикация останется прежней, пока вы не выпустите изменения.</p>
        {[...server.releases,{ number:0,at:"",layout:original }].map(item=>
          <button className={s.version} disabled={equal(item.layout,current)} key={item.number}
            onClick={()=>{ change(prepareDecorations(item.layout)); modal.current?.close(); }}>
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
        <label><input type="checkbox" checked={welcome} onChange={event=>{greet(event.target.checked);if(block==="WELCOME" && !event.target.checked) visit("HERO");}}/> С приветствием</label>
        <button className={s.primary} onClick={()=>modal.current?.close()}>Посмотреть</button>
      </>}
    </dialog>
  </main>;
}
