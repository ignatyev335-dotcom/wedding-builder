const ink = "#2f3527";
const rule = "#aca183";
type Picture = HTMLImageElement | undefined;

export function makeTexture(width:number, height:number, paint:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Cannot prepare the cinema textures");
  paint(ctx);
  return canvas;
}

function box(ctx:CanvasRenderingContext2D, color:string,x:number,y:number,w:number,h:number) {
  ctx.fillStyle = color;
  ctx.fillRect(x,y,w,h);
}

function cover(ctx:CanvasRenderingContext2D,image:Picture,x:number,y:number,w:number,h:number,anchor=.4) {
  if (!image?.naturalWidth) {
    const shadow = ctx.createLinearGradient(x,y,x+w,y+h);
    shadow.addColorStop(0,"#a69b83"); shadow.addColorStop(1,"#4c5440");
    ctx.fillStyle = shadow;
    ctx.fillRect(x,y,w,h);
    return;
  }
  const scale = Math.max(w/image.naturalWidth,h/image.naturalHeight);
  const a = w/scale, b = h/scale;
  ctx.drawImage(image,(image.naturalWidth-a)/2,(image.naturalHeight-b)*anchor,a,b,x,y,w,h);
}

function serif(ctx:CanvasRenderingContext2D, value:string, x:number, y:number, size:number, color=ink, italic=false) {
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.font = (italic ? "italic " : "") + size + "px Georgia, serif";
  ctx.fillText(value,x,y);
}

function caps(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,size:number,color=ink,spacing=2) {
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.font = 600 + " " + size + "px system-ui, sans-serif";
  const chars = Array.from(value);
  let position = x - (chars.reduce((n,c)=>n+ctx.measureText(c).width,0) + (chars.length-1)*spacing)/2;
  for (const char of chars) {
    ctx.fillText(char,position,y);
    position += ctx.measureText(char).width + spacing;
  }
}

function frame(ctx:CanvasRenderingContext2D,color:string,x:number,y:number,width:number,height:number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x,y,width,height);
}

export function linen() {
  return makeTexture(256,256,ctx => {
    const data = ctx.createImageData(256,256);
    let seed = 113;
    for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
      seed = (Math.imul(seed,1664525) + 1013904223)|0;
      const i = (y*256+x)*4;
      const fleck = ((seed>>>24)/255-.5)*8 + 1.7*Math.sin(x*2.7)*Math.sin(y*2.55) + 2.3*Math.sin((x+y)*.064) +
        1.1*Math.sin(y*.19 + 3*Math.sin(x*.066));
      data.data[i]=241+fleck;
      data.data[i+1]=230+fleck;
      data.data[i+2]=208+fleck;
      data.data[i+3]=255;
    }
    ctx.putImageData(data,0,0);
  });
}

export function imprint() {
  return makeTexture(256,256,ctx=>{
    const glow = ctx.createRadialGradient(103,95,10,128,128,115);
    glow.addColorStop(0,"#807556"); glow.addColorStop(.77,"#726641"); glow.addColorStop(1,"#413a26");
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,256,256);
    for(const dir of [-1,1]){
      ctx.save();
      ctx.translate(dir,dir);
      ctx.strokeStyle=dir<0?"#a49058":"#51462e";
      ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(128,128,88,0,2*Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(128,128,78,0,2*Math.PI); ctx.stroke();
      serif(ctx,"V",129,151,82,dir<0?"#b5a16f":"#5b4e31",true);
      ctx.lineWidth=2; ctx.beginPath();ctx.moveTo(91,167);ctx.quadraticCurveTo(68,147,85,111);
      ctx.moveTo(165,167);ctx.quadraticCurveTo(188,147,171,111);ctx.stroke();
      for(let i=0;i<5;i++){
        ctx.beginPath();ctx.ellipse(80-4*Math.sin(i/4*Math.PI),118+i*10,3.8,7,.54+i*.12,0,2*Math.PI);ctx.stroke();
        ctx.beginPath();ctx.ellipse(176+4*Math.sin(i/4*Math.PI),118+i*10,3.8,7,-.54-i*.12,0,2*Math.PI);ctx.stroke();
      }
      ctx.restore();
    }
  });
}

export function artFolk(photo:Picture, nalichnik:Picture) {
  return makeTexture(512,512,ctx=>{
    box(ctx,"#501713",0,0,512,512);
    frame(ctx,"#bb8d53",16,16,480,480);
    frame(ctx,"#8d4a2d",25,25,462,462);
    cover(ctx,photo,111,135,290,245,.25);
    if(nalichnik?.naturalWidth) ctx.drawImage(nalichnik,37,29,438,397);
    else {
      frame(ctx,"#bd9063",99,118,314,285);
      frame(ctx,"#d1a26d",91,110,330,301);
    }
    serif(ctx,"Варвара и Степан",256,457,36,"#f8e6bf");
    caps(ctx,"КРАСНОЕ ОКНО",256,481,13,"#e8cda3");
  });
}

export function artWhisper(image:Picture) {
  return makeTexture(512,512,ctx=>{
    box(ctx,"#f1efe6",0,0,512,512);
    frame(ctx,"#a6a790",22,20,468,472);
    frame(ctx,"#bdbda6",30,28,452,456);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(256,203,127,141,0,0,Math.PI*2);
    ctx.clip();
    cover(ctx,image,129,62,254,282,.37);
    ctx.restore();
    serif(ctx,"Мила и Лев",256,422,51,"#535940",true);
    caps(ctx,"MINIMAL WHISPER",256,451,11,"#525b48",2.5);
  });
}

export function artReply() {
  return makeTexture(512,1024,ctx=>{
    box(ctx,"#ded2ba",0,0,512,1024);
    box(ctx,"#f6efe0",17,17,478,990);
    frame(ctx,"#b7ac91",38,49,436,929);
    caps(ctx,"АННА И ИВАН",256,127,22,"#656952",4.4);
    serif(ctx,"Будете с нами?",256,235,54);
    serif(ctx,"Ответьте до 12 августа",256,306,25,"#646855");
    box(ctx,"#dee3d0",62,375,388,96);
    box(ctx,"#ece4d4",62,492,388,96);
    serif(ctx,"✓  Да, приду",256,435,35,"#363e2b");
    serif(ctx,"Не смогу",256,550,33,"#666954");
    box(ctx,"#e8dfcb",62,656,388,64); serif(ctx,"Ваше имя",256,696,23,"#6b6d59");
    box(ctx,"#505c3f",62,791,388,77); serif(ctx,"Отправить",256,839,29,"#fff0d6");
    caps(ctx,"14 АВГУСТА 2027",256,924,16,"#656952",2.5);
  });
}

export function artSchedule() {
  return makeTexture(512,512,ctx=>{
    box(ctx,"#eee3cb",0,0,512,512);
    frame(ctx,rule,25,23,462,466);
    serif(ctx,"План дня",256,100,47);
    for(const [i,t,n] of [[0,"15:30","Сбор гостей"],[1,"16:00","Церемония"],[2,"17:00","Ужин"]] as const){
      const y=197+i*98;
      caps(ctx,t,107,y,24,"#60654c");
      serif(ctx,n,332,y,28);
      box(ctx,rule,53,y+28,406,1);
    }
  });
}

export function artNote() {
  return makeTexture(512,512,ctx=>{
    box(ctx,"#eee8d8",0,0,512,512);
    frame(ctx,"#b0a88b",21,24,470,464);
    caps(ctx,"ПИСЬМО ГОСТЯМ",256,107,17,"#697359",3);
    serif(ctx,"До встречи",256,227,54);
    serif(ctx,"в августе",256,299,55,"#545e48",true);
    caps(ctx,"АННА И ИВАН",256,414,17,"#697359",3);
  });
}

export function artMemory(image:Picture) {
  return makeTexture(512,512,ctx=>{
    box(ctx,"#f3ead9",0,0,512,512);
    cover(ctx,image,22,22,468,400,.35);
    frame(ctx,"rgba(233,215,179,.75)",27,27,458,390);
    serif(ctx,"Спасибо, что были рядом",256,463,29);
    caps(ctx,"АННА И ИВАН",256,491,10,"#6f6f57",2);
  });
}

export function printBack() {
  return makeTexture(512,512,ctx=>{
    box(ctx,"#d1bf97",0,0,512,512);
    frame(ctx,"#a39975",14,16,484,480);
    frame(ctx,"#c4b38d",18,20,476,472);
    const shadow=ctx.createRadialGradient(241,235,20,235,254,182);
    shadow.addColorStop(0,"#dfceab"); shadow.addColorStop(1,"rgba(204,186,146,0)");
    ctx.fillStyle=shadow;ctx.fillRect(0,0,512,512);
    serif(ctx,"А & И",256,247,57,"#8c8260",true);
    caps(ctx,"14 АВГУСТА",256,287,14,"#7f785a",4);
  });
}

export function studioProof(image:Picture) {
  return makeTexture(512,512,ctx=>{
    box(ctx,"#e8dcc4",0,0,512,512);
    box(ctx,"#b6a486",12,11,490,491);
    box(ctx,"#f7edd6",16,15,480,481);
    cover(ctx,image,32,31,448,388,.29);
    const bevel=ctx.createLinearGradient(0,32,0,84);
    bevel.addColorStop(0,"rgba(21,27,17,.29)"); bevel.addColorStop(1,"rgba(21,27,17,0)");
    ctx.fillStyle=bevel;ctx.fillRect(32,31,448,53);
    serif(ctx,"Анна и Иван",256,457,36,"#343c2d",true);
    caps(ctx,"14  /  VIII  /  2027",256,481,11,"#525644",3);
  });
}
