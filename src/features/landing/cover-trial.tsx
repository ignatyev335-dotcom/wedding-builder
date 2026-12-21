"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { blankDraft, saveHandoff } from "@/app/create/draft";
import { MinimalCard } from "@/invitations/duet/minimal";
import type { EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { creationSeed } from "./try-on";
import s from "./cover-trial.module.css";

const subscribe = () => () => {};

type Props = { theme: EditorialTheme; photo: string | null; first: string; second: string; date: string; embedded?: boolean };

export function CoverTrial({ theme, photo, first, second, embedded }: Props) {
  const [one, setOne] = useState("");
  const [two, setTwo] = useState("");
  const [day, setDay] = useState("");
  const [blocked, setBlocked] = useState(false);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const seed = creationSeed(one, two, day);
  const ownNames = Boolean(seed.partnerOne || seed.partnerTwo);
  const url = "/create?theme=" + theme.slug;

  const carry = ownNames || day;
  function proceed(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!carry || event.defaultPrevented) return;
    try {
      // Only a deliberate click carries the couple's own fields to the next page.
      // No stock content, terms acceptance, API submission or personal data in the URL.
      saveHandoff(window.sessionStorage, {
        ...blankDraft(theme.slug),
        partnerOneName: seed.partnerOne, partnerTwoName: seed.partnerTwo, weddingDate: seed.date,
      }, false);
    } catch {
      event.preventDefault();
      setBlocked(true);
    }
  }

  return (
    <section className={s.trial} id={embedded ? undefined : "how"} aria-labelledby="trial-title" data-product-section={embedded ? undefined : "how"}>
      <div className={s.intro}>
        <h2 id="trial-title">Ваши имена на обложке</h2>
        <p>Введите имена, чтобы увидеть их на обложке. Своё фото можно добавить в редакторе.</p>
      </div>
      <figure className={s.print}>
        <div className={s.cover}>
          <MinimalCard first={ownNames ? seed.partnerOne : first} second={ownNames ? seed.partnerTwo : second} photo={photo}/>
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
        <a className={s.next} href={carry ? url + "&resume=1" : url} onClick={proceed}>
          Продолжить с этим шаблоном <ArrowRight size={17} aria-hidden />
        </a>
        {blocked
          ? <p className={s.hint} role="alert">Браузер не разрешил перенести данные. <a href={url}>Заполнить заново</a></p>
          : <p className={s.hint}>Перенесём имена и дату в редактор. Снимок из примера не перенесётся.</p>}
      </fieldset>
    </section>
  );
}
