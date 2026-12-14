import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpRight, Plus } from "lucide-react";

import { defaultPhotoComposer } from "@/features/constructor/lib/photo-composer";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { getEditorialTheme, selectableEditorialThemes, type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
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
  ["Как дать доступ только своим?", "Включите защиту PIN-кодом и сообщите код гостям отдельно от ссылки. Устанавливать приложение и создавать аккаунт им не нужно."],
  ["Если планы поменяются, нужна новая ссылка?", "Нет. Внесите правки в редакторе и обновите приглашение. По прежней ссылке и QR-коду откроется новая версия. Если изменились время или место, предупредите гостей лично."],
  ["Что останется после свадьбы?", "По той же ссылке можно показать благодарность гостям и поделиться ссылкой на свадебные фотографии. Включите этот режим заранее или переключите страницу сами после праздника."],
];

function Print({ theme, side }: { theme: EditorialTheme; side: "left" | "right" }) {
  const demo = makeEditorialDemo(theme);
  return (
    <Link href={`/demo/${theme.slug}`} prefetch={false} aria-label={`Открыть пример «${theme.name}»`}
      className={`${s.print} ${s[side]}`}>
      <span className={s.card} aria-hidden="true">
        <InvitationCover compact theme={theme.code} partnerOneName={demo.partnerOneName}
          partnerTwoName={demo.partnerTwoName} weddingDate={demo.weddingDate} photo={demo.coverPhoto}
          mobilePhoto={demo.heroImageMobile} composerDevice="mobile"
          photoComposer={theme.code === "EDITORIAL" ? defaultPhotoComposer : undefined} />
        {side === "right" && <span className={s.light} data-motion-light="" />}
      </span>
      <ArrowUpRight size={17} aria-hidden />
    </Link>
  );
}

// A single pen stroke ties the two invitation proofs together.
function Ribbon() {
  return (
    <svg className={s.ribbon} viewBox="0 0 1460 220" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" data-motion-ink="" aria-hidden="true">
      <path pathLength="1" d="M-50 150C120 197 188 3 356 44C460 70 474 184 576 160C635 146 607 65 561 103C524 134 602 178 678 131C709 112 737 99 728 111C706 137 638 111 646 81C653 51 718 97 730 109C741 119 737 130 726 117C712 101 806 37 815 75C821 104 747 137 730 112C717 94 750 118 786 133C917 188 892 6 1033 47C1149 81 1296 203 1510 71" />
      <path pathLength="1" d="M731 110C714 118 704 161 651 170M730 112C747 127 761 157 804 149M688 118Q659 111 655 94M798 80Q793 100 761 109" />
    </svg>
  );
}

export function Landing({ copy = {} }: { copy?: Copy }) {
  const theme = selectableEditorialThemes[0];
  const sample = makeEditorialDemo(theme);
  return (
    <main className={s.page} id="top" data-motion-landing="">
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
            <h1 id="invitation-title" data-motion-headline="" data-product-field="landing.title">
              {copy.title || "Приглашение на свадьбу"}
            </h1>
            <p className={s.desc} data-product-field="landing.subtitle">{copy.subtitle || "Отправьте близким ссылку на сайт с программой дня и соберите ответы гостей."}</p>
            <div className={s.actions}>
              <Link href="/create" className={s.primary}>
                <span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"}</span>
              </Link>
              <a href="#templates" className={s.secondary}>
                <span data-product-field="landing.secondaryCta">{copy.secondaryCta || "Смотреть шаблоны"}</span>
                <ArrowDown size={16} aria-hidden />
              </a>
            </div>
            <p className={s.note} data-product-field="landing.badge">{copy.badge || "Можно начать без регистрации"}</p>
          </div>
          <div className={s.album}>
            <Ribbon />
            <Print theme={theme} side="left" />
            <Print theme={getEditorialTheme("red-window") ?? selectableEditorialThemes[1]} side="right" />
          </div>
        </section>
      </div>

      <CoverTrial theme={theme} photo={sample.coverPhoto} first={sample.partnerOneName}
        second={sample.partnerTwoName} date={sample.weddingDate} />
      <GuestStory slug={theme.slug} date={sample.weddingDate} events={sample.timelineEvents}
        venue={sample.venueName} palette={sample.colorPalette} />
      <TemplateGallery />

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
