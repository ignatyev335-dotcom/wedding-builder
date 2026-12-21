import s from "./wind.module.css";

export function WindCard({first,second,photo}:{first:string;second:string;photo?:string|null}) {
  const scale=Math.min(1,5/Math.max(1,first.length,second.length));
  return <span className={s.card} data-invitation-cover="wind" data-photo={photo?true:undefined}>
    {photo&&<span className={s.thumb} style={{backgroundImage:"url("+JSON.stringify(photo)+")"}}/>}
    <span className={s.cardNames}><span style={{fontSize:scale+"em"}}>{first}{first&&second&&<><br/><i>и</i><br/></>}{second}</span></span>
  </span>;
}
