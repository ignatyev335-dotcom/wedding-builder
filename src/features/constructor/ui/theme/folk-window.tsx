"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import type { CoverFocus, CoverLayoutCode, FontCode, LanguageCode } from "@/entities/wedding/model";
import { getCoverFontStyle } from "@/features/constructor/lib/design-theme-style";
import s from "./folk-window.module.css";

const words = {
  RU: { chapter:"Свадебное приглашение", after:"Спасибо, что были с нами", open:"Открыть ставни", close:"Прикрыть ставни", portrait:"Фотография пары" },
  EN: { chapter:"A wedding invitation", after:"Thank you for joining us", open:"Open the shutters", close:"Close the shutters", portrait:"Portrait of the couple" },
  ZH: { chapter:"婚礼邀请函", after:"感谢您的到来", open:"打开窗板", close:"关上窗板", portrait:"新人合照" },
};

export function FolkSprig({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 96 114" aria-hidden="true" fill="currentColor">
    <path d="M47 109C48 85 61 63 58 22M50 95C33 80 24 61 23 43M52 87C70 75 78 54 81 37"
      stroke="currentColor" strokeWidth="2.1" fill="none" strokeLinecap="round"/>
    <path d="M58 62C42 58 34 44 39 34C50 35 59 44 58 62ZM56 72C75 68 84 54 82 48C70 47 61 55 56 72ZM40 84C24 82 18 73 15 64C27 61 40 71 40 84ZM49 101C57 87 70 84 80 86C76 97 64 103 49 101ZM31 70C34 57 29 48 21 43C15 51 20 64 31 70Z"/>
    <circle cx="56" cy="21" r="7"/><circle cx="67" cy="18" r="5"/><circle cx="61" cy="9" r="4"/>
    <circle cx="18" cy="36" r="5"/><circle cx="27" cy="31" r="5"/><circle cx="19" cy="23" r="4"/>
    <circle cx="77" cy="35" r="5"/><circle cx="86" cy="28" r="5"/><circle cx="83" cy="19" r="3.5"/>
  </svg>;
}

function Bird() {
  return <svg viewBox="0 0 120 102" aria-hidden="true" fill="currentColor">
    <path d="M41 76C59 85 83 75 88 58C94 43 90 34 92 32L110 30 95 25C91 13 76 12 70 24C67 30 67 37 63 42C48 37 35 37 27 30C19 23 14 14 8 13C9 35 26 52 39 58C26 57 14 50 4 46C9 63 26 70 41 72L26 86 37 91 55 81 63 90 69 84 64 76Z"/>
    <path d="M45 51C55 64 67 65 79 53M51 53C61 60 69 58 75 51" fill="none" stroke="var(--folk-paper)" strokeWidth="1.5" strokeLinecap="round"/>
    <circle cx="84" cy="26" r="1.8" fill="var(--folk-paper)"/>
    <path d="M53 82l-5 11h10M65 80l-1 13h8" fill="none" stroke="currentColor" strokeWidth="2"/>
  </svg>;
}

function Crest() {
  return <svg className={s.crest} viewBox="0 0 320 88" aria-hidden="true">
    <path d="M2 85V68H20C63 67 93 9 160 4C227 9 257 67 300 68H318V85Z" fill="currentColor"/>
    <path d="M10 77H24C80 71 108 17 160 15C212 17 240 71 296 77H310M38 77H282"
      stroke="var(--folk-paper)" strokeWidth="1.4" fill="none"/>
    <g fill="var(--folk-paper)">
      <path d="M160 71C156 55 146 48 133 46C136 56 140 64 153 68C137 66 124 59 113 62C120 75 139 77 160 71C181 77 200 75 207 62C196 59 183 66 167 68C180 64 184 56 187 46C174 48 164 55 160 71Z"/>
      <path d="M160 64C150 55 149 42 160 34C171 42 170 55 160 64Z"/><circle cx="160" cy="27" r="3"/>
      <path d="M27 68l6 5-6 5-6-5ZM293 68l6 5-6 5-6-5Z"/>
    </g>
  </svg>;
}

function Wing({ right = false }: { right?: boolean }) {
  return <span className={right ? s.right : s.left} aria-hidden="true">
    <span className={s.carving}><FolkSprig/><Bird/><FolkSprig/></span>
  </span>;
}

type Props = {
  first: string; second: string; dateText: string; weddingDate: string; language: LanguageCode;
  photo?: string | null; mobilePhoto?: string | null; coverFocusDesktop?: CoverFocus | null; coverFocusMobile?: CoverFocus | null;
  coverFont?: FontCode | null; coverLayout?: CoverLayoutCode;
  venueName?: string; compact?: boolean; postWedding?: boolean;
};
function position(box: CoverFocus | null | undefined) {
  return box ? (100 * (box.x + box.width / 2)) + "% " + (100 * (box.y + box.height / 2)) + "%" : "50% 40%";
}

export function FolkWindow({ first, second, dateText, weddingDate, language, photo, mobilePhoto,
  coverFocusDesktop, coverFocusMobile, coverFont, coverLayout, venueName, compact, postWedding }: Props) {
  const [unlocked, setUnlocked] = useState(false);
  const t = words[language];
  const image = photo || mobilePhoto;
  const open = Boolean(unlocked || compact || postWedding);
  const Wrapper = compact ? "span" : "div";
  const Title = compact ? "span" : "h1";
  const names = first || second;
  const long = Math.max(first.length, second.length);
  const style = {
    ...getCoverFontStyle(coverFont),
    "--folk-focus-d": position(photo ? coverFocusDesktop : coverFocusMobile),
    "--folk-focus-m": position(mobilePhoto ? coverFocusMobile : coverFocusDesktop),
    "--folk-name-size": Math.min(1, Math.max(.54, 9.5 / Math.max(1,long))),
  } as CSSProperties;
  return <Wrapper className={s.cover} data-invitation-cover="red-window" data-folk-shutters={open ? "open" : "closed"}
    data-compact={compact || undefined} data-own-unmarked={Boolean(image && !image.split("?")[0].endsWith("/vowly/folk/portrait.webp") && !coverFocusDesktop && !coverFocusMobile) || undefined} data-art-layout={coverLayout} data-cover-font={coverFont} style={style}>
    {!compact && <noscript><style>{'[data-invitation-cover="red-window"] :is([data-folk-hinges],[data-folk-toggle]){display:none}'}</style></noscript>}
    <span className={s.strap}>{postWedding ? t.after : t.chapter}</span>
    <Wrapper className={s.form}>
      <FolkSprig className={s.branch}/><FolkSprig className={s.branchRight}/>
      <Wrapper className={s.frame}>
        <Crest/>
        <Wrapper className={s.lintel} aria-hidden="true"/>
        <Wrapper className={s.pane}>
          {image ? <picture data-cover-portrait="true">
            {mobilePhoto && mobilePhoto !== image && <source media="(max-width: 767px)" srcSet={mobilePhoto}/>}
            <Image src={image} alt={open && !compact ? t.portrait : ""} width={920} height={1120} unoptimized
              loading={compact ? "lazy" : "eager"} fetchPriority={compact ? "auto" : "high"}/>
          </picture> : <span className={s.mark} aria-hidden="true"><Bird/></span>}
          {!compact && !postWedding && <span className={s.wings} data-folk-hinges=""><Wing/><Wing right/></span>}
        </Wrapper>
        <Wrapper className={s.sill} aria-hidden="true"/>
      </Wrapper>
      {!compact && !postWedding && <button className={s.trigger} data-folk-toggle="" type="button" aria-expanded={open} onClick={() => setUnlocked(!open)}>
        <span aria-hidden="true">✦</span>{open ? t.close : t.open}<span aria-hidden="true">✦</span>
      </button>}
    </Wrapper>
    <Wrapper className={s.inscription}>
      <Title className={s.title}>
        {names ? <><span dir="auto">{first}</span>{first && second && <i>{language === "RU" ? "да" : "&"}</i>}<span dir="auto">{second}</span></> : <span>{t.chapter}</span>}
      </Title>
      <time dateTime={weddingDate || undefined}>{dateText}</time>
      {venueName && !compact && !postWedding && <span className={s.place}>{venueName}</span>}
    </Wrapper>
  </Wrapper>;
}
