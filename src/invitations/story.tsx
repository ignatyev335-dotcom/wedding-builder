export function Story({text,layer}:{text?:string;layer?:React.HTMLAttributes<HTMLParagraphElement>}) {
  if (!text?.trim()) return null;
  return <p data-story="" {...layer} style={{...layer?.style,
    whiteSpace:"pre-line", overflowWrap:"anywhere", textWrap:"pretty", textAlign:text.length>220?"left":undefined,
    maxWidth:"46ch", margin:"1em auto", paddingInline:"5%", lineHeight:1.5,
  }}>{text.trim()}</p>;
}
