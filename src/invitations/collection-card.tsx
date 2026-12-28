import type { DemoCover } from "@/features/onboarding/lib/demo-content";
import { displayDate } from "@/features/landing/try-on";
import { Names } from "./interactive-scenes";
import s from "./collection-card.module.css";

type Props = {
  slug: string;
  cover: Pick<DemoCover, "first" | "second" | "date">;
  miniature?: boolean;
};

// A catalogue print deliberately accepts no demonstration or portrait photos.
export function CollectionCard({slug, cover, miniature}: Props) {
  const date = displayDate(cover.date, "");
  return <span className={s.sheet} data-print={slug} data-mini={miniature || undefined} aria-hidden="true">
    <span className={s.face}>
      <span className={s.art}/>
      {!miniature && <>
        <Names s={s} couple={[cover.first,cover.second]}/>
        {date && <time className={s.date} dateTime={cover.date}>{date}</time>}
      </>}
    </span>
  </span>;
}
