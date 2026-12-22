import { uploadArt } from "./design-pack";
import { useState } from "react";
import { artwork, artKeys, drawings, sprite, type Art } from "@/invitations/kadr/layout";
import s from "./cover-workshop.module.css";

export function thumbnail(id:Art) {
  return Object.hasOwn(drawings,id) ? { mask:sprite(id), background:"currentColor" } : { background:sprite(id) };
}

function artworksForMenu(ink:boolean,edition:string) {
  return artKeys.filter(id => Object.hasOwn(drawings,id) === ink)
    .sort((a,b)=>Number(b.startsWith(edition+"/"))-Number(a.startsWith(edition+"/")))
    .map(id => ({id, label:artwork[id], style:thumbnail(id)}));
}

export function ArtMenu({current,onChoose,icons,edition}:{ edition:string;current?:Art; onChoose:(id:Art)=>void; icons:boolean }) {
  const [message,tell]=useState("");
  const [loading,setLoading]=useState(false);
  const [ink, tab] = useState(icons);
  return <>
    <label className={s.upload}>{loading?"Загружаю…":"Загрузить свой рисунок"}
      <input type="file" aria-label="Загрузить декор" disabled={loading} accept="image/png,image/webp" onChange={async e=>{
        const file=e.target.files?.[0]; e.target.value="";
        if (!file) return;
        setLoading(true);
        try { const id=await uploadArt(file); if(e.target.isConnected && e.target.closest("dialog[open]")) onChoose(id); }
        catch(error) { tell(error instanceof Error ? error.message : "Ошибка загрузки."); }
        finally { setLoading(false); }
      }}/>
    </label>
    <small className={s.uploadNote}>{message || "PNG или WebP с прозрачностью, до 4 МБ"}</small>
    <div className={s.tabs}>
      <button aria-pressed={!ink} onClick={()=>tab(false)}>Предметы</button>
      <button aria-pressed={ink} onClick={()=>tab(true)}>Иконки</button>
    </div>
    <div className={s.library}>
      {artworksForMenu(ink,edition.toLowerCase()).map(({id,label,style})=>
        <button key={id} type="button" aria-label={label} title={label} aria-pressed={id===current}
          onClick={()=>onChoose(id)}>
          <span style={style}/><small>{label}</small>
        </button>)}
    </div>
  </>;
}
