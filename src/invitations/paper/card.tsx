import s from "./paper.module.css";

export function PaperCard({first,second,photo}:{first:string;second:string;photo?:string|null}) {
  const size=Math.min(1,6/Math.max(1,first.length,second.length));
  return <span className={s.card} data-invitation-cover="paper">
    {photo&&<span className={s.arch} style={{backgroundImage:"url("+JSON.stringify(photo)+")"}}/>}
    <span className={s.cardNames}><span style={{fontSize:size+"em"}}>{first}{first&&second&&<><br/>и </>}{second}</span></span>
  </span>;
}
