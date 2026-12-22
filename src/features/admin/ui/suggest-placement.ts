import type { Block, Layer, Tuning } from "@/invitations/kadr/layout";

// Measure the sample once when a new decoration is added. A replacement keeps its exact position.
export function suggestPlacement(host: HTMLElement | null, block: Block, layer: Layer, desktop: boolean): Tuning {
  const page = host?.querySelector<HTMLElement>("[data-edition=kadr]");
  const chapter = page?.querySelector<HTMLElement>('[data-vowly-block="'+block+'"]');
  if (!page || !chapter) return {};
  const frame = chapter.getBoundingClientRect();
  const unit = page.getBoundingClientRect().width / 100;
  const side = unit * (desktop ? 9 : 19);
  if (!side || !frame.height) return {};
  const boxes: { rect:DOMRect; weight:number }[] = [];
  const text = document.createTreeWalker(chapter,NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (text.nextNode()) {
    if (!text.currentNode.textContent?.trim()) continue;
    range.selectNodeContents(text.currentNode);
    for (const rect of range.getClientRects()) boxes.push({rect,weight:8});
  }
  for (const el of page.querySelectorAll("img,svg,button,input,summary,[data-layer]")) {
    if (el.closest("dialog")) continue;
    const rect = el.getBoundingClientRect();
    if (!rect.width || rect.bottom < frame.top || rect.top > frame.bottom) continue;
    if (el.matches("img,svg,button,input,summary")) boxes.push({rect,weight:el.matches("img") ? 1 : 6});
    else if (!el.textContent?.trim()) boxes.push({rect,weight:5});
  }
  const w = frame.width, h = frame.height;
  const second = layer==="decal2", third = layer==="decal3";
  const x0 = second ? w*.94-side : w*(third ? .42 : .06);
  const y0 = second ? h*.93-side : h*(third ? .38 : .06);
  let cost = Infinity;
  let best: Tuning = {};
  for (const size of [100,80,60,45]) {
    const n = side * size/100;
    const pad = Math.min(unit*1.1,n/6);
    for (let i=0;i<=12;i++) for (let j=0;j<=16;j++) {
      const x = pad + (w-n-2*pad)*i/12;
      const y = pad + (h-n-3*pad)*j/16;
      const dx = (x+(n-side)/2-x0)/unit;
      const dy = (y+(n-side)/2-y0)/unit;
      if (Math.abs(dx)>65 || Math.abs(dy)>85) continue;
      const left = frame.left+x, top=frame.top+y;
      let score = (100-size)/40 + Math.abs(dx)/240 + Math.abs(dy)/280;
      for (const {rect,weight} of boxes) {
        const a = Math.min(rect.right,left+n+pad)-Math.max(rect.left,left-pad);
        const b = Math.min(rect.bottom,top+n+pad)-Math.max(rect.top,top-pad);
        if (a>0 && b>0) score += weight*(1+a*b/(n*n));
      }
      if (score<cost) { cost=score; best={size,x:dx,y:dy}; }
    }
  }
  return best;
}
