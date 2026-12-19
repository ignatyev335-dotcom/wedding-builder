import s from "./card.module.css";

export function LemonEdge({desktop=false}:{desktop?:boolean}) {
  return <span data-lemon-edge="" data-wide={desktop||undefined} aria-hidden="true" className={s.edge}/>;
}

export function LemonCard({first,second,photo}:{first:string;second:string;photo?:string|null}) {
  const size=Math.min(11,104/Math.max(1,first.length,second.length));
  return <span className={s.card} data-invitation-cover="limonaia">
    <span className={s.picture} style={{backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}><LemonEdge/></span>
    <span className={s.names} style={{fontSize:size+"cqmin"}}>
      <span>{first}</span>{first && second && <i>и</i>}<span>{second}</span>
    </span>
  </span>;
}
