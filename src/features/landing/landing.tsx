import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Plus, UserRound } from "lucide-react";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { CinemaDialog } from "./cinema-dialog";
import { Envelope, PageMotion } from "./motion";
import s from "./cinema.module.css";

type Copy = Partial<Omit<ProductVisualConfig["landing"], "sections">>;
const prints = {
  EDITORIAL: { image: "landing/cover-2027", caption: "Свои фото и музыка. Бесплатная публикация." },
  FOLK: { image: "folk/portrait", caption: "Резные ставни открывают ваш портрет." },
  WHISPER: { image: "whisper/portrait", caption: "Тонкая веточка на льняной бумаге. Без музыки." },
  VILLA_TOSCANA: { image: "villa/portrait", caption: "Конверт с вашими инициалами на сургуче." },
  FIREBIRD: { image: "firebird/casket", caption: "Расписная шкатулка и свадебный наигрыш." },
} as const;
const questions = [
  ["Сколько стоит приглашение?", "«Фотостудия» бесплатна, включая публикацию и сбор ответов гостей. Примерка всех премиум-шаблонов тоже бесплатна. " +
    (process.env.VOWLY_PREMIUM_MODE === "preview"
      ? "Для публикации премиум-шаблона нужен отдельный доступ. Покупка пока недоступна."
      : "Сейчас вы можете опубликовать приглашение в любом стиле без оплаты.")],
  ["Нужна ли регистрация?", "Начать можно без регистрации. Чтобы продолжить с другого устройства, откройте личный кабинет и создайте аккаунт с почтой и паролем."],
  ["Можно ли изменить уже отправленное приглашение?", "Да. Откройте проект в кабинете, внесите изменения и проверьте статус на вкладке «Публикация». Ссылка останется прежней."],
  ["Как узнать, кто придёт?", "Гости отмечают своё участие прямо в приглашении. В кабинете вы увидите ответы, пожелания по меню и запросы на трансфер."],
  ["Можно ли ограничить доступ?", "Да. Перед публикацией включите закрытое приглашение и сообщите гостям PIN-код отдельно."],
];

export function Landing({ copy = {} }: { copy?: Copy }) {
  const theme = selectableEditorialThemes[0];
  const sample = makeEditorialDemo(theme);
  return <main className={s.page} id="top" data-collection="lake">
    <ProductPreviewBridge screen="landing"/>
    <PageMotion/>
    <section className={s.hero} data-product-section="hero">
      <div className={s.heroImage} data-lake><Image src="/vowly/landing/lake.webp" fill preload unoptimized alt=""/></div>
      <header className={s.mast}>
        <a className={s.brand} href="#top" aria-label="Vowly">vowly.</a>
        <nav aria-label="Разделы сайта"><a href="#templates">Коллекция</a><a href="#how">Как это работает</a><a href="#faq">Вопросы</a></nav>
        <Link className={s.account} href="/dashboard"><UserRound size={17} strokeWidth={1.45}/>Личный кабинет</Link>
      </header>
      <div className={s.words} data-enter>
        <p className={s.label} data-product-field="landing.badge">{copy.badge || "Студия Vowly"}</p>
        <h1 data-product-field="landing.title">{copy.title || <>Свадебные<br/><em>приглашения</em></>}</h1>
        <p className={s.lead} data-product-field="landing.subtitle">{copy.subtitle || "Ваше фото, любимая песня и все детали свадьбы на одной странице."}</p>
        <div className={s.actions}>
          <Link className={s.primary} href="/create"><span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"}</span><ArrowRight size={19}/></Link>
          <Link className={s.lineLink} href="/demo/in-frame" prefetch={false}><span data-product-field="landing.secondaryCta">{copy.secondaryCta || "Смотреть пример"}</span><ArrowUpRight size={17}/></Link>
        </div>
      </div>
      <div className={s.note} data-product-section="stats">
        <a href="#templates"><ArrowDown size={18}/>К коллекции</a>
        <span>Бесплатный шаблон · Без регистрации</span>
      </div>
    </section>
    <section className={s.gallery} data-product-section="designs" id="templates">
      <div className={s.heading}>
        <p className={s.label}>Коллекция Vowly</p>
        <h2>Выберите <em>ваш стиль</em></h2>
        <p className={s.collectionNote}>«Фотостудия» и четыре премиум-шаблона с авторскими иллюстрациями и анимацией. Примерьте любой из них со своими именами бесплатно.</p>
      </div>
      <div className={s.prints}>
        {selectableEditorialThemes.map(item => {
          const print = prints[item.code as keyof typeof prints];
          return <article key={item.slug} className={s.edition} data-style={item.slug}>
          <Link className={s.print} href={"/demo/"+item.slug} aria-label={"Посмотреть пример · "+item.name} prefetch={false}>
            <Image fill src={"/vowly/"+(print ?? prints.EDITORIAL).image+".webp"} alt="" sizes="(max-width:720px) 46vw, 23vw"/>
            <span>{item.code === "EDITORIAL" ? "Бесплатно" : "Премиум"}</span>
            <strong>{item.name}</strong>
          </Link>
          <p className={s.caption}>{print?.caption ?? item.note}</p>
          <div className={s.links}>
            <Link href={"/demo/"+item.slug} aria-label={"Демо · "+item.name} prefetch={false}>Демо <ArrowUpRight size={15}/></Link>
            <Link href={"/create?theme="+item.slug} aria-label={"Примерить «"+item.name+"» со своими именами бесплатно"} prefetch={false}>Примерить <ArrowRight size={15}/></Link>
          </div>
        </article>;
        })}
      </div>
    </section>
    <section className={s.spread} id="how" data-product-section="how">
      <Envelope/>
      <div>
        <p className={s.label}>Примерка обложки</p>
        <h2>Впишите<br/><em>ваши имена</em></h2>
        <p>Посмотрите, как они будут звучать вместе. Оформление и дату перенесём в редактор.</p>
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
        <Image src="/vowly/villa/courtyard.webp" alt="" width={740} height={493}/>
        <Image src="/vowly/villa/table.webp" alt="" width={360} height={450}/>
      </div>
    </section>
    <section className={s.after} id="after" data-product-section="after">
      <Image fill src="/vowly/landing/atelier-finale.webp" alt="" sizes="100vw"/>
      <div>
        <p className={s.label}>После свадьбы</p>
        <h2>Сохраните<br/><em>этот день</em></h2>
        <p>По той же ссылке оставьте гостям фотографии и несколько слов благодарности.</p>
        <Link className={s.lineLink} href="/demo/red-window/after-wedding" prefetch={false}>Открыть пример <ArrowUpRight size={16}/></Link>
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
      <Link href="/create" className={s.primary}>Создать приглашение <ArrowRight size={18}/></Link>
    </section>
    <footer className={s.footer}>
      <a className={s.brand} href="#top" aria-label="Vowly, наверх">vowly.</a>
      <Link href="/privacy">О данных</Link><Link href="/dashboard">Личный кабинет</Link>
    </footer>
  </main>;
}
