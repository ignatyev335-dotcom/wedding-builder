import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Plus } from "lucide-react";

import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { CoverTrial } from "./cover-trial";
import { GuestStory } from "./guest-story";
import { TemplateGallery } from "./template-gallery";
import s from "./landing.module.css";

type Copy = Partial<Omit<ProductVisualConfig["landing"], "sections">>;

const questions = [
  ["Нужна ли регистрация?", "Начать можно без аккаунта. Чтобы вернуться к черновику, откройте «Личный кабинет» на том же устройстве и в том же браузере. Если удалить cookie или закрыть приватное окно, доступ к редактору пропадёт."],
  ["Можно обойтись без фотографии?", "Да, у «Фарфора» и «Плана сада» обложки с иллюстрациями. Для остальных стилей перед публикацией нужен ваш снимок. Фотографии из примеров в приглашение не переносятся."],
  ["Как разместить имена, чтобы они не закрывали лица?", "В «Фотостудии» перетащите надпись пальцем на свободное место. Для телефона и компьютера можно выбрать разные снимки и расположить текст на каждом отдельно."],
  ["Что можно спросить у гостей?", "Сначала гость указывает, придёт ли он. Для тех, кто придёт, можно настроить меню, аллергии, трансфер и свои вопросы. Ответы видны в кабинете пары и выгружаются в CSV."],
  ["Как дать доступ только своим?", "Включите защиту PIN-кодом и сообщите код гостям отдельно от ссылки. Устанавливать приложение и создавать аккаунт им не нужно."],
  ["Если планы поменяются, нужна новая ссылка?", "Нет. Внесите правки в редакторе и обновите приглашение. По прежней ссылке и QR-коду откроется новая версия. Если изменились время или место, предупредите гостей лично."],
  ["Что останется после свадьбы?", "По той же ссылке можно показать благодарность гостям и поделиться ссылкой на свадебные фотографии. Включите этот режим заранее или переключите страницу сами после праздника."],
];

const chapters = [
  ["01", "Обложка", "Фото, имена и характер", "#how"],
  ["02", "День свадьбы", "Программа, карта и детали", "#features"],
  ["03", "Оформление", "Авторские шаблоны", "#templates"],
  ["04", "После свадьбы", "Благодарность и фотографии", "#after"],
];

export function Landing({ copy = {} }: { copy?: Copy }) {
  const theme = selectableEditorialThemes[0];
  const sample = makeEditorialDemo(theme);
  return (
    <main className={s.page} id="top" data-motion-landing="" data-landing-edition="editorial">
      <ProductPreviewBridge screen="landing" />
      <div className={s.opening}>
        <header className={s.mast}>
          <Link href="/" className={s.brand} aria-label="Vowly, на главную">vowly</Link>
          <nav aria-label="Разделы сайта">
            <a href="#templates">Шаблоны</a>
            <a href="#how">Примерка</a>
            <a href="#features">Для гостей</a>
            <a href="#faq">Вопросы</a>
          </nav>
          <Link href="/dashboard" className={s.account}>Личный кабинет <ArrowUpRight size={16} aria-hidden /></Link>
        </header>
        <section className={s.hero} aria-labelledby="invitation-title" data-product-section="hero">
          <div className={s.heading}>
            <p className={s.kicker}><span /> Свадебные сайты · Vowly</p>
            <h1 id="invitation-title" data-motion-headline="" data-product-field="landing.title">
              {copy.title || <>Свадебное <em>приглашение</em></>}
            </h1>
            <p className={s.desc} data-product-field="landing.subtitle">{copy.subtitle || "Соберите всё о вашем дне в одной ссылке: гости увидят, где и когда встречаемся, а вы узнаете, кто придёт."}</p>
            <div className={s.actions}>
              <Link href="/create" className={s.primary}>
                <span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"}</span><ArrowRight size={19} aria-hidden />
              </Link>
              <a href="#templates" className={s.secondary}>
                <span data-product-field="landing.secondaryCta">{copy.secondaryCta || "Смотреть шаблоны"}</span>
                <ArrowDown size={16} aria-hidden />
              </a>
            </div>
            <p className={s.note} data-product-field="landing.badge">{copy.badge || "Можно начать без регистрации"}</p>
          </div>
          <figure className={s.album}>
            <Link href={`/demo/${theme.slug}`} prefetch={false} aria-label="Открыть пример «Фотостудия»" className={s.heroArt}>
              {sample.coverPhoto && <Image src={sample.coverPhoto} alt="" fill sizes="(max-width: 760px) 95vw, 48vw" loading="eager" fetchPriority="high" />}
              <span className={s.frame} data-motion-ink="" aria-hidden />
              <span className={s.light} data-motion-light="" aria-hidden />
              <span className={s.artNames} aria-hidden>{sample.partnerOneName} <i>&amp;</i> {sample.partnerTwoName}</span>
              <span className={s.artLink} aria-hidden><ArrowUpRight size={21} /></span>
            </Link>
            <figcaption className={s.albumCaption}><span>№ 01 / Фотостудия</span><span>Настоящий пример сайта <ArrowUpRight size={13} aria-hidden /></span></figcaption>
          </figure>
        </section>
      </div>
      <nav className={s.chapters} aria-label="Возможности свадебного сайта" data-product-section="stats">
        {chapters.map(([number, name, description, href]) => <a href={href} key={number}>
          <span>{number}</span><b>{name}</b><small>{description}</small>
        </a>)}
      </nav>

      <CoverTrial theme={theme} photo={sample.coverPhoto} first={sample.partnerOneName}
        second={sample.partnerTwoName} date={sample.weddingDate} />
      <GuestStory slug={theme.slug} date={sample.weddingDate} events={sample.timelineEvents}
        venue={sample.venueName} palette={sample.colorPalette} />
      <TemplateGallery />
      <section id="after" className={s.after} aria-labelledby="after-title" data-product-section="after">
        <div className={s.afterImage}>
          <Image src="/vowly/folk/portrait.webp" alt="" fill sizes="(max-width: 760px) 95vw, 45vw" />
          <span aria-hidden>В &amp; С</span>
        </div>
        <div className={s.afterWords}>
          <p className={s.kicker}><span /> Последняя глава</p>
          <h2 id="after-title">Свадьба прошла.<br /><em>Ссылка осталась.</em></h2>
          <p>Поблагодарите гостей и поделитесь фотографиями. По той же ссылке вместо программы и анкеты откроется страница о том, как всё было.</p>
          <Link href="/demo/red-window/after-wedding" prefetch={false}>Увидеть, как это выглядит <ArrowUpRight size={17} aria-hidden /></Link>
        </div>
      </section>

      <section className={s.faq} id="faq" aria-labelledby="questions-title" data-product-section="faq">
        <h2 id="questions-title">Частые вопросы</h2>
        <div>{questions.map(([question, answer]) => <details key={question}>
          <summary>{question} <Plus size={21} strokeWidth={1.6} aria-hidden /></summary><p>{answer}</p>
        </details>)}</div>
      </section>
      <section className={s.closing} aria-labelledby="closing-title" data-product-section="final">
        <h2 id="closing-title">Кого позовём первым?</h2>
        <Link href="/create" className={s.primary}>Создать приглашение</Link>
      </section>
      <footer className={s.footer}>
        <a href="#top" className={s.brand} aria-label="Vowly, наверх">vowly</a>
        <a href="#templates">Шаблоны</a>
        <Link href="/privacy">О данных</Link>
        <Link href="/dashboard">Кабинет пары</Link>
        <a href="#top">Наверх <ArrowUp size={15} aria-hidden /></a>
      </footer>
    </main>
  );
}
