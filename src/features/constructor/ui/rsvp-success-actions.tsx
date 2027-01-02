"use client";

import { CalendarPlus, LoaderCircle, WalletCards } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { LanguageCode } from "@/entities/wedding/model";
import { revealResponse } from "@/features/constructor/lib/reveal-response";
import { canonicalInvitationLink } from "@/features/guests/guest-tools";

const copy = {
  RU: {
    confirmation: "Подтверждение", declined: "Спасибо, что дали знать.",
    saved: "Ответ сохранён", thanks: "Спасибо! Мы получили ваш ответ.",
    hint: "По личной ссылке можно изменить ответ. Сохраните её только для себя.",
    copyLink: "Скопировать личную ссылку", copied: "Ссылка скопирована",
    manual: "Скопируйте личную ссылку вручную", edit: "Изменить ответ", another: "Добавить ещё гостя",
    saveDate: "Сохраните дату свадьбы", calendar: "Добавить в календарь",
    wallet: "Добавить в Apple Wallet", walletError: "Apple Wallet временно недоступен.",
  },
  EN: {
    confirmation: "Confirmation", declined: "Thank you for letting us know.",
    saved: "Response saved", thanks: "Thank you! The couple has received your RSVP.",
    hint: "Save your private link to change your response later. Please don’t share it with others.",
    copyLink: "Copy private link", copied: "Link copied", manual: "Copy your private link manually",
    edit: "Edit response", another: "Add another guest", saveDate: "Save the wedding date",
    calendar: "Add to calendar", wallet: "Add to Apple Wallet", walletError: "Apple Wallet is unavailable right now.",
  },
  ZH: {
    confirmation: "确认", declined: "谢谢您告知您的决定。",
    saved: "回复已保存", thanks: "谢谢！新人已收到您的回复。",
    hint: "请保存专属链接，方便日后修改回复。请勿转发给他人。",
    copyLink: "复制专属链接", copied: "链接已复制", manual: "请手动复制专属链接",
    edit: "修改回复", another: "添加另一位宾客", saveDate: "记下婚礼日期",
    calendar: "添加到日历", wallet: "添加到 Apple 钱包", walletError: "Apple 钱包暂时不可用。",
  },
};

type Props = {
  villa?: boolean;
  compactAttendance?: boolean;
  walletAvailable?: boolean;
  magicToken: string;
  slug?: string;
  language: LanguageCode;
  attending: boolean;
  onEdit: () => void;
  onAnother?: () => void;
};

export function RsvpSuccessActions({ villa, compactAttendance, walletAvailable, magicToken, slug, language, attending, onEdit, onAnother }: Props) {
  const t = copy[language];
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");

  const notice = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (compactAttendance) return revealResponse(notice, "center");
  }, [compactAttendance]);

  // The common URL has no way to recover this answer after reload. Only copy
  // on request: no storage, history rewrite, analytics or third-party share URL.
  async function copyPrivateLink() {
    const url = canonicalInvitationLink(window.location.origin, slug, magicToken);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setManualLink("");
      setCopied(true);
    } catch {
      setCopied(false);
      setManualLink(url);
    }
  }

  return (
    <div className="rsvp-success" data-rsvp-confirmation={compactAttendance || undefined}>
      <div role="status" ref={notice} tabIndex={compactAttendance ? -1 : undefined}>
        {villa && <span data-villa-caption="">{t.confirmation}</span>}
        <strong>{t.saved}</strong>
        <p>{(villa || compactAttendance) && !attending ? t.declined : t.thanks}</p>
      </div>
      {onAnother && slug && (
        <div className="rsvp-success-tools">
          <p>{t.hint}</p>
          <button type="button" onClick={() => void copyPrivateLink()} aria-live="polite">
            {copied ? t.copied : t.copyLink}
          </button>
          {manualLink && (
            <label className="grid min-w-0 gap-2">
              <span>{t.manual}</span>
              <input className="min-w-0 w-full rounded border p-2" readOnly value={manualLink}
                onFocus={(event) => event.currentTarget.select()} />
            </label>
          )}
        </div>
      )}
      {attending && <CalendarActions magicToken={magicToken} language={language} walletAvailable={walletAvailable} />}
      <button type="button" onClick={onEdit}>{t.edit}</button>
      {onAnother && <button type="button" onClick={onAnother}>{t.another}</button>}
    </div>
  );
}

function CalendarActions({ magicToken, language, walletAvailable }: Pick<Props, "magicToken" | "language" | "walletAvailable">) {
  const t = copy[language];
  const [isLoadingWallet, setIsLoadingWallet] = useState(false);
  const [walletError, setWalletError] = useState(false);
  const baseUrl = `/api/guests/${encodeURIComponent(magicToken)}`;

  const downloadWalletPass = async () => {
    setIsLoadingWallet(true);
    setWalletError(false);

    try {
      const response = await fetch(`${baseUrl}/wallet`);
      if (!response.ok) throw new Error();

      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "wedding-invitation.pkpass";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setWalletError(true);
    } finally {
      setIsLoadingWallet(false);
    }
  };

  return (
    <div className="rsvp-success-tools">
      <p>{t.saveDate}</p>
      <div>
        <a href={`${baseUrl}/calendar`}>
          <CalendarPlus size={16} />
          {t.calendar}
        </a>
        <a href={`${baseUrl}/calendar?provider=google`} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
        {walletAvailable && (
          <button
            type="button"
            disabled={isLoadingWallet}
            onClick={() => void downloadWalletPass()}
          >
            {isLoadingWallet ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <WalletCards size={16} />
            )}
            {t.wallet}
          </button>
        )}
      </div>
      {walletError && <small role="alert">{t.walletError}</small>}
    </div>
  );
}
