import Image from "next/image";

export function Embroidery({kind}:{kind:string}) {
  return <Image src={"/vowly/firebird/"+kind+".webp"} alt="" width={148} height={148} unoptimized/>;
}

export function Moment({title}:{title:string}) {
  const match = /кольц|церемон|клятв|регистрац|rings|ceremony|仪式/i.test(title) ? "vows"
    : /танц|танец|дискотек|dance|舞/i.test(title) ? "waltz"
    : /торт|cake|蛋糕/i.test(title) ? "cake"
    : /ужин|стол|банкет|пир|dinner|宴/i.test(title) ? "loaf"
    : /сбор|привет|встреч|бокал|welcome|迎/i.test(title) ? "gate"
    : /трансфер|отъезд|автобус|transfer|bus|交通/i.test(title) ? "coach" : "star";
  return <Embroidery kind={match}/>;
}

export function Vine() {
  return <svg viewBox="0 0 220 32" width="220" height="32" fill="currentColor" aria-hidden="true">
    {[false,true].map(flip=><g key={String(flip)} transform={flip ? "translate(220 0) scale(-1 1)" : undefined}>
      <path d="M1 18Q38 5 63 17T99 16M50 12C38 -5 22 11 34 12M78 21Q73 8 88 8" fill="none" stroke="currentColor"/>
      <path d="M50 14Q72 15 70 3Q59 3 50 14M34 12Q22 12 19 24Q29 24 34 12M69 19Q55 15 52 28Q63 30 69 19M80 14Q94 4 98 11Q92 20 80 14"/>
      <circle cx="42" cy="21" r="3"/><circle cx="87" cy="6" r="2.4"/>
    </g>)}
    <path d="M110 1L113 12L121 16L113 20L110 31L107 20L99 16L107 12Z"/>
  </svg>;
}
