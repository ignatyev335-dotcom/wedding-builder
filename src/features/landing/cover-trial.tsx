"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, ChevronDown } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useSyncExternalStore } from "react";
import { blankDraft, saveHandoff } from "@/app/create/draft";
import type { DemoCover } from "@/features/onboarding/lib/demo-content";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { CollectionCard } from "@/invitations/collection-card";
import { Names } from "@/invitations/interactive-scenes";
import { creationSeed, displayDate } from "./try-on";
import previewStyles from "./cover-preview.module.css";
import s from "./cover-trial.module.css";

const subscribe = () => () => {};
type Copy = Partial<Omit<ProductVisualConfig["landing"], "sections">>;
type Style = { slug: string; name: string; cover: DemoCover; snapshot?: string };
const tints: Record<string, string> = {
  vspyshka: "#efd5ce", "golubaya-gortenziya": "#d7e3ed", svet: "#e9dfcc",
  oranzhereya: "#c5c6ab", "barhatny-sezon": "#f3d9b8", "siniy-chas": "#d0dbe0",
  "more-na-dvoih": "#c4d6e0", sladko: "#edd2d3", "na-povtore": "#cee0ee",
};

function invitation(style: Style, seed: ReturnType<typeof creationSeed>) {
  const personal = Boolean(seed.partnerOne || seed.partnerTwo);
  return {
    ...style.cover, first: personal ? seed.partnerOne : "Даниил", second: personal ? seed.partnerTwo : "Алиса",
    date: seed.date || style.cover.date,
  };
}

function Stationery({ style, cover }: { style: Style; cover: DemoCover }) {
  const flash = style.slug === "vspyshka";
  const photo = (flash ? cover.photos[0] : style.snapshot) || cover.photos[0] || "/vowly/landing/lake.webp";
  const date = displayDate(cover.date, "");
  return <div className={s.table}>
    <div className={s.print}>
      <Image src={photo} width={500} height={600} loading="eager" unoptimized alt="" draggable={false}/>
      <i>{flash ? "Это мы!" : date}</i>
    </div>
    <div className={s.letter + " " + previewStyles.compact} data-editor-theme={style.slug}>
      {flash ? <>
        <span className={s.mini}>Приглашение на свадьбу</span>
        <Names s={s} couple={[cover.first,cover.second]}/>
        <Image className={s.seal} src="/invitations/flash/lip.webp" alt="" width={140} height={100} unoptimized/>
        <span className={s.dateword}>{date}</span>
      </> : <CollectionCard slug={style.slug} cover={cover}/>}
    </div>
  </div>;
}

export function CoverTrial({ styles, copy }: { styles: Style[]; copy: Copy }) {
  const [index, setIndex] = useState(() => Math.max(0, styles.findIndex(item => item.slug === "vspyshka")));
  const [one, setOne] = useState("");
  const [two, setTwo] = useState("");
  const [day, setDay] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const swipe = useRef<{x:number; y:number} | null>(null);
  const hero = useRef<HTMLElement>(null);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const seed = creationSeed(one, two, day);
  const current = styles[index];
  const carry = seed.partnerOne || seed.partnerTwo || day;
  const url = "/create?theme=" + current.slug;

  function proceed(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!carry || event.defaultPrevented) return;
    try {
      // Only a deliberate click carries the couple's own fields to the next page.
      // No stock content, terms acceptance, API submission or personal data in the URL.
      saveHandoff(window.sessionStorage, {
        ...blankDraft(current.slug),
        partnerOneName: seed.partnerOne, partnerTwoName: seed.partnerTwo, weddingDate: seed.date,
      }, false);
    } catch {
      event.preventDefault();
      setBlocked(true);
    }
  }

  function move(delta: number) {
    setIndex(i => (i + delta + styles.length) % styles.length);
  }

  function choose(i: number) {
    setIndex(i);
    hero.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  return <>
    <section ref={hero} tabIndex={-1} aria-labelledby="trial-title" className={s.hero} data-product-section="hero">
      <div className={s.words}>
        {copy.badge && <p data-product-field="landing.badge">{copy.badge}</p>}
        <h1 id="trial-title" data-product-field="landing.title">{copy.title || <>
          Свадебные<br/><em>приглашения</em>
          <svg viewBox="0 0 84 80" aria-hidden fill="none" stroke="currentColor" strokeWidth="3.3">
            <path d="M56 69 C38 58,-1 29,10 15 C22 1,44 28,50 41 C46 26,53 1,67 9 C88 19,62 65,54 72 M55 68L64 78"/>
          </svg>
        </>}</h1>
        <p data-product-field="landing.subtitle">{copy.subtitle || "Соберите сайт с вашей фотографией и музыкой. Гости откроют его по ссылке и сразу смогут ответить."}</p>
        <p className={s.mobileLead}>Сайт с фото, музыкой и ответами гостей</p>
      </div>
      <div className={s.shelf} style={{ backgroundColor:tints[current.slug] ?? "#e6ded2" }}>
        <div className={s.stage}
          onTouchStart={e => {
            const touch = e.touches[0];
            swipe.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
          }}
          onTouchEnd={e => {
            const start = swipe.current;
            swipe.current = null;
            if (!start) return;
            const dx = e.changedTouches[0].clientX - start.x;
            const dy = e.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) move(dx < 0 ? 1 : -1);
          }}>
          <Stationery key={current.slug} style={current} cover={invitation(current, seed)}/>
        </div>
        <div className={s.browse}>
          <button type="button" onClick={() => move(-1)} aria-label="Предыдущий дизайн"><ArrowLeft/></button>
          <a aria-live="polite" href={"/demo/" + current.slug} target="_blank" rel="noopener">
            <b>{current.name}</b>
            <span data-product-field="landing.secondaryCta">{copy.secondaryCta || "Посмотреть пример"}</span>
          </a>
          <button type="button" onClick={() => move(1)} aria-label="Следующий дизайн"><ArrowRight/></button>
        </div>
      </div>
      <fieldset className={s.form} disabled={!ready}>
        <legend className={s.hidden}>Примерка приглашения</legend>
        <div className={s.fields}>
          <label>Имя жениха
            <input autoComplete="off" maxLength={60} value={one} placeholder="Даниил"
              onChange={e => setOne(e.currentTarget.value)}/>
          </label>
          <label>Имя невесты
            <input autoComplete="off" maxLength={60} value={two} placeholder="Алиса"
              onChange={e => setTwo(e.currentTarget.value)}/>
          </label>
          <label className={s.date}>
            <CalendarDays size={20} aria-hidden/>
            <input aria-label="Дата свадьбы" type="date" max="9999-12-31" value={day}
              onChange={e => setDay(e.currentTarget.value)}/>
            {displayDate(day, "Выберите дату свадьбы")}<ChevronDown size={17} aria-hidden/>
          </label>
        </div>
        <a className={s.next} href={carry ? url + "&resume=1" : url} onClick={proceed}>
          <span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"}</span>
          <ArrowRight size={23} aria-hidden/>
        </a>
        {blocked
          ? <p className={s.hint} role="alert">Браузер не разрешил перенести данные. <a href={url}>Заполнить заново</a></p>
          : <p className={s.hint} data-product-section="stats">Бесплатно · Можно начать без регистрации</p>}
      </fieldset>
    </section>
    <section className={s.gallery} data-product-section="designs" id="templates">
      <div className={s.heading}>
        <h2>Выберите <em>оформление</em></h2>
        <p>Откройте пример, чтобы увидеть приглашение глазами гостя. Дизайн можно поменять и в редакторе.</p>
      </div>
      <div className={s.editions} id="collection-list" data-expanded={expanded}>
        {styles.map((item, i) => <article key={item.slug} className={s.item} data-style={item.slug}>
          <a href={"/demo/" + item.slug} target="_blank" rel="noopener" aria-label={"Посмотреть пример «" + item.name + "»"}>
            <span className={s.poster + " " + previewStyles.compact} data-editor-theme={item.slug}>
              <CollectionCard slug={item.slug} cover={invitation(item, seed)}/>
            </span>
            <strong>{item.name}<ArrowUpRight size={18} aria-hidden/></strong>
          </a>
          <button type="button" aria-label={"Примерить «" + item.name + "»"} onClick={() => choose(i)}>Примерить</button>
        </article>)}
      </div>
      {styles.length > 4 && <button className={s.all} type="button" aria-controls="collection-list"
        aria-expanded={expanded} onClick={() => {
          if (expanded) document.getElementById("templates")?.scrollIntoView();
          setExpanded(!expanded);
        }}>
        {expanded ? "Свернуть коллекцию" : "Все дизайны (" + styles.length + ")"}<ChevronDown size={17}/>
      </button>}
    </section>
  </>;
}
