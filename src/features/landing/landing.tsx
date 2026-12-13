import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";
import s from "./landing.module.css";

const notes = [
  ["01", "Письмо", "Мягкий свет, тиснёная бумага, бордовый сургуч.", "Анна", "Михаил"],
  ["02", "В кадре", "Большое фото и типографика, как в свадебном журнале.", "Алиса", "Даниил"],
  ["03", "План сада", "Ботанические детали и ощущение летнего вечера.", "Мира", "Лев"],
] as const;

type Copy = { badge?: string; title?: string; subtitle?: string; primaryCta?: string; secondaryCta?: string };
export function Landing({ copy = {} }: { copy?: Copy }) {
  return <main className={s.page}>
    <ProductPreviewBridge screen="landing" />
    <header className={s.mast}>
      <Link href="/" className={s.brand} aria-label="Vowly, на главную">vowly<span>.</span></Link>
      <a href="#templates" className={s.templatesLink}>Шаблоны</a>
      <Link href="/dashboard">Кабинет <ArrowUpRight size={14} /></Link>
    </header>
    <section className={s.hero}>
      <div className={s.photo} aria-hidden="true"/>
      <div className={s.heading}>
        <p data-product-field="landing.badge">{copy.badge || "НЕ ПРОСТО ССЫЛКА · СВАДЕБНОЕ ПРИГЛАШЕНИЕ"}</p>
        <h1 data-product-field="landing.title">{copy.title || <>Пусть всё начнётся<br /> с <em>приглашения.</em></>}</h1>
        <p className={s.desc} data-product-field="landing.subtitle">{copy.subtitle || "Позовите близких так, как хочется вам. Красивый сайт, детали праздника и ответы гостей в одном месте."}</p>
        <div className={s.heroActions}>
          <Link href="/create" className={s.primary} data-product-field="landing.primaryCta">{copy.primaryCta || "Создать приглашение"} <ArrowRight size={17}/></Link>
          <a href="#templates" data-product-field="landing.secondaryCta">{copy.secondaryCta || "Смотреть шаблоны"} <ArrowDown size={16}/></a>
        </div>
      </div>
      <span className={s.index}>VOWLY STUDIO / 01</span>
    </section>
    <section id="templates" className={s.collection}>
      <div className={s.sectionHead}><div><p>01 / КОЛЛЕКЦИЯ</p><h2>Одна свадьба.<br/><em>Три настроения.</em></h2></div><p>Откройте демо, чтобы полистать приглашение, включить музыку и попробовать форму гостя.</p></div>
      <div className={s.grid}>{editorialThemes.map((theme,i)=>{
        const [n,name,summary,first,second]=notes[i];
        return <article className={s.card} key={theme.slug}>
          <Link href={`/demo/${theme.slug}`} aria-label={`Демо: ${name}`}>
            <div className={s.cardVisual}><InvitationCover compact theme={theme.code} partnerOneName={first} partnerTwoName={second} weddingDate="2027-08-14" photo={i===1?"/vowly/editorial-couple.webp":null}/></div>
            <div className={s.cardLine}><span>{n} /</span><h3>{name}</h3><ArrowUpRight size={20}/></div>
          </Link>
          <p>{summary}</p>
          <Link href={`/create?theme=${theme.slug}`} className={s.choose}>Выбрать шаблон <ArrowRight size={15}/></Link>
        </article>})}</div>
    </section>
    <section className={s.steps}>
      <div className={s.sectionHead}><div><p>02 / КОНСТРУКТОР</p><h2>Ваш день.<br/><em>Ваши правила.</em></h2></div><p>Соберите всё с телефона: никаких анкет перед тем, как увидеть результат.</p></div>
      <ol>
        <li><span>01</span><h3>Выберите основу</h3><p>Имена и дата сразу появятся на обложке.</p></li>
        <li><span>02</span><h3>Оставьте нужное</h3><p>Настройте программу, место, дресс-код и музыку. Лишние блоки можно убрать.</p></li>
        <li><span>03</span><h3>Отправьте ссылку</h3><p>Гости ответят с телефона. Ответы придут в ваш кабинет.</p></li>
      </ol>
      <Link href="/create" className={s.primary}>К первому приглашению <ArrowRight size={17}/></Link>
    </section>
    <footer className={s.footer}><Link href="/" className={s.brand}>vowly<span>.</span></Link><Link href="/privacy">О данных</Link><Link href="/dashboard">Мои приглашения <ArrowUpRight size={14}/></Link></footer>
  </main>;
}
