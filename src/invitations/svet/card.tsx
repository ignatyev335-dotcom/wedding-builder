import s from "./svet.module.css";

export function SvetCard({first,second,photo}:{first:string;second:string;photo?:string|null}) {
  const scale = Math.min(1, 8 / Math.max(1, first.length, second.length));
  return <span className={s.card} data-invitation-cover="svet" data-photo={photo ? true : undefined}>
    {photo && <span className={s.thumb} style={{backgroundImage:"url("+JSON.stringify(photo)+")"}}/>}
    <span className={s.cardCopy}>
      <span>Приглашение на свадьбу</span>
      <span style={{fontSize:scale+"em"}}>{first}{first && second && <i>и</i>}{second}</span>
    </span>
  </span>;
}
