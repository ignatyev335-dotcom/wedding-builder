import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { variant, type Block, type Layer, type Layout, type Tuning } from "@/invitations/kadr/layout";
import { WorkshopExample } from "./workshop-example";
import s from "./cover-workshop.module.css";

type Drag = {
  id: number; left: number; top: number; width: number; layer: Layer; initial: Tuning;
  inverse: DOMMatrix; centerX: number;
};

function parentTransform(node: HTMLElement, root: HTMLElement) {
  let matrix = new DOMMatrix();
  for (let parent = node.parentElement; parent && parent !== root; parent = parent.parentElement) {
    if (!parent.dataset.layer) continue;
    const style = getComputedStyle(parent);
    const scale = parseFloat(style.scale) || 1;
    const transform = style.transform === "none" ? new DOMMatrix() : new DOMMatrix(style.transform);
    matrix = new DOMMatrix().rotate(parseFloat(style.rotate) || 0).scale(scale).multiply(transform).multiply(matrix);
  }
  return matrix.inverse();
}

type CanvasProps = {
  width: number; full: boolean; selected: Layer; count: number; names: [string,string]; welcome: boolean;
  preview: boolean; layout: Layout; group: Partial<Record<Layer,Tuning>>;
  block: Block; jump: { block: Block; layer?: Layer } | null; allEvents: boolean;
  select: (block:Block,layer: Layer) => void; update: (layer: Layer, values: Tuning, continuous: boolean) => void;
};

export function CoverCanvas({ block, jump, allEvents, width, full, selected, count, names, welcome, preview, layout, group, select, update }: CanvasProps) {
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [area, measure] = useState({ width: 0, height: 0, page: 0, hero: 0 });
  const after = block==="POST_WEDDING";
  const [snap, guide] = useState(false);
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
    if (!target || preview) return;
    const items = target.querySelectorAll('[data-layer="'+selected+'"]');
    items.forEach(item=>item.setAttribute("data-focused",""));
    return () => items.forEach(item=>item.removeAttribute("data-focused"));
  },[block,selected,preview,count,welcome,layout,allEvents]);
  useLayoutEffect(() => {
    if (!jump || !box.current || !scene.current) return;
    const section = scene.current.querySelector('[data-vowly-block="'+jump.block+'"]');
    if (!section) return;
    const item = jump.layer && section.querySelector('[data-layer="'+jump.layer+'"]');
    const boxRect = box.current.getBoundingClientRect();
    const rect = (item || section).getBoundingClientRect();
    const dy = item && rect.height<boxRect.height ? (boxRect.height-rect.height)/2 : 28;
    box.current.scrollTop += rect.top - boxRect.top - dy;
    box.current.scrollLeft += rect.x + rect.width/2 - boxRect.x - boxRect.width/2;
  },[jump,scale,width,preview,after,area.width,area.height]);
  function down(event: PointerEvent<HTMLDivElement>) {
    if (preview || !event.isPrimary || event.button !== 0) return;
    const node = (event.target as Element).closest<HTMLElement>("[data-layer]");
    const section = (event.target as Element).closest<HTMLElement>("[data-vowly-block]");
    const code = section?.dataset.vowlyBlock as Block | undefined;
    if (!section || !code) return;
    if (!node) { select(code,code==="HERO" ? "names" : "title"); return; }
    const layer = node.dataset.layer as Layer;
    const page = event.currentTarget.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    select(code,layer);
    drag.current = {
      id: event.pointerId, left: event.clientX, top: event.clientY, layer, width: page.width,
      initial: layout[variant(width>=760,count,code)]?.[layer] ?? {}, inverse: parentTransform(node, event.currentTarget),
      centerX: page.left + page.width/2 - rect.left - rect.width/2,
    };
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.left;
    const dy = event.clientY - start.top;
    const centered = !event.altKey && Math.abs(start.centerX - dx) < 4;
    guide(centered);
    const vec = new DOMPoint((centered ? start.centerX : dx)*100/start.width, dy*100/start.width,0,0)
      .matrixTransform(start.inverse);
    update(start.layer, { x: (start.initial.x ?? 0)+vec.x, y: (start.initial.y ?? 0)+vec.y }, true);
  }
  function stop() {
    drag.current = null;
    guide(false);
  }
  return <div ref={box} className={s.viewport}>
    <div className={s.mat}>
      <div className={s.frame} style={{width:width*scale,height:area.page*scale}}>
        <div className={s.scene} ref={scene} style={{ width, transform: "scale("+scale+")" }}
          tabIndex={preview ? -1 : 0} aria-label="Приглашение. Выберите слой и двигайте стрелками"
          onClickCapture={event=>{
            if (!preview) { event.preventDefault(); event.stopPropagation(); }
          }}
          data-selected={preview ? undefined : selected} onPointerDown={down} onPointerMove={move}
          onLostPointerCapture={stop} onPointerCancel={stop} onKeyDown={event => {
            if (preview || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
            event.preventDefault();
            const step = (event.shiftKey ? 10 : 1)*100/width;
            const key = ["ArrowLeft","ArrowRight"].includes(event.key) ? "x" : "y";
            const sign = ["ArrowLeft","ArrowUp"].includes(event.key) ? -1 : 1;
            update(selected, { [key]: (group[selected]?.[key] ?? 0) + step*sign }, event.repeat);
          }}>
          <WorkshopExample {...{layout,names,count,welcome,after,allEvents}}/>
        </div>
        {snap && <i className={s.guide}/>}
      </div>
    </div>
  </div>;
}
