"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { blankDraft, saveHandoff } from "@/app/create/draft";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { creationSeed } from "./try-on";
import s from "./cover-trial.module.css";

const fonts = [
  ["CORMORANT", "Cormorant"],
  ["MARCK", "Marck Script"],
  ["MONTSERRAT", "Montserrat"],
  ["ORANIENBAUM", "Oranienbaum"],
] as const;
const placements = [["BOTTOM", "На фото"], ["BELOW", "Под фото"]] as const;
// This rectangle describes the faces in the public “Жемчужные клятвы” example, never a user's photo.
const portrait = { x: .14, y: .09, width: .68, height: .42 };
const subscribe = () => () => {};

type Props = { theme: EditorialTheme; photo: string | null; first: string; second: string; date: string };

export function CoverTrial({ theme, photo, first, second, date }: Props) {
  const router = useRouter();
  const [one, setOne] = useState("");
  const [two, setTwo] = useState("");
  const [day, setDay] = useState("");
  const [font, setFont] = useState<typeof fonts[number][0]>("CORMORANT");
  const [layout, setLayout] = useState<typeof placements[number][0]>("BOTTOM");
  const [blocked, setBlocked] = useState(false);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const seed = creationSeed(one, two, day);
  const ownNames = Boolean(seed.partnerOne || seed.partnerTwo);
  const url = "/create?theme=" + theme.slug;

  function proceed() {
    if (!ownNames && !day) {
      router.push(url);
      return;
    }
    try {
      // Only a deliberate click carries the couple's own fields to the next page.
      // No stock content, terms acceptance, API submission or personal data in the URL.
      saveHandoff(window.sessionStorage, {
        ...blankDraft(theme.slug),
        partnerOneName: seed.partnerOne, partnerTwoName: seed.partnerTwo, weddingDate: seed.date,
      }, false);
    } catch {
      setBlocked(true);
      return;
    }
    router.push(url + "&resume=1");
  }

  return (
    <section className={s.trial} id="how" aria-labelledby="trial-title" data-product-section="how">
      <div className={s.intro}>
        <h2 id="trial-title">Ваши имена на обложке</h2>
        <p>Примерьте шрифт и выберите, где разместить имена. В редакторе можно добавить разные снимки для телефона и компьютера и отметить лица, чтобы текст их не закрыл.</p>
      </div>
      <figure className={s.print}>
        <div className={s.cover}>
          <InvitationCover compact theme={theme.code}
            partnerOneName={ownNames ? seed.partnerOne : first}
            partnerTwoName={ownNames ? seed.partnerTwo : second}
            weddingDate={day || (ownNames ? "" : date)} photo={photo}
            coverFocusDesktop={portrait} coverFont={font} coverLayout={layout} />
        </div>
        <figcaption>
          <Link href={"/demo/" + theme.slug} prefetch={false}>
            Пример «{theme.name}» <ArrowUpRight size={15} aria-hidden />
          </Link>
        </figcaption>
      </figure>
      <fieldset className={s.controls} disabled={!ready}>
        <legend className={s.hidden}>Примерка обложки</legend>
        <div className={s.personal}>
          <label>Первое имя
            <input autoComplete="off" maxLength={60} value={one} placeholder={first}
              onChange={(e) => setOne(e.currentTarget.value)} />
          </label>
          <label>Второе имя
            <input autoComplete="off" maxLength={60} value={two} placeholder={second}
              onChange={(e) => setTwo(e.currentTarget.value)} />
          </label>
          <label>Дата свадьбы
            <input type="date" max="9999-12-31" value={day} onChange={(e) => setDay(e.currentTarget.value)} />
          </label>
        </div>
        <div className={s.tuning}>
          <fieldset>
            <legend>Шрифт имён</legend>
            <div className={s.fonts}>
              {fonts.map(([code, title]) => (
                <button key={code} type="button" aria-label={title} title={title} aria-pressed={font === code}
                  onClick={() => setFont(code)} style={getCoverFontStyle(code)}>Аа</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Расположение</legend>
            <div className={s.layouts}>
              {placements.map(([code, title]) => (
                <button key={code} type="button" aria-pressed={layout === code}
                  onClick={() => setLayout(code)}>{title}</button>
              ))}
            </div>
          </fieldset>
        </div>
        <button type="button" className={s.next}
          onClick={(event) => { if (!event.defaultPrevented) proceed(); }}>
          Продолжить с этим шаблоном <ArrowRight size={17} aria-hidden />
        </button>
        {blocked
          ? <p className={s.hint} role="alert">Браузер не разрешил перенести данные. <a href={url}>Заполнить заново</a></p>
          : <p className={s.hint}>Перенесём только ваши имена и дату. Шрифт и положение текста вы выберете в редакторе.</p>}
      </fieldset>
    </section>
  );
}
