export const end = 3400;
const beat = 790;
export function poseAt(ms:number) {
  if (ms<0 || ms>=end) return "still";
  if (ms<200) return "dance";
  if (ms<406) return "turn";
  if (ms<580) return "swing";
  return ms<beat || ms>=3150 ? "dance" : "kiss";
}

// Fixed trajectories in CSS pixels. Sample the elapsed time, never the number of frames.
export function confetti(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext("2d");
  if (!ctx) return ()=>{};
  const colors=["#d82214","#ff837f","#fff4d5","#191818","#f64a25","#ffce39"];
  const heart=new Path2D("M0 5C-3 2-8-1-5-4Q-2-7 0-3Q2-7 5-4C8-1 3 2 0 5Z");
  const parts=Array.from({length:108},(_,i)=>{
    const random=(seed:number)=> (Math.sin((i+seed)*761.3)*43289%1+1)%1;
    return {
      side:i%2 ? 1 : -1, delay:random(3)*.22, color:colors[(i*7+Math.floor(i/4))%6],
      reach:.12+random(43)*.94, lift:.36+.58*random(12), size:.54+random(85)*.76,
      spin:3+random(24)*8, phase:random(40)*6.28, valentine:i%7===0,
    };
  });
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const scale=Math.min(2,window.devicePixelRatio || 1,2000/Math.max(1,w,h));
  canvas.width=Math.round(w*scale);
  canvas.height=Math.round(h*scale);
  const k=Math.max(.8,Math.min(w/390,h/680,1.52));
  return (ms:number)=>{
    const elapsed=(ms-beat)/1000;
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(elapsed<0) return;
    ctx.scale(scale,scale);
    for(const p of parts){
      const t=elapsed-p.delay;
      if(t<0)continue;
      const drag=1-Math.exp(-1.9*t);
      const x=w*(.5+p.side*(.53-p.reach*drag))+16*k*Math.sin(4*t+p.phase);
      const y=h*(.82-3*p.lift*drag+1.30*t);
      if(y<-20||y>h+20)continue;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(p.side*(p.phase+t*p.spin));
      ctx.scale(p.size*k*Math.cos(p.spin*t+p.phase),p.size*k);
      ctx.fillStyle=p.valentine?"#d62419":p.color;
      if(p.valentine)ctx.fill(heart);
      else ctx.fillRect(-3,-8,6,16);
      ctx.restore();
    }
  };
}
