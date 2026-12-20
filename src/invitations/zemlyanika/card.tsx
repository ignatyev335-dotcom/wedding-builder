import s from "./card.module.css";

export function SummerCard({first,second,photo}:{first:string;second:string;photo?:string|null}) {
  const scale=Math.min(1,7/Math.max(1,first.length,second.length));
  return <span data-invitation-cover="zemlyanika" className={s.card}>
    <span className={s.paper}>
      {photo && <span className={s.oval} style={{backgroundImage:"url("+JSON.stringify(photo)+")"}}/>}
      <span className={s.names}><span style={{fontSize:scale+"em"}}>
        {first && <span>{first}</span>}{first && second && <i>и</i>}{second && <span>{second}</span>}
      </span></span>
    </span>
  </span>;
}
