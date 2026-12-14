import Link from "next/link";
import { ArrowUpRight, ZoomIn, ZoomOut } from "lucide-react";

import { defaultPhotoComposer } from "@/features/constructor/lib/photo-composer";
import { InvitationCover } from "@/features/constructor/ui/theme/invitation-cover";
import { catalogThemes, designCues } from "@/features/onboarding/lib/design-cues";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { isFolkCollectionTheme, isPhotoTheme, type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import s from "./template-gallery.module.css";

const portraits = catalogThemes.filter(({ code }) => isPhotoTheme(code));
const illustrations = catalogThemes.filter(({ code }) => !isPhotoTheme(code));
const folk = portraits.filter(({ code }) => isFolkCollectionTheme(code));
const otherPortraits = portraits.filter(({ code }) => !isFolkCollectionTheme(code));

function Edition({ theme, inCollection = false }: { theme: EditorialTheme; inCollection?: boolean }) {
  const Heading = inCollection ? "h5" : "h4";
  const demo = makeEditorialDemo(theme);
  const title = `title-${theme.slug}`;
  return (
    <article id={`style-${theme.slug}`} className={s.edition} aria-labelledby={title}
      data-style={theme.slug} data-photo-required={isPhotoTheme(theme.code)}>
      <div className={s.print} aria-hidden="true">
        <InvitationCover compact theme={theme.code} partnerOneName={demo.partnerOneName}
          partnerTwoName={demo.partnerTwoName} weddingDate={demo.weddingDate} venueName={demo.venueName}
          photo={demo.coverPhoto} mobilePhoto={demo.heroImageMobile} composerDevice="mobile"
          photoComposer={theme.code === "EDITORIAL" ? defaultPhotoComposer : undefined} />
      </div>
      <Heading id={title}>{theme.name}</Heading>
      <p>{designCues[theme.code]}</p>
      <div className={s.actions}>
        <Link href={`/demo/${theme.slug}`} prefetch={false} aria-label={`Пример приглашения «${theme.name}»`}
          className={s.example}>Пример <ArrowUpRight size={16} aria-hidden /></Link>
        <Link href={`/create?theme=${theme.slug}`} prefetch={false} aria-label={`Выбрать шаблон «${theme.name}»`}
          className={s.choose}>Выбрать</Link>
      </div>
    </article>
  );
}

export function TemplateGallery() {
  return (
    <section className={s.gallery} id="templates" aria-labelledby="gallery-title" data-product-section="designs">
      <header className={s.intro}>
        <h2 id="gallery-title">Выберите шаблон</h2>
        <p>Нажмите на обложку, чтобы увидеть приглашение целиком.</p>
      </header>

      <div className={s.tools}>
        <nav aria-label="Шаблоны по типу обложки">
          <a href="#templates" className={s.all}>Все <span>{catalogThemes.length}</span></a>
          <a href="#with-photo" className={s.withPhoto}>С фото <span>{portraits.length}</span></a>
          <a href="#without-photo" className={s.withoutPhoto}>Без фото <span>{illustrations.length}</span></a>
        </nav>
        <label className={s.size}>
          <input type="checkbox" aria-label="Крупные обложки" />
          <ZoomIn size={20} aria-hidden />
          <ZoomOut size={20} aria-hidden />
          <span>Крупные обложки</span>
        </label>
      </div>

      <section id="with-photo" className={s.portraits} aria-labelledby="portraits-title">
        <div className={s.pair}>
          <header className={s.description}>
            <h3 id="portraits-title">С вашей фотографией</h3>
            <p>Соберите обложку в «Фотостудии» или выберите готовое оформление. Своё фото добавите в редакторе.</p>
          </header>
          <div className={s.grid}>
            {otherPortraits.map((theme) => <Edition key={theme.slug} theme={theme} />)}
          </div>
        </div>
        <section id="folk-collection" className={s.folk} aria-labelledby="folk-collection-title">
          <div className={s.folkTitle}>
            <h4 id="folk-collection-title">Русская коллекция</h4>
            <p>Резное дерево, лаковая роспись, морозное стекло и свадебная вышивка.</p>
          </div>
          <div className={s.grid}>{folk.map((theme) => <Edition key={theme.slug} theme={theme} inCollection />)}</div>
        </section>
      </section>
      <section id="without-photo" className={`${s.illustrations} ${s.pair}`} aria-labelledby="illustrations-title">
        <header className={s.description}>
          <h3 id="illustrations-title">С иллюстрацией</h3>
          <p>Нужны только ваши имена и дата свадьбы.</p>
        </header>
        <div className={s.grid}>
          {illustrations.map((theme) => <Edition key={theme.slug} theme={theme} />)}
        </div>
      </section>
    </section>
  );
}
