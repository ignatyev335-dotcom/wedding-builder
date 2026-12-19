import s from "./card.module.css";

export function FlashCard({first,second,photo}:{first:string;second:string;photo?:string|null}) {
  const size=Math.min(1,8/Math.max(1,first.length,second.length));
  return <span data-invitation-cover="flash" className={s.card}>
    <span className={s.photo} style={{backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}/>
    <span className={s.lip}/>
    <span className={s.names}><span style={{fontSize:size+"em"}}>
      {first && <span>{first}</span>}{first && second && <i>и</i>}{second && <span>{second}</span>}
    </span></span>
  </span>;
}
