import type { EventIconCode } from "@/entities/wedding/model";

const illustrations: Record<Exclude<EventIconCode,"none">, number> = {
  welcome:0, vows:1, dinner:2, dance:3, cake:4, photo:5, travel:6, flowers:7,
  party:8, heart:9, neutral:10,
};

export function EventDrawing({icon,size,className}:{icon:EventIconCode;size?:number;className?:string}) {
  if (icon==="none") return null;
  const cell = illustrations[icon];
  const backgroundPosition = (cell%4)*100/3+"% "+Math.floor(cell/4)*50+"%";
  return <i className={className} aria-hidden="true" style={{
    display:"inline-block",width:size,height:size,backgroundPosition,backgroundRepeat:"no-repeat",
    backgroundImage:"url(/invitations/zemlyanika/events.webp)",backgroundSize:"400% 300%",
  }}/>;
}
