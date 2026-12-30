import { defaultInvitationText } from "@/entities/wedding/invitation-defaults";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import { connection } from "next/server";
import { readWorkshop } from "@/features/admin/server/template-layout";
import { PublicInvitation } from "@/features/constructor/ui/public-invitation";
import { showcase } from "@/features/onboarding/lib/demo-content";
import { designPreset, supportsGuestLetters } from "@/invitations/presets";
import { archivedDesign, editionForSlug, isCanvas } from "@/invitations/registry";
import { isFolkCollectionTheme, isPhotoTheme, type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { DemoNavigation } from "./demo-navigation";

export type DemoOptions = { cover?: string|string[]; audience?: string|string[] };

export async function DemoInvitation({theme,after=false,coverOptions}: {
  theme: EditorialTheme;after?:boolean;coverOptions?:Promise<DemoOptions>;
}) {
  await connection();
  const state = (await readWorkshop(theme.slug).catch(()=>null))?.state;
  const layout = state?.releases[0]?.layout;
  const edition = editionForSlug(theme.slug);
  const preset = designPreset(edition);
  const active = theme.code==="EDITORIAL" && !archivedDesign(theme.slug) && !isCanvas(theme.slug);
  const options = active && !after ? await coverOptions : undefined;
  const cover = (preset.optionalPhoto ? options?.cover : undefined) ?? ((edition === "KISS" || edition === "LAKE" || edition === "BLOOM" || edition === "LUNA") && !after ? "plain" : undefined);
  const letters = active && supportsGuestLetters(edition);
  const storySample = ["VOW","TABLE","WINDOWS","KISS","LAKE","BLOOM","LUNA"].includes(edition);
  const [name,partnerName] = edition === "BLOOM" || edition === "LUNA" ? ["Лена","Артём"]
    : edition === "LAKE" ? ["Лена","Костя"]
    : edition === "KISS" ? ["Аня","Ваня"]
    : edition === "WINDOWS" ? ["Даша","Миша"]
    : edition === "TABLE" ? ["Анна","Михаил"]
    : edition === "VOW" || edition === "PARTY" ? ["Аня","Лёша"] : ["Анна","Илья"];
  const shared = letters && options?.audience === "shared";
  const demo = state?.demo;
  const data = showcase(theme,(cover==="plain" || cover==="photo")
    ? {...demo,count:cover==="plain" ? 0 : preset.coverLimit} : demo,after);
  // The example uses fictitious data only. Real guests never choose an identity in the URL.
  const exampleLetter = demo?.message ?? "Мы женимся! Когда мы стали думать, с кем хотим это отпраздновать, вы двое были в списке с первой минуты. Очень ждём вас обоих!";
  if (letters && !after) {
    if (storySample && data.photoComposer) data.photoComposer.vowStoryIntro = true;
    data.invitationText = defaultInvitationText;
    if (shared) data.blockHeadings = {...data.blockHeadings, WELCOME:"Дорогие гости!"};
  }
  if (theme.slug==="eshche-kadr") data.templateLayout=layout;
  else if (layout) data.templateLayouts = {[edition]:layout};
  return <>
    {(coverOptions || after) && <DemoNavigation>
      <header className={isFolkCollectionTheme(theme.code) ? `${styles.bar} ${styles.folkBar}` : styles.bar} style={{ "--demo-ink": theme.color } as CSSProperties}>
        <Link href="/#templates" className={styles.back}><ArrowLeft size={16} aria-hidden="true" /> На главную</Link>
        <span className={styles.note}>Пример · {theme.name} · {after ? "После свадьбы" : theme.code === "WHISPER" || preset.optionalPhoto ? "С фото или без" : isPhotoTheme(theme.code) ? "С вашим фото" : "Без портрета"}</span>
        <a href={`/create?theme=${theme.slug}`} className={styles.use}>
          Создать своё <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </header>
      {theme.code === "WHISPER" && <nav className={styles.whisperChoices} aria-label="Обложки Минимализм">
        <Link href="/demo/minimal-whisper/plain">Без фото</Link>
        <Link aria-current="page" href="/demo/minimal-whisper">Большое фото</Link>
        <Link href="/demo/minimal-whisper/frame">Фото в арке</Link>
      </nav>}
      {active && <nav className={styles.whisperChoices} aria-label="Варианты приглашения">
        {preset.optionalPhoto ? <>
          <Link aria-current={!after && data.coverPhoto ? "page" : undefined} href={`/demo/${theme.slug}?cover=photo${shared ? "&audience=shared" : ""}`}>С фото</Link>
          <Link aria-current={!after && !data.coverPhoto ? "page" : undefined} href={`/demo/${theme.slug}?cover=plain${shared ? "&audience=shared" : ""}`}>Без фото</Link>
        </> : <Link aria-current={after ? undefined : "page"} href={`/demo/${theme.slug}`}>Приглашение</Link>}
        <Link aria-current={after ? "page" : undefined} href={`/demo/${theme.slug}/after-wedding`}>После свадьбы</Link>
      </nav>}
    </DemoNavigation>}
    <PublicInvitation initialData={data} personalizedGuest={!shared && !after && (active || theme.slug==="limoni-amalfi") ? {
      ...(letters && {personalLetter:exampleLetter}),
      id:"demo-couple", name, partnerName, isCouple:true,
      salutation:state?.demo?.greeting ?? (edition === "PARTY" || storySample ? data.blockHeadings?.WELCOME : undefined)
        ?? ("Дорогие " + name + " и " + partnerName + "!"), status:"PENDING", magicToken:"",
    } : null} />
  </>;
}
