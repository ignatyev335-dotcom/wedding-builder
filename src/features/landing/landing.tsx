"use client";

import { ArrowRight, ArrowUpRight, Check, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";

import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import {
  editorialSeedKey, editorialThemes, type EditorialTheme,
} from "@/features/onboarding/lib/editorial-themes";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";

import { coverNames, creationSeed, displayDate } from "./try-on";
import s from "./landing.module.css";

type Content = Pick<ProductVisualConfig, "appearance" | "fieldStyles" | "landing">;
type Style = EditorialTheme["slug"];

const examples = {
  letter: ["Анна", "Михаил"],
  "in-frame": ["Алиса", "Даниил"],
  "garden-plan": ["Мира", "Лев"],
} as const;

const faq = [
  ["Нужен ли аккаунт, чтобы начать?", "Примерить дизайн и пройти первые шаги можно без регистрации. Войдите в личный кабинет, чтобы возвращаться к своим проектам."],
  ["Обязательно ли загружать фотографии?", "Нет. «Письмо» строится вокруг имён и даты, а «План сада» обрамляет их ботанической иллюстрацией."],
  ["Что увидят гости?", "Приглашение открывается в браузере телефона или компьютера. Скачивать приложение не нужно. Нажмите «Смотреть пример», чтобы пройти тот же путь, что и гость."],
  ["Можно ли изменить программу после отправки?", "Да. Внесите правки в редакторе и обновите опубликованное приглашение. Ссылка останется прежней. О важных изменениях лучше сообщить гостям отдельно."],
];

function ExampleCover({ theme, first, second, date }: {
  theme: EditorialTheme; first: string; second: string; date: string;
}) {
  return (
    <InvitationCover
      compact
      theme={theme.code}
      partnerOneName={first}
      partnerTwoName={second}
      weddingDate={date}
      photo={theme.slug === "in-frame" ? "/vowly/editorial-couple.webp" : undefined}
    />
  );
}

/** A paper fan, not a carousel on a timer: the couple controls every change. */
function PaperFan({ selected, choose, first, second, date }: {
  selected: Style; choose: (slug: Style) => void; first: string; second: string; date: string;
}) {
  const active = editorialThemes.findIndex((theme) => theme.slug === selected);
  return (
    <div className={s.showcase}>
      <div className={s.papers}>
        {editorialThemes.map((theme, index) => {
          const position = (index - active + editorialThemes.length) % editorialThemes.length;
          return (
            <Link href={`/demo/${theme.slug}`} prefetch={false} key={theme.slug}
              className={s.sheet} data-place={["front", "left", "right"][position]}
              onNavigate={(event) => {
                if (position === 0) return;
                event.preventDefault();
                choose(theme.slug);
              }}
              aria-label={`${position === 0 ? "Смотреть приглашение" : "Примерить"} «${theme.name}»`}>
              <span aria-hidden="true">
                <ExampleCover theme={theme} first={first} second={second} date={date} />
              </span>
            </Link>
          );
        })}
      </div>
      <fieldset className={s.picker}>
        <legend className={s.screenReader}>Стиль приглашения</legend>
        {editorialThemes.map((theme) => (
          <label key={theme.slug} style={{ "--swatch": theme.color } as CSSProperties}>
            <input type="radio" name="style" checked={selected === theme.slug}
              value={theme.slug} onChange={() => choose(theme.slug)} />
            <span>{theme.name}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}

function ReplyExample() {
  const [answer, setAnswer] = useState<boolean | null>(null);
  return (
    <div className={s.example}>
      <div className={s.sample} aria-live="polite">
        {answer === null ? (
          <div key="question">
            <small>Пример анкеты гостя</small>
            <p>Лена, вы с нами?</p>
            <button type="button" onClick={() => setAnswer(true)}>Да, приду</button>
            <button type="button" onClick={() => setAnswer(false)}>Не смогу</button>
          </div>
        ) : (
          <div key="answer">
            <small>Так выглядит ответ в списке гостей</small>
            <p>Лена <span>{answer ? "Придёт" : "Не придёт"}</span></p>
            <button type="button" onClick={() => setAnswer(null)}>Ответить иначе</button>
          </div>
        )}
      </div>
      <small>Это пример. Ваш ответ никуда не отправится.</small>
    </div>
  );
}

export function Landing({ appearance, landing, fieldStyles }: Content) {
  const [selected, choose] = useState<Style>("letter");
  const [one, setOne] = useState("");
  const [two, setTwo] = useState("");
  const [date, setDate] = useState("");
  const seed = creationSeed(one, two, date);
  const ownNames = Boolean(seed.partnerOne || seed.partnerTwo);
  const [sampleOne, sampleTwo = ""] = landing.mockupCouple.split(/\s*&\s*|\s+и\s+/);
  const first = ownNames ? seed.partnerOne : sampleOne;
  const second = ownNames ? seed.partnerTwo : sampleTwo;
  const names = coverNames(one, two, landing.mockupCouple);
  const renderedDate = displayDate(date, landing.mockupDate);
  const enabled = (key: string) => landing.sections.some((section) => section.id === key && section.enabled);

  function rememberDetails() {
    try {
      // Navigation still works in private browsers. Never put personal details in a URL.
      if (ownNames || date) sessionStorage.setItem(editorialSeedKey, JSON.stringify(seed));
      else sessionStorage.removeItem(editorialSeedKey);
    } catch { /* The wizard can also collect the details directly. */ }
  }

  function field(key: string) {
    const id = "landing." + key;
    const value = fieldStyles[id];
    const style: CSSProperties | undefined = value && {
      color: value.color || undefined,
      fontSize: value.fontSize + "%",
      fontWeight: { regular: 400, medium: 500, bold: 700 }[value.fontWeight],
      letterSpacing: value.letterSpacing / 100 + "em",
      textAlign: value.textAlign,
      transform: `translate(${value.offsetX}px, ${value.offsetY}px)`,
      display: "inline-block",
    };
    return { "data-product-field": id, style };
  }

  function block(id: string, extraClass: string, children: ReactNode, anchor?: string) {
    const item = landing.sections.find((value) => value.id === id);
    if (!item) return null;
    const classes = [
      s.block, extraClass,
      "product-section-size-" + item.size,
      "product-section-align-" + item.align,
      "product-section-text-" + item.textAlign,
      "product-section-density-" + item.density,
      "product-section-button-" + item.buttonSize,
      "product-section-width-" + item.blockWidth,
      "product-section-text-scale-" + item.textScale,
    ];
    return (
      <section id={anchor ?? id} data-product-section={id} className={classes.join(" ")}
        style={{
          order: item.order, display: item.enabled ? undefined : "none",
          "--product-section-offset-x": item.offsetX + "px",
          "--product-section-offset-y": item.offsetY + "px",
        } as CSSProperties}>
        {children}
      </section>
    );
  }

  const links = (
    <>
      {enabled("designs") && <a href="#templates">Шаблоны</a>}
      {enabled("how") && <a href="#how-it-works">Как это работает</a>}
      {enabled("faq") && <a href="#faq">Вопросы</a>}
    </>
  );

  return (
    <main className={`${s.page} product-font-${appearance.fontScale} product-radius-${appearance.radius}`}
      style={{
        "--landing-bg": appearance.backgroundColor,
        "--landing-panel": appearance.surfaceColor,
        "--landing-ink": appearance.textColor,
        "--landing-accent": appearance.accentColor,
      } as CSSProperties}>
      <ProductPreviewBridge screen="landing" />
      <header className={s.header}>
        <Link href="/" className={s.brand} aria-label="Vowly, на главную">Vowly</Link>
        <nav aria-label="Навигация по главной">{links}</nav>
        <Link href="/login" className={s.account}><UserRound size={17} aria-hidden />Войти</Link>
      </header>

      {block("hero", s.hero, <>
        <div className={s.intro}>
          {landing.badge && <p className={s.badge}><span {...field("badge")}>{landing.badge}</span></p>}
          <h1><span {...field("title")}>{landing.title}</span></h1>
          <p className={s.lead}><span {...field("subtitle")}>{landing.subtitle}</span></p>
        </div>
        <div className={s.fields} role="group" aria-label="Примерка приглашения">
          <label>Первое имя
            <input type="text" autoComplete="off" maxLength={60} placeholder={sampleOne} value={one}
              onChange={(event) => setOne(event.target.value)} />
          </label>
          <label>Второе имя
            <input type="text" autoComplete="off" maxLength={60} placeholder={sampleTwo} value={two}
              onChange={(event) => setTwo(event.target.value)} />
          </label>
          <label className={s.date}>Дата свадьбы
            <span className={s.calendar}>
              <input type="date" min="0001-01-01" max="9999-12-31" value={date}
                onChange={(event) => setDate(event.target.value)} />
              <span aria-hidden="true">{date ? date.split("-").reverse().join(".") : "дд.мм.гггг"}</span>
            </span>
          </label>
        </div>
        <PaperFan selected={selected} choose={choose} first={first} second={second} date={date || "2027-08-14"} />
        <p className={s.screenReader} aria-live="polite">{names}, {renderedDate}</p>
        <div className={s.actions}>
          <Link className={s.primary} href={`/create?theme=${selected}`} onNavigate={rememberDetails}>
            <span {...field("primaryCta")}>{landing.primaryCta}</span><ArrowRight size={18} aria-hidden />
          </Link>
          <Link className={s.secondary} href={`/demo/${selected}`} prefetch={false}>
            <span {...field("secondaryCta")}>{landing.secondaryCta}</span><ArrowUpRight size={17} aria-hidden />
          </Link>
        </div>
      </>)}

      {block("stats", s.facts, <>
        {["Начните без регистрации", "Можно без фотографий", "Гостям не нужно приложение"].map((item) =>
          <span key={item}><Check aria-hidden size={17} />{item}</span>)}
      </>)}

      {block("how", s.steps, <>
        <h2>Как это работает</h2>
        <ol>
          <li><h3>Выберите оформление</h3><p>Поменяйте шаблон прямо на этой странице. Имена и дата останутся на месте.</p></li>
          <li><h3>Расскажите о дне</h3><p>Укажите время встречи, адрес и дресс-код. Добавьте фото, музыку или пожелания гостям.</p></li>
          <li><h3>Отправьте ссылку</h3><p>Проверьте приглашение глазами гостя. Опубликуйте сайт и поделитесь им в привычном чате.</p></li>
        </ol>
      </>, "how-it-works")}

      {block("features", s.replies, <>
        <div>
          <h2>Кто будет на свадьбе?</h2>
          <p>Спросите гостей, придут ли они, что предпочитают на ужин и нужен ли трансфер. Ответы соберутся у вас в одном списке.</p>
        </div>
        <ReplyExample />
      </>)}

      {block("designs", s.gallery, <>
        <h2 id="designs">Три стиля приглашения</h2>
        <div className={s.layouts}>
          {editorialThemes.map((theme) => (
            <article key={theme.slug}>
              <Link href={`/demo/${theme.slug}`} prefetch={false}
                aria-label={`Открыть пример «${theme.name}»`} className={s.designLink}>
                <span className={s.picture} aria-hidden="true">
                  <ExampleCover theme={theme} first={examples[theme.slug][0]}
                    second={examples[theme.slug][1]} date="2027-08-14" />
                </span>
                <h3>{theme.name}<ArrowUpRight aria-hidden size={20} /></h3>
              </Link>
              <p>{theme.note}.</p>
              <Link href={`/create?theme=${theme.slug}`} onNavigate={rememberDetails}
                aria-label={`Выбрать стиль «${theme.name}»`} className={s.choose}>
                Выбрать стиль <ArrowRight size={17} aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      </>, "templates")}

      {block("after", s.after, <>
        <div className={s.signature}>
          <span {...field("mockupCouple")}>{names}</span>
          <small {...field("mockupDate")}>{renderedDate}</small>
        </div>
        <div>
          <h2>После свадьбы</h2>
          <p>Добавьте слова благодарности и ссылку на фотографии. Гостям достаточно открыть то же приглашение.</p>
        </div>
      </>)}

      {block("faq", s.faq, <>
        <h2>Вопросы и ответы</h2>
        <div>
          {faq.map(([title, copy]) => (
            <details key={title}>
              <summary>{title}<Plus size={21} aria-hidden /></summary>
              <p>{copy}</p>
            </details>
          ))}
        </div>
      </>)}

      {block("final", s.final, <>
        <h2>С чего начнётся ваша история?</h2>
        <Link href={`/create?theme=${selected}`} onNavigate={rememberDetails} className={s.primary}>
          Создать приглашение <ArrowRight size={18} aria-hidden />
        </Link>
      </>)}

      <footer className={s.footer}>
        <Link href="/" className={s.brand}>Vowly</Link>
        <nav aria-label="Ссылки внизу страницы">{links}</nav>
        <Link href="/login">Личный кабинет</Link>
      </footer>
    </main>
  );
}
