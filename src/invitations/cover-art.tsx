import Image from "next/image";
import flash from "./flash/edge.module.css";
import iris from "./iris/iris.module.css";
import scarf from "./scarf/scarf.module.css";
import pierArt from "./sea/pier.module.css";
import { GardenEdge } from "@/invitations/hydrangea/card";
import { RecordCrop, RecordDisc, RiverEdge, RiverShade } from "@/invitations/keepsakes/cover";
import { CakeDecoration, SatinCrop } from "@/invitations/sweet/card";
import { LemonEdge } from "@/invitations/limonaia/card";
import { MeadowEdge } from "@/invitations/meadow/card";
import type { CoverDevice, CoverEdition } from "@/invitations/cover-frame";

type Props = { edition: CoverEdition; device: CoverDevice; pier?: boolean; lab?: boolean; children: React.ReactNode };

export function cropPaper(edition: CoverEdition, pier?: boolean) {
  if (edition === "SEA" && pier) return "#fdf6e8";
  switch (edition) {
    case "RECORD": return "#cfe4fc";
    case "SWEET": return "#f6e8d8 url(/invitations/sweet/damask.webp) center/cover";
    case "IRIS": return "#faf5e8";
    case "SCARF": return "#fff1df";
  }
}

// Clip the frame, never the translated and zoomed image inside it.
export function CoverArt({ edition, device, pier, lab, children }: Props) {
  const desktop = device === "desktop";
  if (edition === "SEA" && pier) return desktop ? <>
    <span className={pierArt.guideFilm}>{children}</span>
    <Image alt="" src="/invitations/sea/pier/luff.webp" width={1510} height={2220} unoptimized draggable={false}
      data-device={device} className={pierArt.luff}/>
    <span className={pierArt.guideShore} aria-hidden="true"/>
  </> : <>
    {children}
    <Image data-sea-edge="" alt="" src="/invitations/sea/pier/canvas.webp" width={1980} height={1300}
      unoptimized draggable={false} className={pierArt.canvas}/>
  </>;
  if (edition === "SWEET") return <>
    <SatinCrop device={device}>{children}</SatinCrop>
    <CakeDecoration device={device}/>
  </>;
  if (edition === "RECORD") return <>
    <RecordCrop device={device}>{children}</RecordCrop>
    <RecordDisc device={device}/>
  </>;
  if (edition === "VOLGA") return <>{children}{desktop ? <RiverShade/> : <RiverEdge/>}</>;
  if (edition === "IRIS") return <>
    <span className={iris.couple} data-device={device}>{children}</span>
    <Image alt="" src="/invitations/iris/lip.webp" width={1536} height={1536} unoptimized draggable={false}
      className={iris.lip} data-device={device}/>
  </>;
  return <>
  {edition === "SCARF" && desktop ? <span className={scarf.crop}>{children}</span> : children}
  {edition === "FLASH" && lab && <span aria-hidden="true" data-device={device} className={flash.edge}/>}
  {edition === "SCARF" && <span aria-hidden="true" style={{
    position:"absolute",pointerEvents:"none",width:desktop?"166.667%":"100%",right:0,top:desktop?0:"80%",
    aspectRatio:desktop?"3/2":"1122/1402",background:desktop
      ? "url(/invitations/scarf/panel.webp) center/contain no-repeat"
      : "url(/invitations/scarf/shawl.webp) center/contain no-repeat",
  }}/>}
  {edition === "PARTY" && <span aria-hidden="true" style={{
    position:"absolute",bottom:"-8%",right:"-5%",width:"27%",aspectRatio:"1",pointerEvents:"none",
    background:"url(/invitations/party/heart.webp) center/contain no-repeat",transform:"rotate(12deg)",
    mask:"url(/invitations/party/heart.svg) center 46%/81% no-repeat",
  }}/>}
  {edition === "LILAC" && <>
    <span aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",
      background:(desktop?"linear-gradient(90deg,transparent 90%,#f8efe4),":"")+"linear-gradient(transparent 88%,#f8efe4)"}}/>
    <span aria-hidden="true" style={{
      position:"absolute",pointerEvents:"none",width:"100%",left:0,bottom:0,height:"22.4%",overflow:"hidden",
    }}><Image alt="" src="/invitations/lilac/veil.webp" width={1024} height={970} unoptimized draggable={false}
      style={{width:"100%",height:"auto",mask:"url(/invitations/lilac/veil-mask.svg) center/100% 100% no-repeat"}}/></span>
  </>}
  {edition === "SVET" && <>
    {desktop && <span aria-hidden="true" style={{
      position:"absolute",inset:0,pointerEvents:"none",
      background:"linear-gradient(90deg,transparent 91%,#f7efe7),linear-gradient(transparent 91%,#f7efe7)",
    }}/>}
    <span aria-hidden="true" style={{
      position:"absolute",inset:desktop?"0 0 0 17.43%":"4.84% 0 0",pointerEvents:"none",
      maskImage:desktop ? "linear-gradient(90deg,transparent,black 25%)" : undefined,
      background:desktop
        ? "linear-gradient(transparent 90%,#f7efe7),url(/invitations/svet/organza-wide.webp) left bottom / auto 100% no-repeat"
        : "url(/invitations/svet/organza.webp) center top / 100% auto no-repeat",
    }}/>
  </>}
  {edition === "HYDRANGEA" && <GardenEdge device={device}/>}
  {edition === "RIVIERA" && <span aria-hidden="true" data-arch-window="" style={{
    position:"absolute",inset:0,pointerEvents:"none",borderRadius:"inherit",boxShadow:"inset 0 0 0 3px #bb843d",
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
  {edition === "ORANGERIE" && device === "mobile" && <Image alt="" src="/invitations/orangerie/rim.webp" width={1531} height={668}
    unoptimized draggable={false} style={{position:"absolute",top:"53.448%",left:"-5%",width:"110%",height:"50.862%",maxWidth:"none",pointerEvents:"none"}}/>}
  {edition === "SEA" && !pier && device === "mobile" && <Image data-sea-edge="" alt="" src="/invitations/sea/sail.webp" width={1254} height={1254}
    unoptimized loading="eager" draggable={false} style={{position:"absolute",top:"67.742%",left:"-2%",width:"104%",maxWidth:"none",height:"auto",pointerEvents:"none"}}/>}
  {edition === "GARDEN" && device === "mobile" && <Image data-garden-edge="" alt="" src="/invitations/garden/edge.webp" width={1774} height={887}
    unoptimized loading="eager" draggable={false} style={{position:"absolute",bottom:0,left:0,width:"100%",height:"auto"}}/>}
  </>;
}
