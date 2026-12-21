import Image from "next/image";
import { LemonCard } from "@/invitations/limonaia/card";
import { MeadowCard } from "@/invitations/meadow/card";
import { MinimalCard } from "@/invitations/duet/minimal";
import { SvetCard } from "@/invitations/svet/card";
import { WindCard } from "@/invitations/wind/card";
import { PaperCard } from "@/invitations/paper/card";
import { SummerCard } from "@/invitations/zemlyanika/card";
import { FlashCard } from "@/invitations/flash/card";
import { OrangerieCard } from "@/invitations/orangerie/card";
import { SeaCard } from "@/invitations/sea/card";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { CinemaDialog } from "./cinema-dialog";
import { Envelope, PageMotion } from "./motion";
import { SiteHeader } from "./site-header";
import s from "./cinema.module.css";

type Copy = Partial<Omit<ProductVisualConfig["landing"], "sections">>;
const ornaments: Record<string, string> = {
  "krasny-uzor": "uzor/v7/corner7.webp",
  "granatovy-sad": "garden/tl.webp",
};
const questions = [
  ["Сколько стоит приглашение?", "Создание, публикация и сбор ответов гостей бесплатны. Музыка, личные ссылки и обновления приглашения тоже включены."],
  ["Нужна ли регистрация?", "Начать можно без регистрации. Чтобы продолжить на другом устройстве, сначала войдите в кабинет в том браузере, где создали приглашение."],
  ["Кто увидит приглашение?", "После публикации страницу сможет открыть любой, у кого есть ссылка. Для закрытой свадьбы включите PIN и сообщите его гостям отдельно."],
  ["Можно ли изменить уже отправленное приглашение?", "Да. Откройте проект в кабинете, внесите изменения и проверьте статус на вкладке «Публикация». Ссылка останется прежней."],
  ["Как узнать, кто придёт?", "Гости отмечают своё участие прямо в приглашении. В кабинете вы увидите ответы, пожелания по меню и запросы на трансфер."],
  ["Увидят ли другие гости мой ответ?", "Нет, ответ получит организатор. На странице приглашения ответы гостей не публикуются."],
];

export function Landing({ copy = {} }: { copy?: Copy }) {
  const theme = selectableEditorialThemes[0];
  const sample = makeEditorialDemo(theme);
  return <main className={s.page} id="top" data-collection="lake">
    <ProductPreviewBridge screen="landing"/>
    <PageMotion/>
    <section className={s.hero} data-product-section="hero">
      <div className={s.heroImage}><Image src="/vowly/landing/veil.webp" fill preload unoptimized alt=""/><span aria-hidden="true">Вдвоём</span></div>
      <SiteHeader/>
      <div className={s.words} data-enter>
        <p className={s.label} data-product-field="landing.badge">{copy.badge || "Онлайн-конструктор"}</p>
        <h1 data-product-field="landing.title">{copy.title || <>Свадебные<br/><em>приглашения</em></>}</h1>
        <p className={s.lead} data-product-field="landing.subtitle">{copy.subtitle || "Ваше фото, любимая песня и все детали свадьбы на одной странице."}</p>
        <div className={s.actions}>
          <a className={s.primary} href="/create"><span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"}</span><ArrowRight size={19}/></a>
          <Link className={s.lineLink} href="/demo/in-frame" prefetch={false}><span data-product-field="landing.secondaryCta">{copy.secondaryCta || "Смотреть пример"}</span><ArrowUpRight size={17}/></Link>
        </div>
      </div>
      <div className={s.note} data-product-section="stats">
        <a href="#templates"><ArrowDown size={18}/>К оформлению</a>
        <span>Бесплатные шаблоны · Без регистрации</span>
      </div>
    </section>
    <section className={s.gallery} data-product-section="designs" id="templates">
      <div className={s.heading}>
        <h2>Коллекция <em>приглашений</em></h2>
        <p>Откройте любой пример и посмотрите, что увидят гости.</p>
      </div>
      <div className={s.editions}>
        {selectableEditorialThemes.map(item => {
          const demo = makeEditorialDemo(item);
          const ornament = ornaments[item.slug];
          return <Link key={item.slug} className={s.print} data-style={item.slug} href={"/demo/" + item.slug}
            prefetch={false} aria-label={"Открыть приглашение " + item.name}>
            <span className={s.poster} style={{ backgroundColor:item.background, color:item.color }}>
              {item.slug==="in-frame" ? <MinimalCard first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="svet" ? <SvetCard first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="veter" ? <WindCard first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="bumazhnaya-skazka" ? <PaperCard first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="zemlyanika" ? <SummerCard first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="vspyshka" ? <FlashCard first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="oranzhereya" ? <OrangerieCard wide first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="limoni-amalfi" ? <LemonCard first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="evening-fields" ? <MeadowCard first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> :
              item.slug==="more-na-dvoih" ? <SeaCard wide first={demo.partnerOneName} second={demo.partnerTwoName} photo={demo.coverPhoto}/> : <>
              <span className={s.portrait}>
                <Image fill src={ornament && demo.coverPhoto || "/vowly/landing/cover-2027.webp"} alt="" sizes="(max-width:740px) 85vw, 36vw"/>
              </span>
              {ornament && <Image className={s.ornament} src={"/invitations/" + ornament} width={280} height={280} alt=""/>}
              <span className={s.signature}>{demo.partnerOneName} <i>и</i> {demo.partnerTwoName}</span>
              </>}
            </span>
            <strong>{item.name}<ArrowUpRight size={18}/></strong>
          </Link>;
        })}
      </div>
    </section>
    <section className={s.spread} id="how" data-product-section="how">
      <Envelope/>
      <div>
        <p className={s.label}>Примерка обложки</p>
        <h2>Впишите<br/><em>ваши имена</em></h2>
        <p>Введите имена и дату свадьбы. В редакторе останется добавить фотографию.</p>
        <CinemaDialog kind="cover" label="Примерить обложку" data={{ theme, photo:sample.coverPhoto, first:sample.partnerOneName, second:sample.partnerTwoName, date:sample.weddingDate }}/>
      </div>
    </section>
    <section className={s.guests} id="features" data-product-section="features">
      <div>
        <p className={s.label}>В день свадьбы</p>
        <h2>Вы будете<br/><em>с нами?</em></h2>
        <p>Отправьте ссылку близким. Они увидят программу, откроют маршрут и отметят, с кем придут. Ответы соберутся у вас в кабинете.</p>
        <CinemaDialog kind="guest" label="Открыть анкету гостя" data={{ slug:theme.slug,date:sample.weddingDate,events:sample.timelineEvents,venue:sample.venueName,palette:sample.colorPalette }}/>
      </div>
      <div className={s.album}>
        <Image src="/vowly/firebird/estate.webp" alt="" width={506} height={506}/>
        <Image src="/vowly/firebird/dance.webp" alt="" width={506} height={506}/>
      </div>
    </section>
    <section className={s.after} id="after" data-product-section="after">
      <Image fill src="/vowly/landing/atelier-finale.webp" alt="" sizes="100vw"/>
      <div>
        <p className={s.label}>После свадьбы</p>
        <h2>Сохраните<br/><em>этот день</em></h2>
        <p>По той же ссылке оставьте гостям фотографии и несколько слов благодарности.</p>
        <Link className={s.lineLink} href="/demo/in-frame/after-wedding" prefetch={false}>Открыть пример <ArrowUpRight size={16}/></Link>
      </div>
    </section>
    <section id="faq" className={s.faq} data-product-section="faq">
      <h2>Вопросы<br/><em>и ответы</em></h2>
      <div>{questions.map(([question, answer]) => <details key={question}>
        <summary>{question}<Plus size={19} aria-hidden /></summary><p>{answer}</p>
      </details>)}</div>
    </section>
    <section className={s.finale} data-product-section="final">
      <h2>Теперь <em>ваша история</em></h2>
      <a href="/create" className={s.primary}>Создать приглашение <ArrowRight size={18}/></a>
    </section>
    <footer className={s.footer}>
      <div>
        <a className={s.brand} href="#top" aria-label="Пара зовёт, наверх">пара зовёт.</a>
        <span>Свадебные приглашения онлайн</span>
      </div>
      <nav aria-label="О сервисе">
        <strong>Сервис</strong>
        <a href="#templates">Оформление</a>
        <a href="#how">Как это работает</a>
        <a href="#faq">Частые вопросы</a>
        <Link prefetch={false} href="/articles">Статьи</Link>
        <Link prefetch={false} href="/tools">Полезные инструменты</Link>
        <a href="/dashboard">Личный кабинет</a>
      </nav>
      <nav aria-label="Документы">
        <strong>Документы</strong>
        <a href="/privacy">Политика конфиденциальности</a>
        <a href="/terms">Условия использования</a>
        <a href="/privacy#guests">Данные гостей</a>
        <a href="/privacy#cookies">Cookie и статистика</a>
      </nav>
      <div className={s.baseline}><span>© Пара зовёт</span><a href="#top">Наверх ↑</a></div>
    </footer>
  </main>;
}
