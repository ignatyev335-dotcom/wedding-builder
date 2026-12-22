import type { Block, Layer } from "@/invitations/kadr/layout";
import { isSticker } from "@/features/admin/ui/cover-layers";

export type LayoutIssue = {block:Block; layer:Layer; width:number; reason:string; index:number};
type Bounds = Pick<DOMRect,"left"|"right"|"top"|"bottom">;

export function clips(frame:Bounds, box:Bounds, scale:number) {
  const tolerance=2*scale;
  return box.left<frame.left-tolerance || box.right>frame.right+tolerance ||
    box.top<frame.top-tolerance || box.bottom>frame.bottom+tolerance;
}

// A small intersection of two line boxes is often just leading or a transparent edge.
export function obscures(box:Bounds, text:Bounds) {
  const w=Math.min(box.right,text.right)-Math.max(box.left,text.left);
  const h=Math.min(box.bottom,text.bottom)-Math.max(box.top,text.top);
  const area=(r:Bounds)=>(r.right-r.left)*(r.bottom-r.top);
  return w>0 && h>0 && w*h>.12*Math.min(area(text),area(box));
}

function readingAreas(section:HTMLElement) {
  const areas:{node:Element; rect:DOMRect; action:boolean}[]=[];
  const walker=document.createTreeWalker(section,NodeFilter.SHOW_TEXT);
  const range=document.createRange();
  while (walker.nextNode()) {
    const node=walker.currentNode.parentElement;
    if (!node || !walker.currentNode.textContent?.trim() || node.closest("dialog,svg,button,summary,a,select,script,style")) continue;
    if (node.closest("details:not([open])")) continue;
    range.selectNodeContents(walker.currentNode);
    for (const rect of range.getClientRects()) {
      if (rect.height && rect.width) areas.push({node,rect,action:false});
    }
  }
  for (const node of section.querySelectorAll("button,input,select,textarea,summary,a,svg text")) {
    if (node.closest("dialog") || (!node.matches("summary") && node.closest("details:not([open])"))) continue;
    const rect=node.getBoundingClientRect();
    if (rect.width && rect.height) areas.push({node,rect,action:!node.matches("text")});
  }
  return areas.filter(({node})=>{
    const layer=node.closest("[data-layer]");
    return !layer || getComputedStyle(layer).opacity!=="0";
  });
}

// Read the rendered invitation, including the actual container layout and font metrics.
// Only check edited layers. Original photos, tape and torn edges intentionally bleed.
export function inspectLayout(host:HTMLElement) {
  const issues:LayoutIssue[]=[];
  const marked=new Set<HTMLElement>();
  for (const page of host.querySelectorAll<HTMLElement>("[data-screen] article[data-edition]")) {
    const width=page.offsetWidth;
    const scale=page.getBoundingClientRect().width/width;
    if (!width || !scale) continue;
    const selector=page.closest("[data-screen]")?.getAttribute("data-screen")==="desktop" ? "[data-desktop=true]" : "[data-phone=true]";
    for (const section of page.querySelectorAll<HTMLElement>("[data-vowly-block]")) {
      const nodes=section.querySelectorAll<HTMLElement>("[data-layer]"+selector);
      if (!nodes.length) continue;
      const frame=section.getBoundingClientRect();
      const block=section.dataset.vowlyBlock as Block;
      const areas=readingAreas(section);
      for (const node of nodes) {
        const layer=node.dataset.layer as Layer;
        const box=node.getBoundingClientRect();
        if (!box.width || !box.height || getComputedStyle(node).opacity==="0") continue;
        if (node.closest("details:not([open])") && !node.matches("summary,details")) continue;
        const own=areas.filter(area=>node.contains(area.node));
        const boxes=own.length && layer!=="picture" && layer!=="strip" ? own.map(a=>a.rect) : [box];
        let reason="";
        if (node.dataset.pin==="missing") reason="Слой привязки скрыт";
        else if (boxes.some(rect=>clips(frame,rect,scale))) reason="Выходит за край блока";
        else {
          const collision=areas.find(area=>!node.contains(area.node) && !area.node.contains(node) &&
            boxes.some(rect=>obscures(rect,area.rect)));
          if (collision) reason=collision.action ? "Может закрыть кнопку или поле" :
            isSticker(layer) ? "Декор заходит на текст" : "Пересечение с текстом";
        }
        if (!reason) continue;
        marked.add(node);
        const index=Array.from(section.querySelectorAll('[data-layer="'+layer+'"]')).indexOf(node);
        issues.push({block,layer,width,reason,index});
      }
    }
  }
  for (const node of host.querySelectorAll<HTMLElement>("[data-warning]")) {
    if (!marked.has(node)) node.removeAttribute("data-warning");
  }
  marked.forEach(node=>node.setAttribute("data-warning",""));
  return issues;
}
