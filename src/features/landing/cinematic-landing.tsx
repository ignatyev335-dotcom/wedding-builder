import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, MailOpen, Plus } from "lucide-react";

import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { CinemaDialog } from "./cinema-dialog";
import { CinemaStage } from "./cinema-stage";
import { filmUrls } from "./cinema-film";
import s from "./cinema.module.css";

type Copy = Partial<Omit<ProductVisualConfig["landing"], "sections">>;
const chapters = [
  ["01", "Конверт", "#opening"],
  ["02", "Обложка", "#how"],
  ["03", "Шаблоны", "#templates"],
  ["04", "Гости", "#features"],
  ["05", "После свадьбы", "#after"],
];

const questions = [
  ["Нужна ли регистрация?", "Нет, приглашение можно создать сразу. Вернуться к черновику можно через личный кабинет в том же браузере. Вход в аккаунт пригодится, если захотите открыть его с другого устройства."],
  ["Приглашение можно сделать бесплатно?", "Да. В «Фотостудии» можно загрузить свой снимок, изменить надпись и палитру, настроить программу и анкету гостей."],
  ["Как дать доступ только своим?", "Включите защиту PIN-кодом и сообщите код гостям отдельно. Устанавливать приложение и создавать аккаунт им не нужно."],
  ["Если планы поменяются, нужна новая ссылка?", "Нет. Отредактируйте опубликованное приглашение: ссылка и QR-код останутся прежними. Если изменились время или место, лучше предупредить гостей лично."],
  ["Что можно спросить у гостей?", "Узнайте, кто придёт, что подать на ужин и нужен ли трансфер. Можно добавить свои вопросы и выгрузить ответы в CSV."],
];

function ChapterMark({ index, title }: { index: string; title: string }) {
  return <p className={s.eyebrow}><span />{index} / 05 <i /> {title}</p>;
}

function Photo({ kind }: { kind: "cover" | "after" }) {
  if (kind === "cover") return <div className={`${s.still} ${s.coverStill}`} aria-hidden="true" data-cinema-static="">
    <Image src={filmUrls.open} alt="" fill sizes="(max-width: 820px) 96vw, 65vw" unoptimized />
  </div>;
  return <div className={`${s.still} ${s.photoAfter}`} aria-hidden="true" data-cinema-static="">
    <div className={s.print}><Image src="/vowly/landing/atelier-finale.webp" alt="" fill sizes="(max-width: 820px) 65vw, 36vw" /></div>
  </div>;
}

export function CinematicLanding({ copy = {} }: { copy?: Copy }) {
  const theme = selectableEditorialThemes[0];
  const sample = makeEditorialDemo(theme);
  return (
    <main className={s.page} id="top" data-landing-edition="cinematic" data-cinema-art-direction="atelier" data-cinema-film-direction="engravure" data-cinema-navigation="chapters">
      <ProductPreviewBridge screen="landing" />
      <a className={s.skip} href="#templates">К выбору шаблона</a>
      <header className={s.mast}>
        <div>
          <a href="#top" className={s.brand} aria-label="Vowly, наверх">vowly<span>.</span></a>
          <nav aria-label="Разделы сайта">
            <a href="#templates">Шаблоны</a>
            <a href="#features">Для гостей</a>
            <a href="#faq">Вопросы</a>
          </nav>
          <Link href="/dashboard" className={s.account} aria-label="Личный кабинет">Кабинет <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
      </header>

      <div className={s.story} data-cinema-story="">
        <CinemaStage />
        <div className={s.chapters}>
          <section id="opening" data-cinema-step="" className={`${s.chapter} ${s.hero}`} aria-labelledby="cinema-title" data-product-section="hero">
            <div className={s.words}>
              <p className={s.eyebrow}><span /><b data-product-field="landing.badge">{copy.badge || "Студия свадебных приглашений"}</b></p>
              <h1 id="cinema-title" data-product-field="landing.title">{copy.title || <>Всё начинается <em>с приглашения.</em></>}</h1>
              <p className={s.lead} data-product-field="landing.subtitle">{copy.subtitle || "Соберите свадебный сайт со своим фото, программой и анкетой. Гостям понадобится только ссылка."}</p>
              <div className={s.actions}>
                <Link href="/create" className={s.primary}><span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"}</span><ArrowRight size={18} aria-hidden /></Link>
                <a className={s.lineLink} href="#templates"><span data-product-field="landing.secondaryCta">{copy.secondaryCta || "Смотреть шаблоны"}</span><ArrowDown size={16} aria-hidden /></a>
              </div>
              <p className={s.sideNote}>Бесплатный шаблон · Без регистрации</p>
            </div>
            <div className={`${s.still} ${s.envelopeStill}`} aria-hidden="true" data-cinema-static="">
              <Image src={filmUrls.closed} alt="" fill sizes="(max-width: 820px) 96vw, 65vw" preload unoptimized />
            </div>
            <button type="button" className={s.envelopeButton} data-cinema-envelope="" aria-pressed="false" disabled>
              <MailOpen size={15} strokeWidth={1.4} aria-hidden /><span className={s.envelopeClosed}>Открыть конверт</span><span className={s.envelopeOpen}>Закрыть конверт</span>
            </button>
            <a href="#how" className={s.next}><ArrowDown size={16} aria-hidden /><span>Следующая глава</span></a>
          </section>

          <section id="how" data-cinema-step="" className={s.chapter} aria-labelledby="cinema-cover" data-product-section="how">
            <div className={s.words}>
              <ChapterMark index="02" title="Обложка" />
              <h2 id="cinema-cover">Ваш кадр.<br /><em>Ваши имена.</em></h2>
              <p className={s.lead}>Добавьте своё фото, выберите палитру и шрифт. Перетащите надпись туда, где она не закроет лица.</p>
              <div className={s.actions}>
                <CinemaDialog kind="cover" label="Примерить обложку" data={{ theme, photo: sample.coverPhoto, first: sample.partnerOneName, second: sample.partnerTwoName, date: sample.weddingDate }} />
                <Link className={s.quietLink} href="/demo/in-frame" prefetch={false}>Смотреть пример</Link>
              </div>
            </div>
            <Photo kind="cover" />
          </section>

          <section id="templates" data-cinema-step="" className={s.chapter} aria-labelledby="cinema-templates" data-product-section="templates">
            <div className={s.words}>
              <ChapterMark index="03" title="Коллекция" />
              <h2 id="cinema-templates">Один повод.<br /><em>Разные характеры.</em></h2>
              <ul className={s.templates}>
                {selectableEditorialThemes.map((item, index) => <li key={item.slug}>
                  <Link href={`/demo/${item.slug}`} prefetch={false} data-cinema-card={index < 3 ? index : undefined}>
                    <span>0{index + 1}</span><b>{item.name}</b><small>{index === 0 ? "Бесплатный" : "Авторский"}</small><ArrowUpRight size={16} aria-hidden />
                  </Link>
                </li>)}
              </ul>
            </div>
            <div className={`${s.still} ${s.cardStill}`} aria-hidden="true" data-cinema-static="">
              <span className={s.cardOne}><Image src="/vowly/landing/cover-2027.webp" alt="" fill sizes="180px" /></span>
              <span className={s.cardTwo}><Image src="/vowly/folk/carved-nalichnik.webp" alt="" fill sizes="180px" /></span>
              <span className={s.cardThree}>М &amp; А</span>
            </div>
          </section>

          <section id="features" data-cinema-step="" className={s.chapter} aria-labelledby="cinema-guests" data-product-section="features">
            <div className={s.words}>
              <ChapterMark index="04" title="День свадьбы" />
              <h2 id="cinema-guests">Одна ссылка.<br /><em>Всё для гостей.</em></h2>
              <p className={s.lead}>Программа, карта, дресс-код и анкета на одной странице. Гости отвечают без аккаунта, а вы видите ответы в кабинете пары.</p>
              <div className={s.actions}>
                <CinemaDialog kind="guest" label="Попробовать анкету гостя" data={{ slug: theme.slug, date: sample.weddingDate, events: sample.timelineEvents, venue: sample.venueName, palette: sample.colorPalette }} />
              </div>
            </div>
            <div className={`${s.still} ${s.handsetStill}`} aria-hidden="true" data-cinema-static=""><div><small>ПРИГЛАШЕНИЕ</small><span>Вы будете<br />с нами?</span><i>Да, с радостью</i><i>Не смогу</i></div></div>
          </section>

          <section id="after" data-cinema-step="" className={s.chapter} aria-labelledby="cinema-after" data-product-section="after">
            <div className={s.words}>
              <ChapterMark index="05" title="После свадьбы" />
              <h2 id="cinema-after">День прошёл.<br /><em>Ссылка осталась.</em></h2>
              <p className={s.lead}>Замените программу благодарностью и поделитесь свадебными фотографиями. Гостям не нужно искать новую ссылку.</p>
              <div className={s.actions}><Link className={s.lineLink} href="/demo/red-window/after-wedding" prefetch={false}>Увидеть пример <ArrowUpRight size={17} aria-hidden /></Link></div>
            </div>
            <Photo kind="after" />
          </section>
        </div>
        <div className={s.indexLayer}>
          <nav className={s.index} aria-label="Главы фильма" data-product-section="stats" data-cinema-reel="">
            {chapters.map(([n, name, href], i) => <a href={href} key={href} title={name} data-cinema-reel-link={i}>
              <span aria-hidden="true">{n}</span><span data-cinema-chapter-name="">{name}</span>
            </a>)}
          </nav>
        </div>
      </div>

      <div className={s.coda} data-cinema-coda="">
        <section id="faq" className={s.faq} aria-labelledby="cinema-faq" data-product-section="faq">
          <div><p className={s.eyebrow}><span /> Перед началом</p><h2 id="cinema-faq">Частые{" "}<br />вопросы</h2></div>
          <div className={s.answers}>{questions.map(([question, answer]) => <details key={question}>
            <summary>{question}<Plus size={19} aria-hidden /></summary><p>{answer}</p>
          </details>)}</div>
        </section>
        <section className={s.finale} data-product-section="final" aria-labelledby="cinema-final">
          <p className={s.eyebrow}>Теперь ваша очередь</p>
          <h2 id="cinema-final">Кого позовём <em>первым?</em></h2>
          <Link href="/create" className={s.primary}>Создать приглашение <ArrowRight size={18} aria-hidden /></Link>
        </section>
        <footer className={s.footer}>
          <a href="#top" className={s.brand} aria-label="Vowly, наверх">vowly<span>.</span></a>
          <a href="#faq">Вопросы</a>
          <Link href="/privacy">О данных</Link>
          <Link href="/dashboard">Кабинет пары</Link>
          <a href="#top">Наверх <ArrowUp size={15} aria-hidden /></a>
        </footer>
      </div>
    </main>
  );
}
