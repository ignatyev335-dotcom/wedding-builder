"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";

import type { LanguageCode, PersonalizedGuest } from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { RsvpQuestionnaire } from "./rsvp-questionnaire";
import { RsvpSuccessActions } from "./rsvp-success-actions";
import s from "./villa-narrative-rsvp.module.css";

type Props = {
  id?: string;
  tabIndex?: number;
  "data-chapter"?: string;
  language: LanguageCode;
  isPublic?: boolean;
  rehearsalLanguage?: LanguageCode;
  personalizedGuest?: PersonalizedGuest | null;
  walletAvailable?: boolean;
};

const copy = {
  RU: {
    title: "Подтвердите, пожалуйста, ваше присутствие",
    previous: "Вы уже ответили",
    edit: "Вы можете изменить свой ответ.",
    saved: "Ответ на приглашение",
  },
  EN: {
    title: "Please let us know if you can join us",
    previous: "You’ve already replied",
    edit: "You can still change your response.",
    saved: "Your RSVP",
  },
  ZH: {
    title: "请确认您是否出席婚礼",
    previous: "您已回复",
    edit: "您仍可以修改回复。",
    saved: "您的回复",
  },
};

export function VillaOliveBranch({ className }: { className?: string }) {
  return <Image className={className} src="/vowly/villa/narrative-olive.webp" alt="" aria-hidden="true"
    width={540} height={360} unoptimized draggable={false} />;
}

// A different invitation or personal link gets its own receipt. Language
// changes within the same invitation must not reset partially entered answers.
export function VillaNarrativeRsvp(props: Props) {
  const site = useWeddingStore(state => state.siteId);
  const live = Boolean(props.isPublic && !props.rehearsalLanguage && site !== "quiz-draft");
  return <ReplySheet key={JSON.stringify([site, props.personalizedGuest?.id, live])} {...props} isPublic={live} />;
}

type Reply =
  | { view: "form"; guest: PersonalizedGuest | null }
  | { view: "previous" | "receipt"; guest: PersonalizedGuest };

function ReplySheet({
  id, tabIndex, "data-chapter": chapter, language, isPublic, rehearsalLanguage, personalizedGuest = null, walletAvailable,
}: Props) {
  const slug = useWeddingStore(state => state.slug);
  const errorText = useWeddingStore(state => state.platformContent.errorText);
  const [reply, setReply] = useState<Reply>(() =>
    isPublic && personalizedGuest && personalizedGuest.status !== "PENDING"
      ? { view: "previous", guest: personalizedGuest }
      : { view: "form", guest: personalizedGuest });
  const locale = rehearsalLanguage ?? language;
  const t = copy[locale];
  const heading = useId();
  const sheet = useRef<HTMLDivElement>(null);

  function switchTo(next: Reply) {
    setReply(next);
    // A long questionnaire can shrink to a single sheet. Anchor keyboard
    // and screen-reader users to the new state, never on the initial visit.
    requestAnimationFrame(() => {
      const node = sheet.current;
      if (!node) return;
      node.focus({ preventScroll: true });
      const { top } = node.getBoundingClientRect();
      if (top < 0 || top > window.innerHeight * .4) {
        node.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
  }

  return (
    <section id={id} tabIndex={tabIndex} className={s.stage} data-vowly-block="RSVP" data-chapter={chapter}
      aria-labelledby={heading} data-villa-prior={reply.view === "previous" ? "" : undefined}>
      <div className={s.letter} ref={sheet} role="group" aria-labelledby={heading} tabIndex={-1}>
        <VillaOliveBranch className={s.sprig} />
        <VillaOliveBranch className={s.twig} />
        <h2 className={s.heading} id={heading}>
          {reply.view === "previous" ? t.previous : reply.view === "receipt" ? t.saved : t.title}
        </h2>
        {reply.view === "previous" && <p className={s.hint}>{t.edit}</p>}
        {reply.view === "form" ? (
          <RsvpQuestionnaire villa isPublic={isPublic} languageOverride={locale}
            personalizedGuest={reply.guest} fallbackErrorText={errorText}
            onComplete={(guest, state) => switchTo({ view: state === "sent" ? "receipt" : "form", guest })} />
        ) : (
          <RsvpSuccessActions villa walletAvailable={walletAvailable}
            magicToken={reply.guest.magicToken} slug={slug} language={locale}
            attending={reply.guest.status === "ACCEPTED"}
            onEdit={() => switchTo({ view: "form", guest: reply.guest })}
            onAnother={personalizedGuest ? undefined : () => switchTo({ view: "form", guest: null })} />
        )}
      </div>
    </section>
  );
}
