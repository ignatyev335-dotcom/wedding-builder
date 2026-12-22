import { useLayoutEffect, useRef, type PointerEvent, type RefObject } from "react";
import { RotateCw } from "lucide-react";
import type { Layer, Tuning } from "@/invitations/kadr/layout";
import { axes, rotation, stretch, type Point } from "./transform-math";
import s from "./cover-workshop.module.css";

const grips = {
  n:[0,-1,"Высота сверху"], e:[1,0,"Ширина справа"], s:[0,1,"Высота снизу"], w:[-1,0,"Ширина слева"],
  nw:[-1,-1,"Масштаб сверху слева"], ne:[1,-1,"Масштаб сверху справа"],
  sw:[-1,1,"Масштаб снизу слева"], se:[1,1,"Масштаб снизу справа"], spin:[0,0,"Повернуть слой"],
} as const;
type Grip = keyof typeof grips;
type Gesture = {
  pointer:number; grip:Grip; value:Tuning; origin:Point; center:Point; inverse:DOMMatrix; width:number; height:number;
};
type Props = {
  scene:RefObject<HTMLDivElement|null>; line:number; block:string; selected:Layer;
  value:Tuning; update:(layer:Layer, patch:Tuning, continuous:boolean)=>void;
};

function geometry(node:HTMLElement, root:HTMLElement) {
  const rect = node.getBoundingClientRect();
  const scale = root.getBoundingClientRect().width/root.offsetWidth;
  const {a,b,c,d} = axes(node,root);
  const horizontal = Math.hypot(a,b) || 1, vertical = Math.hypot(c,d) || 1;
  return {
    center:{x:rect.x+rect.width/2,y:rect.y+rect.height/2},
    width:node.offsetWidth*horizontal*scale, height:node.offsetHeight*vertical*scale,
    basis:new DOMMatrix([a/horizontal,b/horizontal,c/vertical,d/vertical,0,0]),
  };
}

export function TransformBox({scene,line,block,selected,value,update}:Props) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<Gesture|null>(null);
  const target = useRef<HTMLElement|null>(null);
  // A repeated layer (time, FAQ, etc.) shares styles but the handles stay on the clicked item.
  useLayoutEffect(()=>{
    const root=scene.current!, box=frame.current!;
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-vowly-block="'+block+'"] [data-layer="'+selected+'"]'));
    const node = items[line]?.offsetWidth ? items[line] : items.find(item=>item.offsetWidth) ?? items[0];
    target.current = node ?? null;
    box.hidden = true;
    if (!node) return;
    function measure() {
      if (!node.isConnected) return;
      const {center,width,height,basis} = geometry(node,root);
      const canvas = root.getBoundingClientRect();
      box.hidden = !width || !height || node.dataset.pin==="missing";
      box.dataset.small = String(width<76 || height<55);
      Object.assign(box.style,{
        left:center.x-canvas.x+"px", top:center.y-canvas.y+"px",
        width:width+"px", height:height+"px", transform:"translate(-50%,-50%) "+basis.toString(),
      });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(node);
    measure();
    return ()=>observer.disconnect();
  });
  function begin(e:PointerEvent<HTMLButtonElement>,grip:Grip) {
    const root=scene.current, node=target.current;
    if (!root || !node || !e.isPrimary || e.button!==0) return;
    e.preventDefault();
    root.focus({preventScroll:true});
    const {center,width,height,basis} = geometry(node,root);
    const inverse = grip==="spin" ? axes(node.parentElement,root).inverse() : basis.inverse();
    drag.current={pointer:e.pointerId,grip,value,origin:{x:e.clientX,y:e.clientY},center,width,height,inverse};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const start=drag.current;
    if (!start || e.pointerId!==start.pointer) return;
    const {grip,value:base,origin,center,width,height,inverse}=start;
    const [x,y]=grips[grip];
    const vector=(x:number,y:number)=>new DOMPoint(x,y,0,0).matrixTransform(inverse);
    const delta=vector(e.clientX-origin.x,e.clientY-origin.y);
    if (grip==="spin") {
      const first=vector(origin.x-center.x,origin.y-center.y), now=vector(e.clientX-center.x,e.clientY-center.y);
      update(selected,{angle:rotation(base.angle??0,first,now,e.shiftKey)},true);
    } else if (x && y) {
      const ratio=1+2*(delta.x*x*width+delta.y*y*height)/(width*width+height*height);
      update(selected,{size:(base.size??100)*ratio},true);
    } else if (x) update(selected,{stretchX:stretch(base.stretchX??100,delta.x,width,x)},true);
    else update(selected,{stretchY:stretch(base.stretchY??100,delta.y,height,y)},true);
  }
  return <div ref={frame} className={s.selection} onPointerMove={move}
    onLostPointerCapture={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
    {(Object.keys(grips) as Grip[]).map(id=>{
      const [x,y,label]=grips[id];
      return <button key={id} type="button" aria-label={label} title={id==="spin" ? label+" · Shift — шаг 15°" : label}
        data-grip={id} tabIndex={-1} onPointerDown={e=>begin(e,id)}
        style={{left:(x+1)*50+"%",top:id==="spin" ? "-32px" : (y+1)*50+"%",cursor:id==="spin" ? "grab" : id+"-resize"}}>
        {id==="spin" && <RotateCw size={14}/>}
      </button>;
    })}
  </div>;
}
