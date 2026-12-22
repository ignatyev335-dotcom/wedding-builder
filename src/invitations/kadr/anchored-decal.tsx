"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { pinPosition, type Anchor } from "./anchors";

// The invitation can itself be scaled or rendered in a narrow card on a wide screen.
// Measure in local pixels and leave translation, size and rotation to the normal layer styles.
export function AnchoredDecal({phone,desktop,...props}:{
  phone?:Anchor; desktop?:Anchor; className:string; style:CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(()=>{
    const node=ref.current!;
    const root=node.parentElement!;
    const page=root.closest<HTMLElement>("article[data-edition],[data-invitation-cover]")!;
    function align() {
      const anchor=getComputedStyle(node).getPropertyValue("--wide-pin").trim()==="1" ? desktop : phone;
      const target=anchor?.target==="background" ? root : anchor && Array.from(root.querySelectorAll<HTMLElement>('[data-layer="'+anchor.target+'"]'))
        .find(item=>item.getBoundingClientRect().width>0);
      const box=target?.getBoundingClientRect();
      const scale=page.getBoundingClientRect().width/page.offsetWidth;
      if (!anchor || !box?.width || !box.height || !scale || getComputedStyle(target!).opacity==="0") {
        node.style.removeProperty("inset");
        node.dataset.pin=anchor ? "missing" : "off";
        return;
      }
      const {x,y}=pinPosition(anchor.point,root.getBoundingClientRect(),box,scale);
      node.style.inset=(y-node.offsetHeight/2)+"px auto auto "+(x-node.offsetWidth/2)+"px";
      node.dataset.pin="ready";
    }
    align();
    const observer=new ResizeObserver(align);
    observer.observe(page);
    observer.observe(root);
    const targets=new Set([phone?.target,desktop?.target]);
    for (const id of targets) if (id && id!=="background") {
      for (const child of root.querySelectorAll('[data-layer="'+id+'"]')) observer.observe(child);
    }
    root.addEventListener("load",align,true);
    return ()=>{
      observer.disconnect();
      root.removeEventListener("load",align,true);
    };
  });
  return <span {...props} aria-hidden="true" ref={ref} data-pin="pending"/>;
}
