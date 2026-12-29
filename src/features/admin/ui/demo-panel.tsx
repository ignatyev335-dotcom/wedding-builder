import type { WeddingBuilderData } from "@/entities/wedding/model";
import type { DemoContent } from "@/features/onboarding/lib/demo-content";
import { imageToDataUrl, photoMimeTypes } from "@/features/constructor/lib/image-to-data-url";
import { vowLineLimit } from "@/features/constructor/lib/photo-composer";
import { designPreset } from "@/invitations/presets";
import { blocks, type Block } from "@/invitations/kadr/layout";
import s from "./cover-workshop.module.css";

type Props={
  block:Block; data:WeddingBuilderData; demo:DemoContent; change:(next:DemoContent)=>void;
  slug:string; count:number; busy:boolean; lock:(value:boolean)=>void; notify:(value:string)=>void;
};

export function DemoPanel({block,data:d,demo,change,slug,count,busy,lock,notify}:Props) {
  function edit(patch:DemoContent) { change({...demo,...patch}); }
  async function upload(file:File, apply:(url:string)=>void) {
    lock(true);
    notify("");
    try {
      const encoded=await imageToDataUrl(file,2200);
      const bytes=Uint8Array.from(atob(encoded.split(",")[1]),c=>c.charCodeAt(0));
      const body=new FormData();
      body.append("file",new Blob([bytes],{type:"image/jpeg"}),"demo.jpg");
      body.append("kind","image");
      const response=await fetch("/api/admin/upload",{method:"POST",body});
      const result=await response.json();
      if (!response.ok || !result.url) throw new Error(result.error || "Не удалось загрузить файл");
      apply(result.url);
    } catch (e) { notify(e instanceof Error ? e.message : "Ошибка загрузки"); }
    finally { lock(false); }
  }
  function picture(title:string,url:string|null|undefined,apply:(url:string)=>void) {
    return <label className={s.imagePick}>
      <i style={url ? {backgroundImage:'url("'+url+'")'} : undefined}>{!url && "+"}</i>
      <span>{title}<b>{url ? "Заменить" : "Загрузить"}</b></span>
      <input type="file" accept={photoMimeTypes} aria-label={title} onChange={event=>{
        const file=event.target.files?.[0];
        event.target.value="";
        if (file) void upload(file,apply);
      }}/>
    </label>;
  }
  function photos(key:"gallery"|"looks",items:string[],limit:number) {
    function apply(list:string[]) { edit({[key]:list}); }
    return <>
      {items.map((url,i)=><div className={s.photoRow} key={i}>
        {picture("Фото "+(i+1),url,next=>apply(items.map((v,j)=>i===j ? next : v)))}
        {i>0 && <button title="Поднять" onClick={()=>apply(items.map((v,j)=>j===i-1 ? url : j===i ? items[i-1] : v))}>↑</button>}
        {items.length>1 && <button title="Убрать" onClick={()=>apply(items.filter((_,j)=>i!==j))}>×</button>}
      </div>)}
      {items.length<limit && picture("Добавить фото",null,next=>apply([...items,next]))}
    </>;
  }
  function field(label:string,key:keyof DemoContent,value?:string|null,type="text",max=120) {
    const common={value:value ?? "",onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>edit({[key]:e.target.value})};
    return <label className={s.demoField}>{label}{type==="area" ? <textarea {...common} rows={4} maxLength={1600}/> :
      <input {...common} type={type} maxLength={max}/>}</label>;
  }
  const faq=d.faqItems.map(({question,answer})=>({question,answer}));
  const events=d.timelineEvents.map(({title,time})=>({title,time}));
  return <aside className={s.panel} aria-label="Содержание демо">
    <fieldset className={s.demoFields} disabled={busy}>
      <strong>Демо · {blocks[block]}</strong>
      {block==="HERO" && <>
        {count>0 && picture("Обложка",d.coverPhoto,photo=>edit({photo}))}
        {designPreset(d.photoComposer?.edition).coverLimit>1 ? d.stripPhotos?.slice(0,Math.max(0,count-1)).map((url,i)=>
          <div key={i}>{picture("Кадр "+(i+2),url,next=>edit({frames:d.stripPhotos?.map((v,j)=>j===i ? next : v)}))}</div>)
          : count>0 && <>
            {picture("На компьютере",d.heroImageDesktop,desktop=>edit({desktop}))}
            {demo.desktop && <button onClick={()=>edit({desktop:d.coverPhoto ?? undefined})}>Как на телефоне</button>}
          </>}
        {d.photoComposer?.edition==="VOW" && count===3 && <>
          {field("Слова невесты","brideLine",d.photoComposer.vowLines?.[0],"text",vowLineLimit)}
          {field("Слова жениха","groomLine",d.photoComposer.vowLines?.[1],"text",vowLineLimit)}
        </>}
      </>}
      {(block==="HERO" || block==="FOOTER") && <>
        {field("Первое имя","first",d.partnerOneName,"text",32)}
        {field("Второе имя","second",d.partnerTwoName,"text",32)}
      </>}
      {(block==="HERO" || block==="CALENDAR" || block==="COUNTDOWN") && <>
        {field("Дата","date",d.weddingDate,"date")}
        {field("Начало","time",d.ceremonyTime,"time")}
      </>}
      {block==="WELCOME" && <>
        {field("Обращение","greeting",d.blockHeadings?.WELCOME ?? "Дорогие Анна и Илья!")}
        {field("Приглашение","message",d.invitationText,"area")}
      </>}
      {block==="GALLERY" && <>
        {field("Наша история","story",d.storyText,"area")}
        {photos("gallery",d.galleryPhotos,20)}
      </>}
      {block==="MAP" && <>
        {picture("Площадка",d.venuePhoto,venue=>edit({venue}))}
        {field("Название","name",d.venueName)}
        {field("Адрес","address",d.venueAddress,"text",260)}
      </>}
      {block==="TRANSFER" && <>
        {field("Откуда","from",d.transferMeetingPoint,"text",260)}
        {field("Отправление","transfer",d.transferTime,"time")}
        {field("Подробности","details",d.transferDescription,"area")}
      </>}
      {block==="DRESS_CODE" && photos("looks",d.dressMoodboard,8)}
      {block==="WISHLIST" && field("Пожелания","wishes",d.wishlistText,"area")}
      {block==="COORDINATOR" && <>
        {picture("Портрет",d.coordinatorPhoto,portrait=>edit({portrait}))}
        {field("Координатор","coordinator",d.coordinatorName)}
      </>}
      {block==="POST_WEDDING" && <>
        {picture("После свадьбы",d.postWeddingHeroImage,wedding=>edit({wedding}))}
        {field("Благодарность","thanks",d.postWeddingThankYouText,"area")}
      </>}
      {block==="TIMELINE" && events.map((row,i)=><div className={s.demoField} key={i}>
        Событие {i+1}
        <input aria-label="Время" type="time" value={row.time} onChange={e=>edit({events:events.map((r,j)=>i===j ? {...r,time:e.target.value} : r)})}/>
        <input aria-label="Событие" maxLength={120} value={row.title} onChange={e=>edit({events:events.map((r,j)=>i===j ? {...r,title:e.target.value} : r)})}/>
      </div>)}
      {block==="FAQ" && faq.map((row,i)=><div className={s.demoField} key={i}>
        Вопрос {i+1}
        <input aria-label="Вопрос" maxLength={120} value={row.question} onChange={e=>edit({faq:faq.map((r,j)=>i===j ? {...r,question:e.target.value} : r)})}/>
        <textarea aria-label="Ответ" rows={3} maxLength={1600} value={row.answer} onChange={e=>edit({faq:faq.map((r,j)=>i===j ? {...r,answer:e.target.value} : r)})}/>
      </div>)}
      {block==="RSVP" && <p>Анкета служит примером. Ответы в демо не отправляются.</p>}
      <p>Используйте только публичные снимки. Файлы доступны по ссылке сразу, на сайте изменения появятся после публикации демо.</p>
      <a href={"/demo/"+slug+(block==="POST_WEDDING" ? "/after-wedding" : "")} target="_blank" rel="noopener">Открыть на сайте ↗</a>
      <button onClick={()=>{if(window.confirm("Вернуть все поля и фото демо к исходным?")) change({});}}>Сбросить демо</button>
    </fieldset>
  </aside>;
}
