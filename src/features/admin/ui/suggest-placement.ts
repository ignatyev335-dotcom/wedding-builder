import { isTextSlot, type Block, type Layer, type Tuning } from "@/invitations/kadr/layout";

// Measure the sample once on insertion. Replacement never moves an existing layer.
export function suggestPlacement(host: HTMLElement | null, block: Block, layer: Layer, desktop: boolean): Tuning {
  const scope=host?.querySelector('[data-screen="'+(desktop?"desktop":"phone")+'"]') ?? host;
  const page = scope?.querySelector<HTMLElement>("article[data-edition]");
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
  const caption = isTextSlot(layer);
  const width = caption ? w*.48 : side, height = caption ? unit*(desktop ? 2.92 : 7.17) : side;
  const second = layer==="decal2", third = layer==="decal3";
  const x0 = caption ? w*(layer==="free2" ? .42 : .08) : second ? w*.94-side : w*(third ? .42 : .06);
  const y0 = caption ? h*(layer==="free3" ? .72 : layer==="free2" ? .44 : .09) : second ? h*.93-side : h*(third ? .38 : .06);
  let cost = Infinity;
  let best: Tuning = {};
  for (const size of caption ? [100,85] : [100,80,60,45]) {
    const sw = width*size/100, sh = height*size/100;
    const pad = caption ? unit*1.8 : Math.min(unit*1.1,sw/6);
    const inset = caption ? w*.075 : pad;
    for (let i=0;i<=12;i++) for (let j=0;j<=16;j++) {
      const x = inset + (w-sw-2*inset)*i/12;
      const y = pad + (h-sh-3*pad)*j/16;
      const dx = (x+(sw-width)/2-x0)/unit;
      const dy = (y+(sh-height)/2-y0)/unit;
      if (Math.abs(dx)>65 || Math.abs(dy)>85) continue;
      const left = frame.left+x, top=frame.top+y;
      let score = (100-size)/40 + Math.abs(dx)/240 + Math.abs(dy)/280;
      for (const {rect,weight} of boxes) {
        const a = Math.min(rect.right,left+sw+pad)-Math.max(rect.left,left-pad);
        const b = Math.min(rect.bottom,top+sh+pad)-Math.max(rect.top,top-pad);
        if (a>0 && b>0) score += weight*(1+a*b/(sw*sh));
      }
      if (score<cost) { cost=score; best={size,x:dx,y:dy}; }
    }
  }
  return best;
}

// Measure the other device once, without changing the open canvas or mounting a second invitation.
export function suggestOtherPlacement(host:HTMLElement|null, block:Block, layer:Layer, desktop:boolean):Tuning {
  const page = host?.querySelector<HTMLElement>("article[data-edition]");
  if (!page) return {};
  if (host?.querySelector('[data-screen="'+(desktop?"desktop":"phone")+'"]')) {
    return suggestPlacement(host,block,layer,desktop);
  }
  const frame = document.createElement("div");
  const sample = page.cloneNode(true) as HTMLElement;
  sample.querySelectorAll("iframe,video,audio,script,dialog").forEach(node=>node.remove());
  sample.querySelectorAll("[id]").forEach(node=>node.removeAttribute("id"));
  frame.inert = true;
  Object.assign(frame.style,{position:"fixed",visibility:"hidden",top:"0",left:"0",width:desktop?"1440px":"390px"});
  frame.append(sample);
  document.body.append(frame);
  try { return suggestPlacement(frame,block,layer,desktop); }
  finally { frame.remove(); }
}
