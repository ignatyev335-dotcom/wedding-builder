import s from "./card.module.css";

export function SeaCard({first,second,photo,wide=false}:{
  first:string;second:string;photo?:string|null;wide?:boolean;
}) {
  const size=Math.min(15,122/Math.max(1,first.length+second.length+2));
  return <span data-invitation-cover="sea" className={s.card} data-wide={wide||undefined}>
    <span className={s.portrait} style={{backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}/>
    <span className={s.sail}/>
    <span className={s.names} style={{fontSize:size+"cqi"}}>{first} и {second}</span>
  </span>;
}
