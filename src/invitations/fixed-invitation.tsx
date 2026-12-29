import type { ReactNode } from "react";
import { archivedPresentation, type StudioPresentation } from "./contract";
import { isCanvas } from "./registry";
import type { CoverEdition } from "./cover-frame";
import { Duet } from "./duet/invitation";
import { IllustratedInvitation } from "@/invitations/illustrated-invitation";
import uzor from "@/invitations/uzor/uzor.module.css";
import { OperaInvitation } from "@/invitations/opera/invitation";
import { GardenInvitation } from "@/invitations/garden/invitation";
import { LunaInvitation } from "@/invitations/luna/invitation";
import { BloomInvitation } from "@/invitations/bloom/invitation";
import { LakeInvitation } from "@/invitations/lake/invitation";
import { KissInvitation } from "@/invitations/kiss/invitation";
import { WindowsInvitation } from "@/invitations/windows/invitation";
import { TableInvitation } from "@/invitations/table/invitation";
import { VowInvitation } from "@/invitations/vow/invitation";
import { KadrInvitation } from "@/invitations/kadr/invitation";
import { BlueInvitation } from "@/invitations/blue/invitation";
import { HydrangeaInvitation } from "@/invitations/hydrangea/invitation";
import { TeremInvitation } from "@/invitations/terem/invitation";
import { ScarfInvitation } from "@/invitations/scarf/invitation";
import { EmbossInvitation } from "@/invitations/emboss/invitation";
import { PartyInvitation } from "@/invitations/party/invitation";
import { LilacInvitation } from "@/invitations/lilac/invitation";
import { RivieraInvitation } from "@/invitations/riviera/invitation";
import { SweetInvitation } from "@/invitations/sweet/invitation";
import { VinylInvitation } from "@/invitations/vinyl/invitation";
import { SvetInvitation } from "@/invitations/svet/invitation";
import { WindInvitation } from "@/invitations/wind/invitation";
import { PaperInvitation } from "@/invitations/paper/invitation";
import { Zemlyanika } from "@/invitations/zemlyanika/invitation";
import { FlashInvitation } from "@/invitations/flash/invitation";
import { LabInvitation } from "@/invitations/flash/lab";
import { IrisInvitation } from "@/invitations/iris/invitation";
import { OrangerieInvitation } from "@/invitations/orangerie/invitation";
import { SeaInvitation } from "@/invitations/sea/invitation";
import { PierInvitation } from "@/invitations/sea/pier";
import { AmalfiInvitation } from "@/invitations/amalfi/invitation";
import { LimonaiaInvitation } from "@/invitations/limonaia/invitation";
import { MeadowInvitation } from "@/invitations/meadow/invitation";
import { FieldsInvitation } from "@/invitations/fields/invitation";
import { KeepsakeInvitation } from "./keepsakes/invitation";
import { MinimalCover } from "@/invitations/duet/minimal";

type FixedEdition = Exclude<CoverEdition, undefined | "DUET">;
type Options = {
  edition: FixedEdition;
  props: StudioPresentation & {choose?: () => void};
  album: ReactNode;
  stripLayout?: StudioPresentation["layout"] | null;
  coverPhoto?: string | null;
  thanksPhoto?: string | null;
  gallery: string[];
  after: boolean;
  onPhoto?: boolean;
  onPhone?: boolean;
};

export function FixedInvitation({edition, props, album, stripLayout, coverPhoto, thanksPhoto,
  gallery, after, onPhoto, onPhone}: Options) {
  function exampleAlbum(first?: string | null) {
    return props.demo && after && props.invitation.portrait && !props.invitation.thanks?.url
      ? [...new Set([first, ...gallery])].filter((src): src is string => !!src && src !== props.invitation.portrait?.url) : undefined;
  }
  if (edition === "MINIMAL" || isCanvas(edition)) return <Duet {...props} finish="MINIMAL" exampleAlbum={edition==="MINIMAL" ? exampleAlbum(thanksPhoto) : undefined}
    palette={{}} ornament={()=>null} calendar={null} clock={null} album={album}
    cover={<>
      <MinimalCover data={props.invitation} layout={props.layout}/>
      {props.choose && <button type="button" onClick={props.choose}>Выбрать фото</button>}
    </>}/>;
  switch (edition) {
    case "RECORD": case "VOLGA": return <KeepsakeInvitation {...props}
      theme={edition==="RECORD"?"record":"volga"} exampleAlbum={exampleAlbum(coverPhoto)}/>;
    case "GARDEN": return <GardenInvitation {...archivedPresentation(props)}/>;
    case "LIMONAIA": return <LimonaiaInvitation {...archivedPresentation(props)}/>;
    case "MEADOW": return <MeadowInvitation {...archivedPresentation(props)}/>;
    case "LUNA": return <LunaInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "BLOOM": return <BloomInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "LAKE": return <LakeInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "KISS": return <KissInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "WINDOWS": return <WindowsInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "TABLE": return <TableInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "VOW": return <VowInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "KADR": return <KadrInvitation {...props} layout={stripLayout ?? undefined} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "HYDRANGEA": return <HydrangeaInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "TEREM": return <TeremInvitation {...props} exampleAlbum={exampleAlbum(coverPhoto)}/>;
    case "SCARF": return <ScarfInvitation {...props} exampleAlbum={exampleAlbum(coverPhoto)}/>;
    case "EMBOSS": return <EmbossInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "PARTY": return <PartyInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "LILAC": return <LilacInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "BLUE": return <BlueInvitation {...archivedPresentation(props)} onPhoto={onPhoto} onPhone={onPhone}
      exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "RIVIERA": return <RivieraInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "SWEET": return <SweetInvitation {...props} exampleAlbum={exampleAlbum(coverPhoto)}/>;
    case "VINYL": return <VinylInvitation {...archivedPresentation(props)} exampleAlbum={exampleAlbum(coverPhoto)}/>;
    case "SVET": return <SvetInvitation {...props} exampleAlbum={exampleAlbum(coverPhoto)}/>;
    case "WIND": return <WindInvitation {...archivedPresentation(props)}/>;
    case "PAPER": return <PaperInvitation {...archivedPresentation(props)}/>;
    case "ZEMLYANIKA": return <Zemlyanika {...props}/>;
    case "FLASH": return props.invitation.flashEdition==="LAB"
      ? <LabInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>
      : <FlashInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "IRIS": return <IrisInvitation {...props} exampleAlbum={exampleAlbum(coverPhoto)}/>;
    case "ORANGERIE": return <OrangerieInvitation {...archivedPresentation(props)} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    case "SEA": return props.invitation.seaEdition==="PIER"
      ? <PierInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>
      : <SeaInvitation {...props} exampleAlbum={exampleAlbum(thanksPhoto)}/>;
    // Original artwork belongs to the saved edition, not the current catalogue alias.
    case "UZOR":
    case "UZOR7": return <IllustratedInvitation {...archivedPresentation(props)} s={uzor} edition="uzor" layered={edition === "UZOR7"}/>;
    case "OPERA": return <OperaInvitation {...archivedPresentation(props)}/>;
    case "AMALFI": return <AmalfiInvitation {...archivedPresentation(props)}/>;
    case "FIELDS": return <FieldsInvitation {...archivedPresentation(props)} album={album}/>;
    default: return edition satisfies never;
  }
}
