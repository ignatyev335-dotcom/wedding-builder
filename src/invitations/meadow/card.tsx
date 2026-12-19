import s from "./card.module.css";

export function MeadowEdge({desktop=false}:{desktop?:boolean}) {
  return <span aria-hidden="true" data-meadow-edge="" className={s.edge} data-desktop={desktop||undefined}/>;
}

export function MeadowCard({first,second,photo}:{first:string;second:string;photo?:string|null}) {
  const size=Math.min(13,135/(first.length+second.length+2));
  return <span data-invitation-cover="meadow" className={s.card}>
    <span className={s.picture} style={{backgroundImage:photo?"url("+JSON.stringify(photo)+")":undefined}}>
      <MeadowEdge/>
    </span>
    <span className={s.names} style={{fontSize:size+"cqi"}}>{first} и {second}</span>
  </span>;
}
