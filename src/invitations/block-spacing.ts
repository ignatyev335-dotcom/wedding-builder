import { desktopWidth } from "@/invitations/presets";
import type { Layout } from "./kadr/layout";

// Measure the original artwork, not the scaled editor canvas. Never fix the height
// of a text section: the form, FAQ and long copy must stay free to grow.
export function blockSpacing(layout?: Layout) {
  return layout && Object.values(layout).some(group=>group?.background?.spacing) ? observe : undefined;
}

function observe(page: HTMLElement | null) {
  if (!page) return;
  const theme=page.dataset.edition;
  const pier=page.hasAttribute("data-pier");
  const lab=page.hasAttribute("data-lab");
  const framed=pier || lab || page.hasAttribute("data-artwork") ||
    ["svet","sweet","iris","lilac","scarf","hydrangea"].includes(theme ?? "");
  const boundary=desktopWidth(theme?.toUpperCase(), pier ? "PIER" : undefined);
  let width=0;
  let undo:(()=>void)[]=[];
  function set(node:HTMLElement, key:string, value:string) {
    const old=node.style.getPropertyValue(key);
    undo.push(()=>node.style.setProperty(key,old));
    node.style.setProperty(key,value);
  }
  function restore() {
    undo.forEach(reset=>reset());
    undo=[];
  }
  function update() {
    if (!page) return;
    restore();
    width=page.clientWidth;
    if (!width) return;
    const wide=width>=boundary;
    const plans:(()=>void)[]=[];
    for (const section of page.querySelectorAll<HTMLElement>("[data-vowly-block][data-space-phone],[data-vowly-block][data-space-desktop]")) {
      const factor=Number((wide ? section.dataset.spaceDesktop : section.dataset.spacePhone) ?? 100)/100;
      if (factor===1) continue;
      const block=section.dataset.vowlyBlock;
      const hero=block==="HERO";
      const strip=section.querySelector<HTMLElement>('[data-layer="strip"]');
      const first=section.firstElementChild;
      const nested=(theme==="svet" && !hero && block!=="FOOTER" && block!=="POST_WEDDING") || (theme==="kadr" && hero);
      const box=nested && first instanceof HTMLElement ? first : section;
      // A transparent border extends the paper without moving the padding box that
      // anchors absolute artwork. Only existing whitespace may shrink, never the crop.
      if (hero && framed && strip) {
        const css=getComputedStyle(box);
        const bottom=parseFloat(css.paddingBottom);
        const min=parseFloat(css.minHeight)||0;
        const extra=Math.round(Math.max(0,factor-1)*width*.12);
        plans.push(()=>{
          if (factor<1 && bottom) set(box,"padding-bottom",bottom*factor+"px");
          if (extra) {
            set(box,"border-bottom",extra+"px solid transparent");
            if (min) set(box,"min-height",min+extra+"px");
          }
        });
        continue;
      }
      // Only the original sea cover has a separately positioned sail after the strip.
      if (hero && (theme==="sea" && !pier || wide && (theme==="flash" && !lab || theme==="orangerie"))) {
        const delta=(factor-1)*width*(wide ? .15 : .5);
        const height=box.offsetHeight+delta;
        const sail=strip?.nextElementSibling;
        plans.push(()=>{
          set(box,"height",height+"px");
          if (!wide && strip && sail instanceof HTMLElement) {
            set(strip,"height",width*1.24+delta+"px");
            set(sail,"top",width*.84+delta+"px");
          }
        });
        continue;
      }
      if (hero && strip && (theme==="duet" || theme==="limonaia" || theme==="flash")) {
        const height=strip.offsetHeight*(1+(factor-1)*.52);
        plans.push(()=>{set(strip,"min-height","0");set(strip,"height",height+"px");});
        continue;
      }
      // Here the calendar fills its column and the outer padding is already zero.
      if (factor<1 && block==="COUNTDOWN" && (theme==="sea" || theme==="orangerie")) {
        const calendar=section.querySelector<HTMLElement>('[data-layer="picture"]');
        const timer=section.querySelector<HTMLElement>('[data-layer="title"]')?.parentElement;
        if (calendar && timer) {
          const reduced=1-(1-factor)*.28;
          const calendarWidth=calendar.offsetWidth*reduced;
          const timerWidth=timer.offsetWidth*reduced;
          plans.push(()=>{
            set(calendar,"width",calendarWidth+"px");
            set(calendar,"margin-inline","auto");
            set(timer,"width",timerWidth+"px");
            set(timer,"margin-inline","auto");
          });
          continue;
        }
      }
      const css=getComputedStyle(box);
      const min=parseFloat(css.minHeight)||0;
      const top=parseFloat(css.paddingTop), bottom=parseFloat(css.paddingBottom);
      const scale=(n:number)=>n+(factor-1)*Math.min(n,width*.16);
      const extra=Math.max(0, factor-1)*Math.max(0,width*.16-top-bottom)/2;
      plans.push(()=>{
        if (min) set(box,"min-height",scale(min)+"px");
        if (!(theme==="orangerie" && hero)) set(box,"padding-top",scale(top)+extra+"px");
        set(box,"padding-bottom",scale(bottom)+extra+"px");
      });
    }
    plans.forEach(run=>run());
  }
  update();
  const resize=new ResizeObserver(()=>{if (page.clientWidth!==width) update();});
  resize.observe(page);
  const changes=new MutationObserver(records=>{
    // Ignore the timer's text ticks, which do not affect the native padding.
    if (records.some(r=>r.type==="attributes" ||
      [...r.addedNodes,...r.removedNodes].some(n=>n instanceof HTMLElement && (n.matches("[data-vowly-block]") ||
        n.querySelector("[data-vowly-block]") || n.parentElement?.hasAttribute("data-vowly-block"))))) update();
  });
  changes.observe(page,{subtree:true,attributes:true,attributeFilter:["data-space-phone","data-space-desktop","data-count","data-photo"],childList:true});
  return ()=>{resize.disconnect();changes.disconnect();restore();};
}
