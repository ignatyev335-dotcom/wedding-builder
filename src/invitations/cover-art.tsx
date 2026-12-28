import Image from "next/image";
import { GardenEdge } from "@/invitations/hydrangea/card";
import { LemonEdge } from "@/invitations/limonaia/card";
import { MeadowEdge } from "@/invitations/meadow/card";
import type { CoverDevice, CoverEdition } from "@/invitations/cover-frame";

export function CoverArt({ edition, device, pier }: { edition: CoverEdition; device: CoverDevice; pier?: boolean }) {
  return <>
  {edition === "PARTY" && <span aria-hidden="true" style={{
    position:"absolute",bottom:"-8%",right:"-5%",width:"27%",aspectRatio:"1",pointerEvents:"none",
    background:"url(/invitations/party/heart.webp) center/contain no-repeat",transform:"rotate(12deg)",
    mask:"url(/invitations/party/heart.svg) center 46%/81% no-repeat",
  }}/>}
  {edition === "LILAC" && <span aria-hidden="true" style={{
    position:"absolute",pointerEvents:"none",width:"100%",left:0,bottom:0,height:"19.2%",overflow:"hidden",
  }}><Image alt="" src="/invitations/lilac/veil.webp" width={1024} height={970} unoptimized draggable={false}
    style={{width:"100%",height:"auto",mask:"url(/invitations/lilac/veil-mask.svg) center/100% 100% no-repeat"}}/></span>}
  {edition === "SVET" && <span aria-hidden="true" style={{
    position:"absolute",inset:device==="mobile"?"4.84% 0 0":"0 0 0 17.43%",pointerEvents:"none",background:device==="mobile"
      ? "url(/invitations/svet/organza.webp) center top / 100% auto no-repeat"
      : "url(/invitations/svet/organza-wide.webp) left bottom / auto 100% no-repeat",
  }}/>}
  {edition === "HYDRANGEA" && <GardenEdge device={device}/>}
  {edition === "RIVIERA" && <span aria-hidden="true" data-arch-window="" style={{
    position:"absolute",inset:0,pointerEvents:"none",borderRadius:"inherit",boxShadow:"inset 0 0 0 3px #bb843d",
  }}/>}
  {edition==="SWEET" && <span data-cake-window="" aria-hidden="true" style={{
    position:"absolute",width:device==="mobile"?"28%":"31%",aspectRatio:"1",pointerEvents:"none",
    ...(device==="mobile"?{top:"82%",right:"1%"}:{bottom:"1%",left:"-17.24%"}),
    transform:"rotate(12deg)",background:"url(/invitations/sweet/cake.webp) center/contain no-repeat",
  }}/>}
  {edition==="PAPER" && <Image alt="" src="/invitations/paper/arch.webp" fill unoptimized draggable={false} style={{pointerEvents:"none"}}/>}
  {edition === "LIMONAIA" && <LemonEdge desktop={device==="desktop"}/>}
  {edition === "MEADOW" && <>
    <MeadowEdge desktop={device==="desktop"}/>
    {device==="mobile" ? <Image alt="" src="/invitations/meadow/poppy.webp" width={587} height={624}
      unoptimized draggable={false} style={{position:"absolute",top:"85.345%",left:"-5%",width:"33%",height:"auto",transform:"rotate(-20deg)"}}/>
      : <Image alt="" src="/invitations/meadow/grass.webp" width={1747} height={230}
        unoptimized draggable={false} style={{position:"absolute",bottom:"-2%",right:"-3.45%",width:"179.31%",maxWidth:"none",height:"24%"}}/>}
  </>}
  {edition === "IRIS" && <Image alt="" src="/invitations/iris/lip.webp" width={1536} height={1536}
    unoptimized draggable={false} style={{position:"absolute",pointerEvents:"none",height:"auto",maxWidth:"none",
      top:"83%",transform:"skewY(-7deg)",transformOrigin:"top left",left:device==="mobile"?0:"-3%",width:device==="mobile"?"100%":"103%"}}/>}
  {edition === "ORANGERIE" && device === "mobile" && <Image alt="" src="/invitations/orangerie/rim.webp" width={1531} height={668}
    unoptimized draggable={false} style={{position:"absolute",top:"53.448%",left:"-5%",width:"110%",height:"50.862%",maxWidth:"none",pointerEvents:"none"}}/>}
  {edition === "SEA" && pier && <span data-sea-edge="" aria-hidden="true" style={{
    position:"absolute",inset:device==="mobile"?"69% 0 0":"0 0 0 -13%",pointerEvents:"none",background:device==="mobile"
      ? "url(/invitations/sea/pier/canvas.webp) center top / 100% auto no-repeat"
      : "url(/invitations/sea/pier/luff.webp) left top / auto 100% no-repeat",
  }}/>}
  {edition === "SEA" && !pier && device === "mobile" && <Image data-sea-edge="" alt="" src="/invitations/sea/sail.webp" width={1254} height={1254}
    unoptimized loading="eager" draggable={false} style={{position:"absolute",top:"67.742%",left:"-2%",width:"104%",maxWidth:"none",height:"auto",pointerEvents:"none"}}/>}
  {edition === "GARDEN" && device === "mobile" && <Image data-garden-edge="" alt="" src="/invitations/garden/edge.webp" width={1774} height={887}
    unoptimized loading="eager" draggable={false} style={{position:"absolute",bottom:0,left:0,width:"100%",height:"auto"}}/>}
  </>;
}
