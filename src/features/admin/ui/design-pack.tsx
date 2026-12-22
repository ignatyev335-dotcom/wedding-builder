import { useState } from "react";
import { isUpload, type Layout, type Upload, type Variant } from "@/invitations/kadr/layout";
import s from "./cover-workshop.module.css";

export type Reference={url:string; opacity:number; board:Variant};
const format="parazovet/layout-1";
const limit=64*1024*1024;

// The VPS does not expose SIMD instructions. Convert in the editor and preserve alpha.
async function prepare(file:Blob) {
  const url=URL.createObjectURL(file);
  const image=new Image(), canvas=document.createElement("canvas");
  try {
    await new Promise<void>((resolve,reject)=>{
      image.onload=()=>resolve();
      image.onerror=()=>reject(Error("Не удалось прочитать изображение."));
      image.src=url;
    });
    if(!image.naturalWidth || !image.naturalHeight || image.naturalWidth*image.naturalHeight>24_000_000)
      throw Error("Выберите рисунок до 24 Мп.");
    let scale=Math.min(1,2200/Math.max(image.naturalWidth,image.naturalHeight));
    for(let i=0;i<5;i++) {
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      const ctx=canvas.getContext("2d");
      if(!ctx) throw Error("Не удалось подготовить рисунок.");
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const result=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",.94));
      if(result && result.size<=4194304) return result;
      scale*=.75;
    }
    throw Error("Уменьшите размер рисунка.");
  } finally {
    URL.revokeObjectURL(url);
    canvas.width=canvas.height=0;
  }
}

export async function uploadArt(file:Blob):Promise<Upload> {
  if(file.type!=="image/png" && file.type!=="image/webp") throw Error("Выберите PNG или WebP.");
  if(file.size>4194304) throw Error("Выберите изображение до 4 МБ.");
  const res=await fetch("/api/admin/decor",{method:"POST",body:await prepare(file)});
  const data=await res.json();
  if(!res.ok || !isUpload(data.url)) throw Error(data.error||"Ошибка загрузки декора.");
  return data.url;
}

function graphics(layout:Layout) {
  return Object.values(layout).flatMap(group=>Object.values(group??{}))
    .filter(item=>item?.art && isUpload(item.art));
}

function encode(blob:Blob) {
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(Error("Не удалось прочитать декор."));
    reader.readAsDataURL(blob);
  });
}

async function download(layout:Layout,slug:string) {
  const assets:Record<string,string>={};
  let size=JSON.stringify(layout).length;
  for (const item of graphics(layout)) {
    const url=item!.art!;
    if (assets[url]) continue;
    const res=await fetch(url);
    if(!res.ok || !/^image\/(webp|png)\b/.test(res.headers.get("content-type")??"")) throw Error("Не удалось получить рисунок "+url);
    assets[url]=await encode(await res.blob());
    size+=assets[url].length;
    if(size>limit) throw Error("Пак больше 64 МБ. Уменьшите изображения.");
  }
  const file=new Blob([JSON.stringify({format,slug,layout,assets})],{type:"application/json"});
  if(file.size>limit) throw Error("Пак больше 64 МБ.");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(file);
  a.download=slug+".json";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}

async function unpack(file:File,actionPath:string) {
  if(file.size>limit) throw Error("Лимит дизайн-пака: 64 МБ.");
  const pack=JSON.parse(await file.text());
  if(pack?.format!==format || !pack.layout) throw Error("Неизвестный формат дизайн-пака.");
  const res=await fetch(actionPath+"?validate=1",{method:"PATCH",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action:"save",revision:0,layout:pack.layout})});
  const result=await res.json();
  if(!res.ok) throw Error(result.error||"Не удалось проверить макет.");
  const layout:Layout=result.layout;
  const items=graphics(layout);
  const files=new Map<string,Blob>();
  for (const item of items) {
    const url=item!.art!;
    if (files.has(url)) continue;
    const data=pack.assets?.[url];
    if(typeof data!=="string" || !/^data:image\/(?:png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(data))
      throw Error("Нет файла декора: "+url);
    const bytes=Uint8Array.from(atob(data.slice(data.indexOf(",")+1)),c=>c.charCodeAt(0));
    if(bytes.length>4194304) throw Error("Один из рисунков больше 4 МБ.");
    files.set(url,new Blob([bytes],{type:data.slice(5,data.indexOf(";"))}));
  }
  const paths=new Map<string,Upload>();
  for(const [url,blob] of files) paths.set(url,await uploadArt(blob));
  for(const item of items) item!.art=paths.get(item!.art!);
  return layout;
}

type Props={
  current:Layout; slug:string; actionPath:string; board:Variant; reference?:Reference;
  overlay:(next?:Reference)=>void; apply:(next:Layout)=>void; busy:boolean; lock:(active:boolean)=>void;
};

export function DesignPack({current,slug,actionPath,board,reference,overlay,apply,busy,lock}:Props) {
  const [message,tell]=useState("");
  async function run(file?:File) {
    lock(true);
    tell(file?"Проверяю дизайн-пак…":"Собираю дизайн-пак…");
    try {
      if(file) {
        apply(await unpack(file,actionPath));
        tell("Макет загружен. Сохраните черновик или отмените импорт.");
      } else {
        await download(current,slug);
        tell("Дизайн-пак скачан.");
      }
    } catch(e) { tell(e instanceof SyntaxError?"Повреждённый JSON.":e instanceof Error?e.message:"Не удалось обработать файл."); }
    finally { lock(false); }
  }
  return <details className={s.toolsBox}>
    <summary>Референс и дизайн-пак</summary>
    <div><label className={s.upload}>Наложить образец
      <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Загрузить референс" onChange={e=>{
        const file=e.target.files?.[0]; e.target.value="";
        if(!file) return;
        if(!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size>16777216) return tell("Выберите PNG, JPG или WebP до 16 МБ.");
        overlay({url:URL.createObjectURL(file),board,opacity:45});
        tell("");
      }}/></label>
      {reference && <button onClick={()=>overlay()}>Убрать</button>}
    </div>
    {reference?.board===board && <label>Прозрачность · {100-reference.opacity}%
      <input type="range" min={0} max={100} value={100-reference.opacity} onChange={e=>overlay({...reference,opacity:100-Number(e.target.value)})}/>
    </label>}
    <small>Образец виден только здесь, на выбранном экране и блоке. На сервер не отправляется.</small>
    <div><button disabled={busy} onClick={()=>run()}>Скачать</button>
      <label className={s.upload}>Импорт
        <input type="file" disabled={busy} aria-label="Импорт дизайн-пака" accept=".json" onChange={e=>{
          const file=e.target.files?.[0]; e.target.value="";
          if(file) void run(file);
        }}/>
      </label>
    </div>
    <small>Все блоки и загруженный декор, без данных демо. Импорт заменит рабочий макет целиком. Можно отменить.</small>
    {message && <output>{message}</output>}
  </details>;
}
