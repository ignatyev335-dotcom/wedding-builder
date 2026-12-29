import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { isTimelineRow, rowValue, variant, type Block, type Layer, type Layout, type Tuning } from "@/invitations/kadr/layout";
import { WorkshopExample, type Sample } from "./workshop-example";
import { axes } from "./transform-math";
import { TransformBox } from "./transform-box";
import s from "./cover-workshop.module.css";

type Lines = {x?:number;y?:number};
type Bounds = {left:number;top:number;width:number;height:number};
const stops = (r:Bounds,horizontal:boolean) => {
  const pos=horizontal?r.left:r.top, size=horizontal?r.width:r.height;
  return [pos+size/2,pos,pos+size];
};
function align(start:Drag,offset:number,horizontal:boolean,off:boolean) {
  let nearest=4, delta=offset, line:number|undefined;
  if (!off) for(const edge of stops(start.rect,horizontal)) {
    for(const target of horizontal?start.x:start.y) {
      const diff=target-edge-offset;
      if(Math.abs(diff)>=nearest) continue;
      nearest=Math.abs(diff);
      line=target-(horizontal?start.page.left:start.page.top);
      delta=target-edge;
    }
  }
  return {delta,line};
}

type Drag = {
  id: number; left: number; top: number; width: number; layer: Layer; initial: Tuning;
  inverse: DOMMatrix; rect:Bounds; page:Bounds; x:number[]; y:number[];
};

type CanvasProps = {
  reference?:{url:string; opacity:number};
  data:import("@/entities/wedding/model").WeddingBuilderData; boundary:number; demoMode:boolean;
  active:boolean; sample:Sample; write:()=>void; line:number;
  width: number; full: boolean; selected: Layer; count: number; names: [string,string]; welcome: boolean;
  preview: boolean; layout: Layout; group: Partial<Record<Layer,Tuning>>;
  block: Block; jump: { block: Block; layer?: Layer; index?:number; skipWidth?:number } | null; allEvents: boolean;
  select: (block:Block,layer: Layer,index:number, width:number) => void; update: (layer: Layer, values: Tuning, continuous: boolean) => void;
};

export function CoverCanvas({ reference, data, boundary, demoMode, active, sample, write, line, block, jump, allEvents, width, full, selected, count, names, welcome, preview, layout, group, select, update }: CanvasProps) {
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [area, measure] = useState({ width: 0, height: 0, page: 0, hero: 0 });
  const after = block==="POST_WEDDING";
  const [snap, guide] = useState<Lines>();
  const overlay=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const image=overlay.current, canvas=scene.current;
    const target=canvas?.querySelector('[data-vowly-block="'+block+'"]');
    if (!target || !image || !canvas) return;
    const place=()=>{
      const frame=canvas.getBoundingClientRect(), r=target.getBoundingClientRect();
      Object.assign(image.style,{left:r.left-frame.left+"px",top:r.top-frame.top+"px",width:r.width+"px",height:r.height+"px"});
    };
    const observer=new ResizeObserver(place);
    observer.observe(target); observer.observe(canvas); place();
    return ()=>observer.disconnect();
  },[reference,block,full,width,area.width,area.height,area.hero,active,preview,demoMode,layout]);
  useEffect(() => {
    const viewport = box.current!;
    const content = scene.current!;
    const hero = content.querySelector("section")!;
    const observer = new ResizeObserver(() => measure({
      width: viewport.clientWidth, height: viewport.clientHeight, page: content.offsetHeight, hero: hero.offsetHeight,
    }));
    [viewport, content, hero].forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [after]);
  // A full-height fit makes tall covers too small to edit on a short phone.
  const heightFit = (area.height - 42)/(area.hero || 1);
  const fit = Math.min(1, (area.width - 36)/width, Math.max(heightFit, 300/width));
  const scale = full ? 1 : Math.max(.05,fit);
  useLayoutEffect(() => {
    const target = scene.current?.querySelector('[data-vowly-block="'+block+'"]');
    if (!target || demoMode || preview || !active) return;
    const items = target.querySelectorAll('[data-layer="'+selected+'"]');
    items.forEach((item,i)=>{
      if (!isTimelineRow(block,selected) || i===line) item.setAttribute("data-focused","");
    });
    if (block==="FAQ" && selected==="copy") {
      const row = items[line]?.closest("details");
      if (row) row.open = true;
    }
    return () => items.forEach(item=>item.removeAttribute("data-focused"));
  },[demoMode,active,block,selected,preview,count,welcome,layout,allEvents,line]);
  useLayoutEffect(() => {
    if (!jump || jump.skipWidth===width || !box.current || !scene.current) return;
    const section = scene.current.querySelector('[data-vowly-block="'+jump.block+'"]');
    if (!section) return;
    const item = jump.layer && section.querySelectorAll('[data-layer="'+jump.layer+'"]')[jump.index ?? 0];
    const boxRect = box.current.getBoundingClientRect();
    const frame=section.getBoundingClientRect();
    const bounds=item && item.getBoundingClientRect();
    const rect=bounds && bounds.width && bounds.bottom>frame.top && bounds.top<frame.bottom &&
      bounds.right>frame.left && bounds.left<frame.right && item && item.getAttribute("data-pin")!=="missing" ? bounds : frame;
    const dy = rect!==frame && rect.height<boxRect.height ? (boxRect.height-rect.height)/2 : 28;
    box.current.scrollTop += rect.top - boxRect.top - dy;
    box.current.scrollLeft += rect.x + rect.width/2 - boxRect.x - boxRect.width/2;
  },[jump,scale,width,preview,after,area.width,area.height]);
  function down(event: PointerEvent<HTMLDivElement>) {
    if (preview || !event.isPrimary || event.button !== 0) return;
    const node = (event.target as Element).closest<HTMLElement>("[data-layer]");
    const section = (event.target as Element).closest<HTMLElement>("[data-vowly-block]");
    const code = section?.dataset.vowlyBlock as Block | undefined;
    if (!section || !code) return;
    if (demoMode || !node) { select(code,code==="HERO" ? "names" : "title",0,width); return; }
    const layer = node.dataset.layer as Layer;
    const page = event.currentTarget.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const index = Array.from(section.querySelectorAll('[data-layer="'+layer+'"]')).indexOf(node);
    const entry=layout[variant(width>=boundary,count,code)]?.[layer];
    select(code,layer,index,width);
    const initial=(isTimelineRow(code,layer) ? rowValue(entry,index) : entry) ?? {};
    if (initial.locked) return;
    const siblings=Array.from(section.querySelectorAll<HTMLElement>("[data-layer]")).filter(item=>{
      if(item===node || item.contains(node) || node.contains(item)) return false;
      const peer=layout[variant(width>=boundary,count,code)]?.[item.dataset.layer as Layer];
      return !initial.group || peer?.group!==initial.group;
    }).map(item=>item.getBoundingClientRect()).filter(r=>r.width && r.height);
    const targets=[section.getBoundingClientRect(), ...siblings];
    drag.current = {
      id: event.pointerId, left: event.clientX, top: event.clientY, layer, width: page.width,
      initial, inverse: axes(node.parentElement, event.currentTarget).inverse(),
      rect,page,x:targets.flatMap(r=>stops(r,true)),y:targets.flatMap(r=>stops(r,false)),
    };
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.left;
    const dy = event.clientY - start.top;
    if (Math.hypot(dx,dy)<2 && !snap) return;
    const x=align(start,dx,true,event.altKey), y=align(start,dy,false,event.altKey);
    guide({x:x.line,y:y.line});
    const vec = new DOMPoint(x.delta*100/start.width, y.delta*100/start.width,0,0)
      .matrixTransform(start.inverse);
    update(start.layer, { x: (start.initial.x ?? 0)+vec.x, y: (start.initial.y ?? 0)+vec.y }, true);
  }
  function stop() {
    drag.current = null;
    guide(undefined);
  }
  return <div ref={box} className={s.viewport}>
    <div className={s.mat}>
      <div className={s.frame} style={{width:width*scale,height:area.page*scale}}>
        <div className={s.scene} ref={scene} style={{ width, transform: "scale("+scale+")" }}
          tabIndex={preview || !active ? -1 : 0} aria-label="Приглашение. Выберите слой и двигайте стрелками"
          onDoubleClickCapture={()=>{if (!preview) write();}}
          onClickCapture={event=>{
            if (!preview) { event.preventDefault(); event.stopPropagation(); }
          }}
          data-selected={preview || demoMode ? undefined : selected} onPointerDown={down} onPointerMove={move}
          onLostPointerCapture={stop} onPointerCancel={stop} onKeyDown={event => {
            if (demoMode || preview || !active || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
            event.preventDefault();
            const step = (event.shiftKey ? 10 : 1)*100/width;
            const key = ["ArrowLeft","ArrowRight"].includes(event.key) ? "x" : "y";
            const sign = ["ArrowLeft","ArrowUp"].includes(event.key) ? -1 : 1;
            update(selected, { [key]: (group[selected]?.[key] ?? 0) + step*sign }, event.repeat);
          }}>
          <WorkshopExample desktop={width>=boundary} editing={!preview} {...{data,sample,layout,names,count,welcome,after,allEvents}}/>
        </div>
        {active && !preview && !demoMode && !group[selected]?.locked && <TransformBox {...{scene,line,block,selected,update}} value={group[selected] ?? {}}/>}
        {active && !preview && !demoMode && reference &&
          <div aria-hidden ref={overlay} className={s.overlay} style={{backgroundImage:"url("+reference.url+")",opacity:reference.opacity/100}}/>}
        {snap?.x!==undefined && <i className={s.guide} style={{left:snap.x}}/>}
        {snap?.y!==undefined && <i className={s.guideY} style={{top:snap.y}}/>}
      </div>
    </div>
  </div>;
}
