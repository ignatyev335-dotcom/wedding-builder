import { MenuLabel } from "@/features/search/menu-label";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ClipboardCheck, GlassWater, Palette, Plus, Wallet } from "lucide-react";
import { showcase, demoCover, type Catalogue } from "@/features/onboarding/lib/demo-content";
import { themesFor, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { CoverTrial, StartLink } from "./cover-trial";
import { GuestStory } from "./guest-story";
import { Envelope, PageMotion } from "./motion";
import { Wordmark } from "./site-header";
import s from "./cinema.module.css";

type Copy = Partial<Omit<ProductVisualConfig["landing"], "sections">>;
const planning = [
  ["budget", Wallet, "Бюджет", "Сколько останется после оплаты банкета"],
  ["drinks", GlassWater, "Напитки", "Сколько бутылок заказать на стол"],
  ["checklist", ClipboardCheck, "Чек-лист", "Что уже сделано и что ещё успеть"],
  ["palette", Palette, "Палитра", "Как показать гостям цвета дресс-кода"],
] as const;

const questions = [
  ["Как сделать сайт-приглашение на свадьбу?", "Выберите дизайн, укажите имена и дату, добавьте фотографии, адрес и программу дня. Проверьте, как выглядит страница для гостя, опубликуйте её и отправьте ссылку в мессенджере."],
  ["Можно ли создать приглашение бесплатно?", "Да. В конструкторе свадебных приглашений можно бесплатно создать и опубликовать страницу, отправить личные ссылки и собрать ответы гостей."],
  ["Нужна ли регистрация?", "Начать можно без регистрации. Чтобы продолжить на другом устройстве, сначала войдите в кабинет в том браузере, где создали приглашение."],
  ["Кто увидит приглашение?", "После публикации страницу сможет открыть любой, у кого есть ссылка. Для закрытой свадьбы включите PIN и сообщите его гостям отдельно."],
  ["Можно ли изменить уже отправленное приглашение?", "Да. Откройте проект в кабинете, внесите изменения и проверьте статус на вкладке «Публикация». Ссылка останется прежней."],
  ["Как узнать, кто придёт?", "Гости отмечают своё участие прямо в приглашении. В кабинете вы увидите ответы, пожелания по меню и запросы на трансфер."],
  ["Увидят ли другие гости мой ответ?", "Нет, ответ получит организатор. На странице приглашения ответы гостей не публикуются."],
];

export function Landing({ copy = {}, catalogue = {} }: { copy?: Copy; catalogue?: Catalogue }) {
  const theme = selectableEditorialThemes[0];
  const sample = showcase(theme,catalogue[theme.slug]?.demo);
  const styles = themesFor(catalogue).map(item => {
    const entry = catalogue[item.slug];
    const demo = showcase(item, entry?.demo);
    return {
      slug: item.slug, name: item.name, cover: demoCover(demo, entry?.layout),
    };
  });
  return <main className={s.page} id="top" data-collection="lake">
    <ProductPreviewBridge screen="landing"/>
    <PageMotion/>
    <CoverTrial styles={styles} copy={copy} example={
      <GuestStory slug={theme.slug} date={sample.weddingDate} events={sample.timelineEvents}
        venue={sample.venueName} palette={sample.colorPalette}/>
    }>
    <section className={s.spread} id="send" data-product-section="how">
      <Envelope/>
      <div>
        <p className={s.label}>Именные приглашения</p>
        <h2>«Дорогие <em>Аня и Илья!»</em></h2>
        <p>Пишите каждому так, как обращаетесь в жизни. По личной ссылке гость сразу увидит своё имя, а в анкете ему не придётся представляться заново.</p>
        <p>Для семейного чата есть общая ссылка. А для ведущего, фотографа и координатора можно собрать отдельный закрытый план дня.</p>
        <Link className={s.lineLink} href={"/demo/" + theme.slug} prefetch={false} target="_blank" rel="noopener">
          Посмотреть глазами гостя <ArrowUpRight size={17} aria-hidden/>
        </Link>
      </div>
    </section>
    <section className={s.plans} aria-labelledby="plan-heading">
      <div>
        <p className={s.label}>Инструменты для пары</p>
        <h2 id="plan-heading">Пока гости <em>отвечают</em></h2>
        <p>Сравните площадки, рассадите гостей и составьте расписание для ведущего. Планы можно сохранить в личном кабинете.</p>
        <Link prefetch={false} className={s.lineLink} href="/tools">Все инструменты <ArrowUpRight size={16} aria-hidden/></Link>
      </div>
      <nav aria-label="Подготовка к свадьбе">
        {planning.map(([slug, Icon, title, caption]) =>
          <Link key={slug} href={"/tools/" + slug} prefetch={false}>
            <Icon size={24} strokeWidth={1.6} aria-hidden/>
            <span>{title}<small>{caption}</small></span><ArrowUpRight size={19} aria-hidden/>
          </Link>)}
      </nav>
    </section>
    <section className={s.after} id="after" data-product-section="after">
      <Image fill src="/vowly/landing/atelier-finale.webp" alt="" sizes="100vw"/>
      <div>
        <p className={s.label}>После свадьбы</p>
        <h2>Спасибо, что <br/><em>были рядом</em></h2>
        <p>Поменяйте приглашение на страницу с благодарностью и ссылкой на альбом. Гости откроют её по той же ссылке из чата.</p>
        <Link className={s.lineLink} href="/demo/in-frame/after-wedding" prefetch={false}>Открыть пример <ArrowUpRight size={16}/></Link>
      </div>
    </section>
    <section id="faq" className={s.faq} data-product-section="faq">
      <h2>Как создать <em>приглашение</em></h2>
      <div>{questions.map(([question, answer]) => <details key={question}>
        <summary>{question}<Plus size={19} aria-hidden /></summary><p>{answer}</p>
      </details>)}
        <details>
          <summary>Что написать гостям?<Plus size={19} aria-hidden /></summary>
          <p>Начните с обращения, укажите дату и место встречи. Если приглашаете пару, назовите обоих по имени. В журнале есть <Link prefetch={false} href="/articles/ty-vy">примеры обращения к паре</Link>, <Link prefetch={false} href="/articles/tekst-priglasheniya-s-yumorom">тексты приглашений с юмором</Link> и <Link prefetch={false} href="/articles/guests-rsvp">советы по сбору ответов гостей</Link>.</p>
        </details>
      </div>
    </section>
    <section data-nosnippet="" className={s.finale} data-product-section="final">
      <h2>Кого <em>пригласим?</em></h2>
      <StartLink className={s.primary}/>
    </section>
    </CoverTrial>
    <footer className={s.footer}>
      <div>
        <a className={s.brand} href="#top" aria-label="Пара зовёт, наверх"><Wordmark/></a>
        <MenuLabel>Свадебные приглашения онлайн</MenuLabel>
      </div>
      <nav aria-label="О сервисе">
        <strong><MenuLabel>Сервис</MenuLabel></strong>
        <a href="#templates"><MenuLabel>Оформление</MenuLabel></a>
        <a href="#how"><MenuLabel>Как это работает</MenuLabel></a>
        <a href="#send"><MenuLabel>Именные ссылки</MenuLabel></a>
        <a href="#faq"><MenuLabel>Частые вопросы</MenuLabel></a>
        <Link prefetch={false} href="/articles"><MenuLabel>Статьи</MenuLabel></Link>
        <Link prefetch={false} href="/tools"><MenuLabel>Полезные инструменты</MenuLabel></Link>
        <a href="/dashboard"><MenuLabel>Личный кабинет</MenuLabel></a>
      </nav>
      <nav aria-label="Документы">
        <strong><MenuLabel>Документы</MenuLabel></strong>
        <a href="/privacy"><MenuLabel>Политика конфиденциальности</MenuLabel></a>
        <a href="/terms"><MenuLabel>Условия использования</MenuLabel></a>
        <a href="/privacy#guests"><MenuLabel>Данные гостей</MenuLabel></a>
        <a href="/privacy#cookies"><MenuLabel>Cookie и статистика</MenuLabel></a>
      </nav>
      <div className={s.baseline}><MenuLabel>© Пара зовёт</MenuLabel><a href="#top"><MenuLabel>Наверх ↑</MenuLabel></a></div>
    </footer>
  </main>;
}
