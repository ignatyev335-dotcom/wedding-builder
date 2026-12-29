// The drawing uses an unchanging chart coordinate system, independent of DPR.
window.mountSky = function mountSky(container, C) {
  const W = 560, H = 340, limit = 80, turn = 2 * Math.PI;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer:coarse)').matches;
  const key = 'luna:sky:1:' + JSON.stringify([C.first, C.second, C.date]);
  const root = document.createElement('div');
  root.className = 'luna-sky';
  root.innerHTML = `
    <style>
      .luna-sky{--sky-star:var(--gold,#ffda91);position:relative;max-width:670px;margin:0 auto;text-align:center;color:var(--paper,#fff1ce);font:400 15px/1.45 var(--sans,Arial)}
      .luna-sky .ls-map{display:block;width:100%;height:auto;aspect-ratio:560/340;cursor:crosshair;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
      .luna-sky .ls-tips{margin:10px auto 4px;line-height:1.55;font:400 clamp(14px,1.55vw,16px)/1.5 var(--sans,Arial);text-wrap:balance;color:#e0e6f4}
      .luna-sky .ls-actions{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 24px;margin:3px 0 15px}
      .luna-sky button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;background:transparent;color:var(--sky-star);font:inherit;line-height:1.3;letter-spacing:normal;text-transform:none;border:0;cursor:pointer;padding:5px 0;border-radius:4px;transition:opacity .25s ease,background .25s ease,box-shadow .25s ease}
      .luna-sky button svg{display:block;width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
      .luna-sky button:disabled{opacity:.55;cursor:default}
      .luna-sky button:focus-visible{outline:2px solid var(--paper,#fff1ce);outline-offset:4px}
      .luna-sky button.ls-save{border-radius:100px;padding:14px 26px;min-height:52px;background:var(--sky-star);color:var(--ink,#041333);font-weight:500;max-width:100%}
      .luna-sky button.ls-save:not(:disabled){box-shadow:0 0 38px #ffcd7c22}
      .luna-sky .ls-actions button:hover:not(:disabled){color:white}
      .luna-sky button.ls-save:not(:disabled):hover{background:#ffedc5;box-shadow:0 0 42px #f7c37944}
      .luna-sky .ls-result{display:block;width:min(78%,330px);margin:28px auto 0;box-shadow:0 18px 48px #02061a70}
      .luna-sky .ls-result[hidden]{display:none}
      @media(max-width:385px){.luna-sky{font-size:14px}.luna-sky .ls-actions{gap:4px 14px}}
    </style>
    <canvas class="ls-map" width="1120" height="680" role="img" aria-label="Звёздное небо для рисунка. Кнопка «Зажечь сердце» создаст созвездие за вас."></canvas>
    <div class="ls-tips" role="status" aria-live="polite"></div>
    <div class="ls-actions">
      <button type="button" class="ls-example"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 4.2 12.5C-1 7 6.4.4 12 6.5 17.6.4 25 7 19.8 12.5Z"/></svg>Зажечь сердце</button>
      <button type="button" class="ls-reset" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9a9 9 0 1 1 .8 8M3 3v6h6"/></svg>Стереть</button>
    </div>
    <button type="button" class="ls-save" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>Сохранить открытку</button>
    <img class="ls-result" alt="Ваша открытка с созвездием" hidden>
  `;
  container.append(root);
  const $ = sel => root.querySelector(sel);
  const map = $('.ls-map'), ctx = map.getContext('2d');
  const tip = $('.ls-tips'), save = $('.ls-save'), reset = $('.ls-reset'), result = $('.ls-result');
  const source = window.assets.portrait;
  const names = [C.first, C.second].filter(Boolean).join(' и ');
  const heart = [[280,104],[239,76],[193,79],[162,108],[163,153],[201,202],[242,238],[280,273],[325,233],[366,195],[399,147],[396,105],[361,76],[317,78],[280,104]];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
  let pts = [], example = false, stroke = null, cursor = null, reveal = -1, burst = -1;
  let raf = 0, visible = true, destroyed = false, lastPaint = -100, saving = false;
  let seed = 198513;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const sparks = Array.from({length:44},()=>[turn*random(), 30 + random()*92, .6 + random()*1.7]);
  const anchors = [];
  for (let n=0; n<25; n++) {
    const p = [16 + random()*(W-32),18 + random()*(H-36)];
    if (anchors.concat(heart).every(q=>distance(p,q)>45)) anchors.push(p);
  }
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored && Array.isArray(stored.points) && stored.points.length<=limit &&
        stored.points.every(p=>Array.isArray(p) && p.length===2 && Number.isFinite(p[0]) &&
          Number.isFinite(p[1]) && p[0]>=0 && p[0]<=W && p[1]>=0 && p[1]<=H)) {
      pts = stored.points;
      example = !!stored.example;
    }
  } catch { /* Drawing is still available in private browsing. */ }
  function remember() {
    try {
      if (pts.length) localStorage.setItem(key,JSON.stringify({points:pts,example}));
      else localStorage.removeItem(key);
    } catch { /* Optional local persistence. */ }
  }
  function sync() {
    reset.disabled = !pts.length;
    save.disabled = pts.length < 2 || saving;
    result.hidden = true;
    const prompt = coarse ? 'Ведите пальцем или касайтесь звёзд по очереди' : 'Проведите мышью или нажимайте на звёзды';
    const text = pts.length >= limit ? 'Небо заполнено. Сохраните своё созвездие.' :
      pts.length>1 ? 'Теперь это ваше созвездие. Заберите его с собой.' :
      pts.length===1 ? 'Коснитесь ещё одной звезды' : prompt;
    if (tip.textContent !== text) tip.textContent = text;
  }
  function circle(g,x,y,r,color) {
    g.fillStyle = color;
    g.beginPath(); g.arc(x,y,r,0,turn); g.fill();
  }
  // Four-pointed, tapered rays are drawn separately from the warm bloom.
  function star(g,x,y,r,opacity) {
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
  for (const [rx,ry,angle,col] of [[255,135,-.19,'#ffdd9e50'],[232,147,.14,'#b4cdff3b'],[239,141,.14,'#b4cdff18']]) {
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
  function drawShape(g,points,count,time,ghost=false) {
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
      star(g,...points[i],size,ghost?.62:.98);
    }
    if(next) star(g,...active,16,1);
    g.restore();
  }
  function paint(time) {
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,W,H);
    ctx.drawImage(field,0,0,W,H);
    const phase=reduce.matches ? 0 : time;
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
  function tick(time) {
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
  const watch = 'IntersectionObserver' in window ? new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible) refresh();
  }) : null;
  watch?.observe(map);
  document.addEventListener('visibilitychange',refresh);
  reduce.addEventListener?.('change',refresh);
  function locate(e) {
    const b=map.getBoundingClientRect();
    return [clamp(Math.round((e.clientX-b.left)/b.width*W),13,W-13),
            clamp(Math.round((e.clientY-b.top)/b.height*H),13,H-13)];
  }
  function add(p,drag=false) {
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
  });
  map.addEventListener('pointermove',e=>{
    if(e.pointerId!==stroke || pts.length>=limit) return;
    cursor=locate(e);
    if(distance(cursor,pts[pts.length-1])>=35) add(cursor,true);
    refresh();
  });
  function finish(e) {
    if(e.pointerId!==stroke) return;
    if(e.type==='pointerup' && pts.length<limit) {
      const p=locate(e);
      if(distance(p,pts[pts.length-1])>19 || (pts.length>2 && distance(p,pts[0])<20)) add(p);
    }
    stroke=null; cursor=null;
    burst=performance.now();
    remember(); sync(); refresh();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']) map.addEventListener(event,finish);
  $('.ls-example').onclick=()=>{
    stroke=cursor=null;
    pts=heart.slice(); example=true;
    reveal=performance.now(); burst=reveal+1050;
    remember(); sync(); refresh();
  };
  reset.onclick=()=>{
    stroke=cursor=null;
    pts=[]; example=false; reveal=burst=-1;
    remember(); sync(); refresh();
  };
  async function postcard(points,guest) {
    const card=document.createElement('canvas');
    card.width=1080; card.height=1920;
    const g=card.getContext('2d');
    const photo=new Image();
    photo.src=source;
    const style=getComputedStyle(root);
    const type=(name, fallback)=>style.getPropertyValue(name).trim() || fallback;
    const script=type('--script','cursive'), serif=type('--serif','serif');
    await Promise.all([photo.decode(),document.fonts.load('120px '+script,names),document.fonts.load('48px '+serif,'До Луны и обратно '+guest)]);
    g.drawImage(photo,0,0,1080,1920);
    g.textAlign='center'; g.fillStyle='#fff0c8';
    function write(text,y,max,font,size) {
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
    if(guest) {
      const fade=g.createLinearGradient(0,1610,0,1920);
      fade.addColorStop(0,'#03102e00'); fade.addColorStop(.65,'#03102edf'); fade.addColorStop(1,'#03102ef7');
      g.fillStyle=fade; g.fillRect(0,1610,1080,310);
      g.fillStyle='#ffecc9';
      write('Спасибо, '+guest+'!',1826,924,serif,65);
    }
    return card.toDataURL('image/png');
  }
  save.onclick=async()=>{
    if(saving || pts.length<2) return;
    saving=true; save.disabled=true;
    const guest=(document.querySelector('#guestName')?.value || '').trim().replace(/\s+/g,' ').slice(0,70);
    try {
      const url=await postcard(pts.slice(),guest);
      if(destroyed) return;
      const a=document.createElement('a');
      a.download='Sozvezdie.png'; a.href=url;
      root.append(a); a.click(); a.remove();
      result.src=url; result.hidden=false;
      tip.textContent=coarse ? 'Если загрузка не началась, удерживайте открытку внизу, чтобы сохранить её.' : 'Ваша открытка готова. Она появится ниже.';
    } catch {
      tip.textContent='Не удалось сохранить открытку. Рисунок остался на месте.';
    } finally { saving=false; save.disabled=pts.length<2; }
  };
  sync(); refresh();
  return ()=>{
    destroyed=true;
    watch?.disconnect();
    document.removeEventListener('visibilitychange',refresh);
    reduce.removeEventListener?.('change',refresh);
    cancelAnimationFrame(raf);
    root.remove();
  };
};
