"use client";

import { Check, PencilLine, ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, ChevronDown } from "lucide-react";
import Image from "next/image";
import { createContext, useContext, useRef, useState, useSyncExternalStore } from "react";
import { blankDraft, saveHandoff } from "@/app/create/draft";
import type { DemoCover } from "@/features/onboarding/lib/demo-content";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { CollectionCard } from "@/invitations/collection-card";
import { SiteHeader } from "./site-header";
import { creationSeed, displayDate } from "./try-on";
import previewStyles from "./cover-preview.module.css";
import s from "./cover-trial.module.css";

const subscribe = () => () => {};
type Copy = Partial<Omit<ProductVisualConfig["landing"], "sections">>;
type Style = { slug: string; name: string; cover: DemoCover };

function invitation(style: Style, seed: ReturnType<typeof creationSeed>) {
  const personal = Boolean(seed.partnerOne || seed.partnerTwo);
  return {
    ...style.cover, first: personal ? seed.partnerOne : "Даниил", second: personal ? seed.partnerTwo : "Алиса",
    date: seed.date || style.cover.date,
  };
}

function Phone({ style, cover }: { style: Style; cover: DemoCover }) {
  return <div className={s.phone}>
    <div data-editor-theme={style.slug} className={s.screen}>
      <CollectionCard slug={style.slug} cover={cover}/>
      <div className={s.dayline}>{displayDate(cover.date, "День свадьбы")}</div>
    </div>
  </div>;
}

const Start = createContext<{href:string; onClick?:React.MouseEventHandler<HTMLAnchorElement>}>({href:"/create"});

export function StartLink({ className }: { className:string }) {
  const start = useContext(Start);
  return <a className={className} {...start}>Создать бесплатно <ArrowRight size={18}/></a>;
}

export function CoverTrial({ styles, copy, example, children }: {
  styles: Style[]; copy: Copy; example: React.ReactNode; children: React.ReactNode;
}) {
  const [index, setIndex] = useState(() => Math.max(0, styles.findIndex(item => item.slug === "vspyshka")));
  const [one, setOne] = useState("");
  const [two, setTwo] = useState("");
  const [day, setDay] = useState("");
  const [trying, setTrying] = useState(false);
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
      hero.current?.scrollIntoView();
    }
  }

  const start = {href: carry ? url + "&resume=1" : url, onClick: proceed};

  function move(delta: number) {
    setIndex(i => (i + delta + styles.length) % styles.length);
  }

  function choose(i: number) {
    setIndex(i);
    setTrying(true);
    hero.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  return <Start.Provider value={start}>
    <SiteHeader start={start}/>
    <section ref={hero} tabIndex={-1} aria-labelledby="trial-title" className={s.hero} data-product-section="hero">
      <div className={s.words}>
        {copy.badge && <p data-product-field="landing.badge">{copy.badge}</p>}
        <h1 id="trial-title" data-product-field="landing.title">{copy.title || <>
          Свадебное<br/>приглашение<br/><em>и ответы гостей</em>
        </>}</h1>
        <p data-product-field="landing.subtitle">{copy.subtitle || "Отправьте близким одну ссылку с программой и маршрутом. Узнайте, кто придёт, что заказать на ужин и кому нужен трансфер."}</p>
      </div>
      <div className={s.shelf}>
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
          <Image className={s.lake} fill src="/vowly/landing/lake.webp" loading="eager" fetchPriority="high" alt="" sizes="(max-width: 840px) 94vw, 48vw"/>
          <Phone key={current.slug} style={current} cover={invitation(current, seed)}/>
          <a className={s.response} href="#features" aria-label="Пример ответа гостя. Попробовать за Марину">
            <span><Check size={18}/></span>
            <span>Марина придёт<small>Рыба · Нужен трансфер</small></span>
          </a>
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
        <div className={s.fields} hidden={!trying} id="try-names">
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
        <div className={s.actions}>
          <a className={s.next} {...start}>
            <span data-product-field="landing.primaryCta">{copy.primaryCta || (carry ? "Продолжить" : "Создать бесплатно")}</span>
            <ArrowRight size={23} aria-hidden/>
          </a>
        <button type="button" className={s.try} aria-controls="try-names" aria-expanded={trying} onClick={() => setTrying(!trying)}>
          <PencilLine size={17} aria-hidden/>{trying ? "Скрыть поля" : "Вписать имена"}
        </button>
        </div>
        {blocked
          ? <p className={s.hint} role="alert">Браузер не разрешил перенести данные. <a href={url}>Заполнить заново</a></p>
          : <p className={s.hint} data-product-section="stats">Без регистрации · Публикация бесплатна</p>}
      </fieldset>
    </section>
    {example}
    <section className={s.gallery} data-product-section="designs" id="templates">
      <div className={s.heading}>
        <h2>Примерьте <em>дизайн</em></h2>
        <p>Выберите пример, чтобы пролистать его целиком. Меняйте дизайн, ваши имена и дата останутся на месте.</p>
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
    {children}
  </Start.Provider>;
}
