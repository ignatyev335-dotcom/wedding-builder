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
      <div className={s.heroImage} data-lake><Image src="/vowly/landing/lake.webp" fill preload unoptimized alt=""/></div>
      <header className={s.mast}>
        <a className={s.brand} href="#top" aria-label="Пара зовёт">пара зовёт.</a>
        <nav aria-label="Разделы сайта"><a href="#templates">Оформление</a><a href="#how">Как это работает</a><a href="#faq">Вопросы</a></nav>
        <Link className={s.account} href="/dashboard"><UserRound size={17} strokeWidth={1.45}/>Личный кабинет</Link>
      </header>
      <div className={s.words} data-enter>
        <p className={s.label} data-product-field="landing.badge">{copy.badge || "Студия Пара зовёт"}</p>
        <h1 data-product-field="landing.title">{copy.title || <>Свадебные<br/><em>приглашения</em></>}</h1>
        <p className={s.lead} data-product-field="landing.subtitle">{copy.subtitle || "Ваше фото, любимая песня и все детали свадьбы на одной странице."}</p>
        <div className={s.actions}>
          <Link className={s.primary} href="/create"><span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"}</span><ArrowRight size={19}/></Link>
          <Link className={s.lineLink} href="/demo/in-frame" prefetch={false}><span data-product-field="landing.secondaryCta">{copy.secondaryCta || "Смотреть пример"}</span><ArrowUpRight size={17}/></Link>
        </div>
      </div>
      <div className={s.note} data-product-section="stats">
        <a href="#templates"><ArrowDown size={18}/>К оформлению</a>
        <span>Бесплатные шаблоны · Без регистрации</span>
      </div>
    </section>
    <section className={s.gallery} data-product-section="designs" id="templates">
      <div className={s.showcase}>
        <Link className={s.print} href="/demo/in-frame" aria-label="Открыть приглашение Вдвоём" prefetch={false}>
          <Image fill src="/vowly/landing/cover-2027.webp" alt="" sizes="(max-width:700px) 75vw, 410px"/>
          <strong>{sample.partnerOneName} <i>и</i> {sample.partnerTwoName}</strong>
        </Link>
        <div className={s.heading}>
          <p className={s.label}>Дизайн приглашения</p>
          <h2><em>{theme.name}</em></h2>
          <p className={s.collectionNote}>Ваш портрет на обложке, письмо близким и история в фотографиях. Выберите оттенки, добавьте музыку и укажите место встречи.</p>
          <Link className={s.lineLink} href="/demo/in-frame" prefetch={false}>Смотреть приглашение <ArrowUpRight size={16}/></Link>
        </div>
      </div>
      <div className={s.showcase}>
        <Link className={s.print} href="/demo/evening-fields" aria-label="Открыть приглашение Вечер в полях" prefetch={false}>
          <Image fill src="/invitations/fields/cover.webp" alt="" sizes="(max-width:700px) 75vw, 410px"/>
          <strong>Алиса <i>и</i> Даниил</strong>
        </Link>
        <div className={s.heading}>
          <p className={s.label}>Авторский дизайн</p>
          <h2><em>Вечер в полях</em></h2>
          <p className={s.collectionNote}>Закатный свет, полевые цветы и тёплая фактура льна. Для свадьбы под открытым небом.</p>
          <Link className={s.lineLink} href="/demo/evening-fields" prefetch={false}>Смотреть приглашение <ArrowUpRight size={16}/></Link>
        </div>
      </div>
      <div className={s.showcase}>
        <Link className={s.print} href="/demo/limoni-amalfi" aria-label="Открыть приглашение Лимоны Амальфи" prefetch={false}>
          <Image fill src="/invitations/amalfi/cover.webp" alt="" sizes="(max-width:700px) 75vw, 410px"/>
          <strong>Алиса <i>и</i> Даниил</strong>
        </Link>
        <div className={s.heading}>
          <p className={s.label}>Авторский дизайн</p>
          <h2><em>Лимоны Амальфи</em></h2>
          <p className={s.collectionNote}>Лимонные ветви, синяя майолика и летнее солнце итальянского побережья.</p>
          <Link className={s.lineLink} href="/demo/limoni-amalfi" prefetch={false}>Смотреть приглашение <ArrowUpRight size={16}/></Link>
        </div>
      </div>
      <div className={s.showcase}>
        <Link className={s.print} href="/demo/vecher-v-opere" aria-label="Открыть приглашение Вечер в опере" prefetch={false}>
          <Image fill src="/invitations/opera/cover.webp" alt="" sizes="(max-width:700px) 75vw, 410px"/>
          <strong>Алиса <i>и</i> Даниил</strong>
        </Link>
        <div className={s.heading}>
          <p className={s.label}>Авторский дизайн</p>
          <h2><em>Вечер в опере</em></h2>
          <p className={s.collectionNote}>Чёрно-белые фотографии, бархат цвета бордо и золотые веера. Свадьба как театральная премьера.</p>
          <Link className={s.lineLink} href="/demo/vecher-v-opere" prefetch={false}>Смотреть приглашение <ArrowUpRight size={16}/></Link>
        </div>
      </div>
      <div className={s.showcase}>
        <Link className={s.print} href="/demo/krasny-uzor" aria-label="Открыть приглашение Красный узор" prefetch={false}>
          <Image fill src="/invitations/uzor/cover.webp" alt="" sizes="(max-width:700px) 75vw, 410px"/>
          <strong>Алиса <i>и</i> Даниил</strong>
        </Link>
        <div className={s.heading}>
          <p className={s.label}>Авторский дизайн</p>
          <h2><em>Красный узор</em></h2>
          <p className={s.collectionNote}>Алая вышивка на белом льне. Дата свадьбы в пяльцах, а до заветного дня отсчитывают время четыре узорных рушника.</p>
          <Link className={s.lineLink} href="/demo/krasny-uzor" prefetch={false}>Смотреть приглашение <ArrowUpRight size={16}/></Link>
        </div>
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
      <Link href="/create" className={s.primary}>Создать приглашение <ArrowRight size={18}/></Link>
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
        <Link href="/dashboard">Личный кабинет</Link>
      </nav>
      <nav aria-label="Документы">
        <strong>Документы</strong>
        <Link href="/privacy">Политика конфиденциальности</Link>
        <Link href="/terms">Условия использования</Link>
        <Link href="/privacy#guests">Данные гостей</Link>
        <Link href="/privacy#cookies">Cookie и статистика</Link>
      </nav>
      <div className={s.baseline}><span>© Пара зовёт</span><a href="#top">Наверх ↑</a></div>
    </footer>
  </main>;
}
