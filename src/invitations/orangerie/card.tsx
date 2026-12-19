import s from "./card.module.css";

export function OrangerieCard({first,second,photo,wide}:{
  first:string;second:string;photo?:string|null;wide?:boolean;
}) {
  const size=Math.min(1,9/Math.max(first.length,second.length,1));
  return <span data-invitation-cover="orangerie" className={s.card} data-wide={wide||undefined}>
    <span className={s.portrait} style={{backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}/>
    <span className={s.glass}/>
    <span className={s.names}><span style={{fontSize:size+"em"}}>
      {first && <span>{first}</span>}{first && second && <i>и</i>}{second && <span>{second}</span>}
    </span></span>
  </span>;
}
