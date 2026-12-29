"use client";

import { useEffect, useRef } from "react";
import styles from "./sky.module.css";

type Brush = CanvasRenderingContext2D;
type Point = [number, number];

export function LunaSky({ couple, still = false }: { couple: [string, string]; still?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const names = couple.filter(Boolean).join(" и ");
  useEffect(() => {
    const node = panel.current;
    if (node) return mountChart(node, names, still);
  }, [names, still]);

  return (
    <section className={styles.sky}>
      <h2>Ваше созвездие</h2>
      <p>У каждого из вас есть своя история с нами. Вспомните один такой момент и нарисуйте его на небе.</p>
      <div ref={panel} className={styles.chart} data-still={still}>
        <canvas className={styles.map} width={1120} height={680} role="img"
          aria-label={still ? "Созвездие в форме сердца" : "Звёздное небо для рисунка. Кнопка «Зажечь сердце» создаст созвездие за вас."} />
        <div className={styles.tips} data-tip="" role="status" aria-live="polite">
          Ведите пальцем или касайтесь звёзд по очереди
        </div>
        <div className={styles.actions}>
          <button type="button" data-heart="" disabled={still}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 4.2 12.5C-1 7 6.4.4 12 6.5 17.6.4 25 7 19.8 12.5Z"/></svg>
            Зажечь сердце
          </button>
          <button type="button" data-erase="" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9a9 9 0 1 1 .8 8M3 3v6h6"/></svg>
            Стереть
          </button>
        </div>
        <button type="button" className={styles.save} data-save="" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>
          Сохранить открытку
        </button>
        <div className={styles.preview} data-preview="" />
      </div>
    </section>
  );
}

function context(canvas: HTMLCanvasElement): Brush {
  const brush = canvas.getContext("2d");
  if (!brush) throw new Error("Не удалось создать открытку");
  return brush;
}

// Fixed drawing coordinates keep the constellation aligned at every screen density.
function mountChart(root: HTMLDivElement, names: string, still: boolean) {
  const W = 560, H = 340, limit = 80, turn = 2 * Math.PI;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = matchMedia("(pointer:coarse)").matches;
  const map = root.querySelector("canvas")!;
  const tip = root.querySelector<HTMLElement>("[data-tip]")!;
  const save = root.querySelector<HTMLButtonElement>("[data-save]")!;
  const reset = root.querySelector<HTMLButtonElement>("[data-erase]")!;
  const draw = root.querySelector<HTMLButtonElement>("[data-heart]")!;
  const preview = root.querySelector<HTMLElement>("[data-preview]")!;
  const brush = map.getContext("2d");
  if (!brush) {
    tip.textContent = "Рисование недоступно в этом браузере";
    draw.disabled = true;
    return;
  }
  const ctx = brush;
  const heart: Point[] = [[280,104],[239,76],[193,79],[162,108],[163,153],[201,202],[242,238],[280,273],[325,233],[366,195],[399,147],[396,105],[361,76],[317,78],[280,104]];
  const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
  const distance = (a: Point, b: Point) => Math.hypot(a[0]-b[0], a[1]-b[1]);
  let pts: Point[] = [], example = false, stroke: number | null = null, cursor: Point | null = null, reveal = -1, burst = -1;
  let raf = 0, visible = true, destroyed = false, lastPaint = -100, saving = false, revision = 0;
  let seed = 198513;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const sparks = Array.from({length:44},()=>[turn*random(), 30 + random()*92, .6 + random()*1.7]);
  const anchors: Point[] = [];
  for (let n=0; n<25; n++) {
    const p: Point = [16 + random()*(W-32),18 + random()*(H-36)];
    if (anchors.concat(heart).every(q=>distance(p,q)>45)) anchors.push(p);
  }

  function sync() {
    revision++;
    reset.disabled = !pts.length;
    save.disabled = pts.length < 2 || saving;
    preview.replaceChildren();
    const prompt = coarse ? 'Ведите пальцем или касайтесь звёзд по очереди' : 'Проведите мышью или нажимайте на звёзды';
    const text = pts.length >= limit ? 'Небо заполнено. Сохраните своё созвездие.' :
      pts.length>1 ? 'Теперь это ваше созвездие. Заберите его с собой.' :
      pts.length===1 ? 'Коснитесь ещё одной звезды' : prompt;
    if (tip.textContent !== text) tip.textContent = text;
  }
  function circle(g: Brush, x: number, y: number, r: number, color: string | CanvasGradient) {
    g.fillStyle = color;
    g.beginPath(); g.arc(x,y,r,0,turn); g.fill();
  }
  // Four-pointed, tapered rays are drawn separately from the warm bloom.
  function star(g: Brush, x: number, y: number, r: number, opacity: number) {
    g.save();
    g.globalAlpha *= opacity;
    const glow = g.createRadialGradient(x,y,0,x,y,2.2*r);
    glow.addColorStop(0,'#fff6d8'); glow.addColorStop(.14,'#ffd57c97');
    glow.addColorStop(.39,'#ffb55433'); glow.addColorStop(1,'#ffb55400');
    circle(g,x,y,2.2*r,glow);
    g.translate(x,y);
    g.beginPath(); g.moveTo(0,-r);
    g.quadraticCurveTo(.065*r,-.09*r,.79*r,0);
    g.quadraticCurveTo(.065*r,.09*r,0,r);
    g.quadraticCurveTo(-.065*r,.09*r,-.79*r,0);
    g.quadraticCurveTo(-.065*r,-.09*r,0,-r);
    g.fillStyle='#ffedbd'; g.fill();
    circle(g,0,0,r*.145,'white');
    g.restore();
  }
  const field = document.createElement('canvas');
  field.width=map.width; field.height=map.height;
  const sky=field.getContext('2d');
  if (!sky) return;
  sky.scale(2,2);
  sky.save();
  sky.translate(W/2,H/2);
  sky.scale(1.62,1);
  const halo=sky.createRadialGradient(0,0,0,0,0,H/2);
  halo.addColorStop(0,'#3555ad62'); halo.addColorStop(.62,'#25479345'); halo.addColorStop(1,'#25479300');
  circle(sky,0,0,H/2,halo);
  sky.restore();
  for(let n=0; n<590; n++) {
    const t=random()*turn, d=Math.sqrt(random());
    const x=280+274*Math.sin(t)*d, y=170+166*Math.cos(t)*d;
    sky.globalAlpha=(.28+random()*.72)*Math.min(1,(1-d)*7);
    circle(sky,x,y,.3+random()**3*.94,random()<.25?'#ffe5ab':'#c6daff');
  }
  sky.globalAlpha=1;
  sky.lineWidth=.85;
  for (const [rx,ry,angle,col] of [[255,135,-.19,'#ffdd9e50'],[232,147,.14,'#b4cdff3b'],[239,141,.14,'#b4cdff18']] as const) {
    sky.beginPath();
    sky.ellipse(280,170,rx,ry,angle,0,turn);
    sky.strokeStyle=col; sky.stroke();
  }
  sky.save();
  sky.translate(280,170); sky.rotate(-.19);
  for(let n=0; n<116; n++) {
    const a=turn*n/116, r=n%29? (n%4?2:5): 10;
    sky.beginPath();
    sky.moveTo(255*Math.cos(a),135*Math.sin(a));
    sky.lineTo((255+r)*Math.cos(a),(135+r)*Math.sin(a));
    sky.strokeStyle='#ffdd9e85'; sky.stroke();
  }
  sky.restore();
  function drawShape(g: Brush, points: Point[], count: number, time: number, ghost=false) {
    if (!points.length) return;
    const whole=Math.min(points.length-1,Math.floor(count));
    const head=points[whole], next=points[whole+1];
    const ratio = count-whole;
    g.save();
    g.lineWidth=ghost ? 1.15:1.6;
    if (ghost) g.setLineDash([2.5,6]);
    g.lineCap='round'; g.lineJoin='round';
    g.beginPath();
    for(let i=0; i<=whole; i++) g.lineTo(...points[i]);
    let active=head;
    if (next) {
      active=[head[0]+(next[0]-head[0])*ratio,head[1]+(next[1]-head[1])*ratio];
      g.lineTo(...active);
    }
    if (!ghost) {
      g.lineWidth=5.5;
      g.strokeStyle='#ffb0501d'; g.stroke();
      g.lineWidth=1.6;
    }
    g.strokeStyle = ghost ? '#ffe4a49a':'#ffe6a9ec'; g.stroke();
    for (let i=0; i<=whole; i++) {
      const s=.5+.5*Math.sin(time*.003+i*3.65);
      const size=ghost ? 4.8 + s*2.7 : (i%4===0 ? 13:8) + s*3;
      star(g,...points[i],size,ghost ? .62 : .98);
    }
    if(next) star(g,...active,16,1);
    g.restore();
  }
  function paint(time: number) {
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,W,H);
    ctx.drawImage(field,0,0,W,H);
    const phase=still || reduce.matches ? 0 : time;
    anchors.forEach(([x,y],i)=>star(ctx,x,y,3.8+(i%5)*.8,.58+.23*Math.cos(phase*.002+i)));
    if(!pts.length) {
      drawShape(ctx,heart,heart.length,phase,true);
      const f=phase*.00195%(heart.length-1);
      const i=Math.floor(f),p=heart[i],q=heart[i+1];
      star(ctx,p[0]+(q[0]-p[0])*(f-i),p[1]+(q[1]-p[1])*(f-i),13,1);
    } else {
      const progress=reveal<0 || reduce.matches ? 1 : clamp((time-reveal)/1050,0,1);
      drawShape(ctx,pts,(pts.length-1)*progress,phase);
      if (cursor && stroke!==null) {
        ctx.beginPath(); ctx.moveTo(...pts[pts.length-1]); ctx.lineTo(...cursor);
        ctx.strokeStyle='#ffeab7ee'; ctx.lineWidth=1.6; ctx.stroke();
        star(ctx,...cursor,10,1);
      }
      if (!reduce.matches && burst>=0 && time>=burst && time-burst<1120) {
        const f=(time-burst)/1120;
        const [x,y]=pts[pts.length-1];
        sparks.forEach(([a,d,r],i)=>{
          const v=d*(1-(1-f)**3);
          const pt=i%3?pts[i%pts.length]:[x,y];
          ctx.globalAlpha=(1-f)**2;
          circle(ctx,pt[0]+Math.cos(a)*v,pt[1]+Math.sin(a)*v+f*10,r,'#ffe7ac');
        });
        ctx.globalAlpha=1;
        star(ctx,x,y,11+25*Math.sin(f*Math.PI),1-f);
      }
    }
  }
  function tick(time: number) {
    raf=0;
    if(!visible || destroyed || document.hidden) return;
    const active=stroke!==null || (burst>0 && time<burst+1120);
    if(time-lastPaint >= (active?14:38) || reduce.matches) {
      paint(time); lastPaint=time;
    }
    if(!reduce.matches) raf=requestAnimationFrame(tick);
  }
  function refresh() {
    lastPaint=-100;
    if(!raf) raf=requestAnimationFrame(tick);
  }

  paint(0);
  sync();
  if (still) return;
  const controller = new AbortController();
  const options = {signal: controller.signal};
  const watch = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible) refresh();
  }) : null;
  watch?.observe(map);
  document.addEventListener('visibilitychange',refresh);
  reduce.addEventListener?.('change',refresh);
  function locate(e: PointerEvent): Point {
    const b=map.getBoundingClientRect();
    return [clamp(Math.round((e.clientX-b.left)/b.width*W),13,W-13),
            clamp(Math.round((e.clientY-b.top)/b.height*H),13,H-13)];
  }
  function add(p: Point, drag=false) {
    if(pts.length>=limit) return;
    const start=pts[0];
    if(pts.length>2 && distance(start,p)<20) p=start;
    else p=anchors.concat(heart).find(q=>distance(p,q)<(drag?9:17)) || p;
    if(!pts.length || distance(p,pts[pts.length-1])>=12) pts.push(p);
  }
  map.addEventListener('pointerdown', e=>{
    if(stroke!==null || e.button!==0) return;
    stroke=e.pointerId;
    map.setPointerCapture(stroke);
    if(example) pts=[];
    example=false; reveal=burst=-1;
    add(locate(e)); sync(); refresh();
  },options);
  map.addEventListener('pointermove',e=>{
    if(e.pointerId!==stroke || pts.length>=limit) return;
    cursor=locate(e);
    if(distance(cursor,pts[pts.length-1])>=35) add(cursor,true);
    refresh();
  },options);
  function finish(e: PointerEvent) {
    if(e.pointerId!==stroke) return;
    if(e.type==='pointerup' && pts.length<limit) {
      const p=locate(e);
      if(distance(p,pts[pts.length-1])>19 || (pts.length>2 && distance(p,pts[0])<20)) add(p);
    }
    stroke=null; cursor=null;
    burst=performance.now();
    sync(); refresh();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const) map.addEventListener(event,finish,options);
  draw.addEventListener('click',()=>{
    stroke=cursor=null;
    pts=heart.slice(); example=true;
    reveal=performance.now(); burst=reveal+1050;
    sync(); refresh();
  },options);
  reset.addEventListener('click',()=>{
    stroke=cursor=null;
    pts=[]; example=false; reveal=burst=-1;
    sync(); refresh();
  },options);

  async function postcard(points: Point[]) {
    const card=document.createElement('canvas');
    card.width=1080; card.height=1920;
    const g=context(card);
    const photo=new Image();
    photo.src='/invitations/luna/portrait.webp';
    const style=getComputedStyle(root);
    const type=(name: string, fallback: string)=>style.getPropertyValue(name).trim() || fallback;
    const script=type('--script','cursive'), serif=type('--serif','serif');
    await Promise.all([photo.decode(),document.fonts.load('120px '+script,names),document.fonts.load('48px '+serif,'До Луны и обратно')]);
    g.drawImage(photo,0,0,1080,1920);
    g.textAlign='center'; g.fillStyle='#fff0c8';
    function write(text: string, y: number, max: number, font: string, size: number) {
      g.font=size+'px '+font;
      const scale=Math.min(1,max/Math.max(1,g.measureText(text).width));
      g.font=(size*scale)+'px '+font;
      g.fillText(text,540,y);
    }
    star(g,302,78,13,.9); star(g,778,78,13,.9);
    write('До Луны и обратно',93,414,serif,44);
    write(names,246,912,script,136);
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    const w=Math.max(...xs)-Math.min(...xs), h=Math.max(...ys)-Math.min(...ys);
    const scale=Math.min(2.6,815/Math.max(1,w),475/Math.max(1,h));
    g.save();
    g.translate(540,551); g.scale(scale,scale);
    g.translate(-Math.min(...xs)-w/2,-Math.min(...ys)-h/2);
    drawShape(g,points,points.length,0);
    g.restore();
    return card.toDataURL('image/png');
  }
  save.addEventListener('click',async()=>{
    if(saving || pts.length<2) return;
    saving=true; save.disabled=true;
    const current = revision;
    try {
      const url=await postcard(pts.slice());
      if(destroyed || current!==revision) return;
      const a=document.createElement('a');
      a.download='Sozvezdie.png'; a.href=url;
      root.append(a); a.click(); a.remove();
      const result=new Image(1080,1920);
      result.alt='Ваша открытка с созвездием'; result.src=url;
      preview.replaceChildren(result);
      tip.textContent=coarse ? 'Если загрузка не началась, удерживайте открытку внизу, чтобы сохранить её.' : 'Ваша открытка готова. Она появится ниже.';
    } catch {
      if(destroyed || current!==revision) return;
      tip.textContent='Не удалось сохранить открытку. Рисунок остался на месте.';
    } finally { saving=false; if (!destroyed) save.disabled=pts.length<2; }
  },options);
  refresh();
  return ()=>{
    destroyed=true;
    controller.abort();
    watch?.disconnect();
    document.removeEventListener('visibilitychange',refresh);
    reduce.removeEventListener?.('change',refresh);
    cancelAnimationFrame(raf);
    preview.replaceChildren();
  };
}
