import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes, isPhotoTheme, type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import s from "./landing.module.css";

type Copy = { badge?: string; title?: string; subtitle?: string; primaryCta?: string; secondaryCta?: string };

// Sequence the printed spreads independently of the editor's default selection.
// New designs still appear if they have not been curated here yet.
const spreadOrder = [
  "silk-ribbon", "midnight",
  "in-frame", "citrus-villa", "letter",
  "white-space", "pearl-vows", "rose-noir",
  "sunwoven", "velvet-evening", "afterform",
  "alpine", "blossom-letter",
  "porcelain", "garden-plan",
];
const rank = (slug: string) => {
  const index = spreadOrder.indexOf(slug);
  return index < 0 ? spreadOrder.length : index;
};
const collection = [...editorialThemes].sort((a, b) => rank(a.slug) - rank(b.slug));
const portraits = collection.filter((item) => isPhotoTheme(item.code));
const illustrated = collection.filter((item) => !isPhotoTheme(item.code));

const steps = [
  ["Выберите шаблон", "Откройте любой пример глазами гостя. Понравился? Переходите сразу в редактор."],
  ["Добавьте своё", "Впишите имена и дату, укажите место встречи. Добавьте фотографии, программу дня и любимую музыку."],
  ["Позовите близких", "Опубликуйте приглашение и отправьте ссылку в удобном чате. Ответы гостей соберутся в вашем кабинете."],
];

const questions = [
  ["Можно без фотографий?", "Да. Выберите «Фарфор» или «План сада». Для остальных обложек перед публикацией понадобится ваша фотография."],
  ["Нужна регистрация?", "Нет. Откройте «Мои приглашения» на том же устройстве и в том же браузере. Если очистить cookie или закрыть приватное окно, доступ к редактору пропадёт."],
  ["Что нужно установить гостям?", "Ничего. Приглашение открывается в браузере телефона или компьютера. Гости увидят ваши планы и смогут ответить прямо на странице."],
  ["Можно поменять время, если ссылка уже отправлена?", "Да. Исправьте время в редакторе и обновите приглашение. Гости увидят правки по прежней ссылке. О важных изменениях лучше написать им лично."],
];

function Print({ theme }: { theme: EditorialTheme }) {
  const demo = makeEditorialDemo(theme);
  return (
    <InvitationCover compact theme={theme.code} partnerOneName={demo.partnerOneName}
      partnerTwoName={demo.partnerTwoName} weddingDate={demo.weddingDate} photo={demo.coverPhoto} venueName={demo.venueName}
      mobilePhoto={demo.heroImageMobile} />
  );
}

/** An original single-line bow, echoed on the colophon. */
function Bow() {
  return (
    <svg className={s.bow} data-motion-ink="" viewBox="0 0 124 59" aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
      <path pathLength="1" d="M4 47C36 53 53 19 63 21C71 22 61 32 57 24C51 13 22 -6 15 8C7 24 48 32 60 23C70 16 93 -4 105 5C120 17 89 32 65 23C53 18 58 31 65 24C73 16 59 16 55 27C48 45 39 51 24 54M64 24C78 25 84 54 120 42M64 24C83 34 71 50 99 56" />
      <path pathLength="1" d="M16 19C29 27 44 26 55 23M75 23C84 24 104 18 109 11" strokeWidth=".85"/>
    </svg>
  );
}

function Edition({ theme, index }: { theme: EditorialTheme; index: number }) {
  return (
    <article className={s.edition} data-style={theme.slug} data-photo-required={isPhotoTheme(theme.code)}
      id={`style-${theme.slug}`}>
      <Link href={`/demo/${theme.slug}`} prefetch={false} aria-label={`Демо: ${theme.name}`} className={s.demo}>
        <div className={s.visual} aria-hidden="true" style={{ "--mat": theme.color } as CSSProperties}>
          <div className={s.print}><Print theme={theme} /></div>
          <span className={s.open}>Смотреть пример <ArrowUpRight size={17} /></span>
        </div>
        <div className={s.caption}>
          <span>{String(index + 1).padStart(2, "0")}</span>
          <h4>{theme.name}</h4>
          <ArrowUpRight size={21} aria-hidden />
        </div>
      </Link>
      <p>{theme.note}</p>
      <Link href={`/create?theme=${theme.slug}`} prefetch={false} className={s.choose}
        aria-label={`Выбрать шаблон «${theme.name}»`}>Выбрать шаблон <ArrowRight size={16} aria-hidden /></Link>
    </article>
  );
}

export function Landing({ copy = {} }: { copy?: Copy }) {
  const keepsake = illustrated[0];
  return (
    <main className={s.page} id="top" data-motion-landing="">
      <ProductPreviewBridge screen="landing" />
      <header className={s.mast}>
        <nav aria-label="Разделы сайта">
          <a href="#templates">Шаблоны</a>
          <a href="#how">Как это работает</a>
        </nav>
        <Link href="/" className={s.brand} aria-label="Vowly, на главную">Vowly</Link>
        <Link href="/dashboard" className={s.account}>Кабинет <ArrowUpRight size={16} aria-hidden /></Link>
      </header>

      <section className={s.hero} aria-labelledby="invitation-title" data-product-section="hero">
        <div className={s.heading}>
          <p className={s.overline} data-product-field="landing.badge">{copy.badge || "Свадебные сайты-приглашения"}</p>
          <h1 id="invitation-title" data-motion-headline="" data-product-field="landing.title">
            {copy.title || <>У нас <em>свадьба!</em></>}
          </h1>
          <p className={s.desc} data-product-field="landing.subtitle">{copy.subtitle || "Соберите приглашение с программой дня, адресом и анкетой для гостей. Отправьте близким одну ссылку."}</p>
          <div className={s.actions}>
            <Link href="/create" className={s.primary}><span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"}</span><ArrowRight size={19} aria-hidden /></Link>
            <a href="#templates"><span data-product-field="landing.secondaryCta">{copy.secondaryCta || "Смотреть шаблоны"}</span><ArrowDown size={16} aria-hidden /></a>
          </div>
        </div>
        <div className={s.album}>
          <Link className={s.photo} href="/demo/in-frame" prefetch={false} aria-label="Пример с фото: «В кадре»">
            <Image src="/vowly/landing/cover-2027.webp" width={1122} height={1402} priority unoptimized
              alt="Жених и невеста смеются в саду, на ветру развевается фата" />
            <i aria-hidden="true" className={s.photoLight} data-motion-light="" />
            <span>Пример с фото <ArrowUpRight size={16} aria-hidden /></span>
          </Link>
          {keepsake && <Link href={`/demo/${keepsake.slug}`} prefetch={false} className={s.keepsake}
            aria-label={`Пример без фото: «${keepsake.name}»`}>
            <span aria-hidden="true"><Print theme={keepsake} /></span>
          </Link>}
        </div>
      </section>

      <section id="templates" className={s.collection} aria-labelledby="collection-title" data-product-section="designs">
        <div className={s.flourish}><Bow /></div>
        <div className={s.intro}>
          <h2 id="collection-title">Коллекция <em>приглашений</em></h2>
          <p>Откройте любой из {collection.length} примеров, чтобы полистать приглашение глазами гостя и послушать музыку.</p>
          <nav className={s.jump} aria-label="Виды обложек">
            <a href="#with-photo">С фото <span>{portraits.length}</span> <ArrowDown size={15} aria-hidden /></a>
            <a href="#without-photo">Без фото <span>{illustrated.length}</span> <ArrowDown size={15} aria-hidden /></a>
          </nav>
        </div>
        <section id="with-photo" className={s.series} aria-labelledby="portraits-title">
          <header><h3 id="portraits-title">С вашей фотографией</h3>
            <p>Свой снимок вы добавите в редакторе перед публикацией.</p></header>
          <div className={s.grid}>
            {portraits.map((theme, index) => <Edition key={theme.slug} theme={theme} index={index} />)}
          </div>
        </section>
        <section id="without-photo" className={s.series} aria-labelledby="illustrated-title">
          <header><h3 id="illustrated-title">Без фотографии</h3>
            <p>На обложке будут ваши имена, дата и иллюстрация.</p></header>
          <div className={`${s.grid} ${s.illustrated}`}>
            {illustrated.map((theme, index) => <Edition key={theme.slug} theme={theme} index={portraits.length + index} />)}
          </div>
        </section>
      </section>

      <section className={s.process} id="how" aria-labelledby="process-title" data-product-section="how">
        <div className={s.spread}>
          <div>
            <p className={s.overline}>Как это работает</p>
            <h2 id="process-title">От «У нас свадьба!» <em>до «Я приду»</em></h2>
          </div>
          <ol>{steps.map(([title, detail], i) => <li key={title}>
            <span aria-hidden="true">0{i + 1}</span><div><h3>{title}</h3><p>{detail}</p></div>
          </li>)}</ol>
          <Link href="/create" className={s.primary}>Открыть редактор <ArrowRight size={18} aria-hidden /></Link>
        </div>
      </section>

      <section className={s.faq} id="faq" aria-labelledby="questions-title" data-product-section="faq">
        <h2 id="questions-title">Есть <em>вопросы?</em></h2>
        <div>{questions.map(([question, answer]) => <details key={question}>
          <summary>{question} <Plus size={22} aria-hidden /></summary><p>{answer}</p>
        </details>)}</div>
      </section>
      <footer className={s.footer}>
        <Link href="#top" className={s.brand}>Vowly</Link>
        <a href="#templates">Шаблоны</a>
        <Link href="/privacy">О данных</Link>
        <Link href="/dashboard">Мои приглашения <ArrowUpRight size={16} aria-hidden /></Link>
      </footer>
    </main>
  );
}
