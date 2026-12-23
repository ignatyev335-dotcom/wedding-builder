import { MenuLabel } from "@/features/search/menu-label";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { showcase, demoCover, type Catalogue } from "@/features/onboarding/lib/demo-content";
import { themesFor, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import { CoverTrial } from "./cover-trial";
import { GuestStory } from "./guest-story";
import { Envelope, PageMotion } from "./motion";
import { SiteHeader, Wordmark } from "./site-header";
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

export function Landing({ copy = {}, catalogue = {} }: { copy?: Copy; catalogue?: Catalogue }) {
  const theme = selectableEditorialThemes[0];
  const sample = showcase(theme,catalogue[theme.slug]?.demo);
  const styles = themesFor(catalogue).map(item => {
    const entry = catalogue[item.slug];
    const demo = showcase(item, entry?.demo);
    return {
      slug: item.slug, name: item.name, cover: demoCover(demo, entry?.layout),
      snapshot: demo.galleryPhotos?.[0],
    };
  });
  return <main className={s.page} id="top" data-collection="lake">
    <ProductPreviewBridge screen="landing"/>
    <PageMotion/>
    <SiteHeader/>
    <CoverTrial styles={styles} copy={copy}/>
    <section className={s.spread} id="how" data-product-section="how">
      <Envelope/>
      <div>
        <p className={s.label}>Как это работает</p>
        <h2>Письмо <em>для своих</em></h2>
        <p>Добавьте любимую фотографию и песню, расскажите, как вы познакомились. Оставьте только те разделы, которые нужны вашей паре.</p>
        <p>Проверьте, как всё выглядит на телефоне, и опубликуйте сайт. В семейный чат можно отправить общую ссылку, а для каждого гостя создать именную.</p>
        <Link className={s.lineLink} href={"/demo/" + theme.slug} prefetch={false} target="_blank" rel="noopener">
          Посмотреть приглашение <ArrowUpRight size={17} aria-hidden/>
        </Link>
      </div>
    </section>
    <GuestStory slug={theme.slug} date={sample.weddingDate} events={sample.timelineEvents}
      venue={sample.venueName} palette={sample.colorPalette}/>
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
      <h2>Вопросы <em>и ответы</em></h2>
      <div>{questions.map(([question, answer]) => <details key={question}>
        <summary>{question}<Plus size={19} aria-hidden /></summary><p>{answer}</p>
      </details>)}</div>
    </section>
    <section data-nosnippet="" className={s.finale} data-product-section="final">
      <h2>Теперь <em>ваша история</em></h2>
      <a href="#top" className={s.primary}>Примерить приглашение <ArrowRight size={18}/></a>
    </section>
    <footer className={s.footer}>
      <div>
        <a className={s.brand} href="#top" aria-label="Пара зовёт, наверх"><Wordmark/></a>
        <MenuLabel>Свадебные приглашения онлайн</MenuLabel>
      </div>
      <nav aria-label="О сервисе">
        <strong><MenuLabel>Сервис</MenuLabel></strong>
        <a href="#templates"><MenuLabel>Оформление</MenuLabel></a>
        <a href="#how"><MenuLabel>Как это работает</MenuLabel></a>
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
