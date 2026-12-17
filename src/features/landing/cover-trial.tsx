"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { blankDraft, saveHandoff } from "@/app/create/draft";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import { defaultPhotoComposer, studioPaletteCodes, photoPalettes } from "@/features/constructor/lib/photo-composer";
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
const subscribe = () => () => {};

type Props = { theme: EditorialTheme; photo: string | null; first: string; second: string; date: string; embedded?: boolean };

export function CoverTrial({ theme, photo, first, second, date, embedded }: Props) {
  const router = useRouter();
  const [one, setOne] = useState("");
  const [two, setTwo] = useState("");
  const [day, setDay] = useState("");
  const [font, setFont] = useState<typeof fonts[number][0]>(fonts[0][0]);
  const [palette, setPalette] = useState(defaultPhotoComposer.palette);
  const [blocked, setBlocked] = useState(false);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const seed = creationSeed(one, two, day);
  const ownNames = Boolean(seed.partnerOne || seed.partnerTwo);
  const url = "/create?theme=" + theme.slug;

  function proceed() {
    if (!ownNames && !day && font === fonts[0][0] && palette === defaultPhotoComposer.palette) {
      router.push(url);
      return;
    }
    try {
      // Only a deliberate click carries the couple's own fields and styling to the next page.
      // No stock content, terms acceptance, API submission or personal data in the URL.
      saveHandoff(window.sessionStorage, {
        ...blankDraft(theme.slug),
        partnerOneName: seed.partnerOne, partnerTwoName: seed.partnerTwo, weddingDate: seed.date,
        coverFont: font, photoPalette: palette,
      }, false);
    } catch {
      setBlocked(true);
      return;
    }
    router.push(url + "&resume=1");
  }

  return (
    <section className={s.trial} id={embedded ? undefined : "how"} aria-labelledby="trial-title" data-product-section={embedded ? undefined : "how"}>
      <div className={s.intro}>
        <h2 id="trial-title">Ваши имена на обложке</h2>
        <p>Выберите шрифт и оттенок для всего приглашения. В редакторе добавьте своё фото и перетащите надпись пальцем в любую точку кадра.</p>
      </div>
      <figure className={s.print}>
        <div className={s.cover}>
          <InvitationCover compact theme={theme.code}
            partnerOneName={ownNames ? seed.partnerOne : first}
            partnerTwoName={ownNames ? seed.partnerTwo : second}
            weddingDate={day || (ownNames ? "" : date)} photo={photo}
            coverFont={font} composerDevice="mobile" photoComposer={{ ...defaultPhotoComposer, palette }} />
        </div>
        <figcaption>
          <Link href={"/demo/" + theme.slug} prefetch={false}>
            Пример «{theme.name}» <ArrowUpRight size={15} aria-hidden />
          </Link>
        </figcaption>
      </figure>
      <fieldset className={s.controls} disabled={!ready}>
        <legend className={s.hidden}>Примерка обложки</legend>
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
            <legend>Палитра · {photoPalettes[palette].label}</legend>
            <div className={s.palettes}>
              {studioPaletteCodes.map((code) => {
                const { label, surface, accent } = photoPalettes[code];
                return (
                  <button key={code} type="button" aria-label={label} title={label} aria-pressed={palette === code}
                    onClick={() => setPalette(code)}>
                    <span style={{ background: `linear-gradient(135deg, ${surface} 49%, ${accent} 51%)` }} />
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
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
        <button type="button" className={s.next}
          onClick={(event) => { if (!event.defaultPrevented) proceed(); }}>
          Продолжить с этим шаблоном <ArrowRight size={17} aria-hidden />
        </button>
        {blocked
          ? <p className={s.hint} role="alert">Браузер не разрешил перенести данные. <a href={url}>Заполнить заново</a></p>
          : <p className={s.hint}>Сохраним ваш шрифт, палитру и введённые данные. Снимок из примера не перенесётся.</p>}
      </fieldset>
    </section>
  );
}
