import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Poster } from "@/invitations/kadr/card";
import type { Layer, Layout, Tuning } from "@/invitations/kadr/layout";
import art from "@/invitations/kadr/kadr.module.css";
import s from "./cover-workshop.module.css";

const photos = ["one","two","three"].map(id => ({
  url: "/invitations/kadr/" + id + ".webp", fit: "cover" as const, position: "center", zoom: 1,
}));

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
  select: (layer: Layer) => void; update: (layer: Layer, values: Tuning, continuous: boolean) => void;
};

export function CoverCanvas({ width, full, selected, count, names, welcome, preview, layout, group, select, update }: CanvasProps) {
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [area, measure] = useState({ width: 0, height: 0, page: 0, hero: 0 });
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
  }, []);
  // A full-height fit makes tall covers too small to edit on a short phone.
  const heightFit = (area.height - 42)/(area.hero || 1);
  const fit = Math.min(1, (area.width - 36)/width, Math.max(heightFit, 300/width));
  const scale = full ? 1 : Math.max(.05,fit);
  function down(event: PointerEvent<HTMLDivElement>) {
    if (preview || !event.isPrimary || event.button !== 0) return;
    const node = (event.target as Element).closest<HTMLElement>("[data-layer]");
    if (!node) return;
    const layer = node.dataset.layer as Layer;
    const page = event.currentTarget.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    select(layer);
    drag.current = {
      id: event.pointerId, left: event.clientX, top: event.clientY, layer, width: page.width,
      initial: group[layer] ?? {}, inverse: parentTransform(node, event.currentTarget),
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
          tabIndex={preview ? -1 : 0} aria-label="Обложка. Выберите слой и двигайте стрелками"
          data-selected={preview ? undefined : selected} onPointerDown={down} onPointerMove={move}
          onLostPointerCapture={stop} onPointerCancel={stop} onKeyDown={event => {
            if (preview || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
            event.preventDefault();
            const step = (event.shiftKey ? 10 : 1)*100/width;
            const key = ["ArrowLeft","ArrowRight"].includes(event.key) ? "x" : "y";
            const sign = ["ArrowLeft","ArrowUp"].includes(event.key) ? -1 : 1;
            update(selected, { [key]: (group[selected]?.[key] ?? 0) + step*sign }, event.repeat);
          }}>
          <article className={art.page} data-edition="kadr" lang="ru">
            <section className={art.hero} data-vowly-block="HERO" data-photo={count>0}>
              <Poster couple={names} date="2027-06-19" frames={photos.slice(0,count)} layout={layout}/>
            </section>
            {welcome && <section className={art.chapter} data-vowly-block="WELCOME">
              <div className={art.welcome}><h2>Дорогие гости!</h2><p>Мы женимся! Очень хотим, чтобы в этот день вы были рядом.</p></div>
            </section>}
          </article>
        </div>
        {snap && <i className={s.guide}/>}
      </div>
    </div>
  </div>;
}
