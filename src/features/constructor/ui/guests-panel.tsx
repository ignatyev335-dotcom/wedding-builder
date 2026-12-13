"use client";

import {
  Check,
  Copy,
  Download,
  Plus,
  Settings2,
  Tag,
  Trash2,
  type LucideIcon,
  UserRoundPlus,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type {
  AlcoholPreferenceCode,
  CustomQuestion,
  GuestResponse,
  GuestTagCode,
  LanguageCode,
  RsvpQuestionKey,
  TransportPreferenceCode,
} from "@/entities/wedding/model";
import { guestTagCodes } from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";

import { shareableGuestLink, csvRows, guestStats } from "@/features/guests/guest-tools";

type GuestFilter = "ALL" | "ACCEPTED" | "DECLINED" | "PENDING";

type ConstructorGuest = GuestResponse & {
  inviteLanguage?: LanguageCode | string | null;
};

type GuestFormState = {
  name: string;
  phone: string;
  inviteLanguage: LanguageCode;
  isCouple: boolean;
  partnerName: string;
  tags: GuestTagCode[];
};

const emptyGuestForm: GuestFormState = {
  name: "",
  phone: "",
  inviteLanguage: "RU",
  isCouple: false,
  partnerName: "",
  tags: [],
};

const languageLabels: Record<LanguageCode, string> = {
  RU: "Русский",
  EN: "English",
  ZH: "中文",
};

const statusLabels: Record<GuestResponse["status"], string> = {
  PENDING: "Ждем ответ",
  ACCEPTED: "Придет",
  DECLINED: "Не придет",
};

const statusStyles: Record<GuestResponse["status"], string> = {
  PENDING: "bg-stone-100 text-stone-600",
  ACCEPTED: "bg-emerald-50 text-emerald-700",
  DECLINED: "bg-rose-50 text-rose-700",
};

const tagLabels: Record<GuestTagCode, string> = {
  FAMILY: "Семья",
  FRIENDS: "Друзья",
  COLLEAGUES: "Коллеги",
};

const alcoholLabels: Record<AlcoholPreferenceCode, string> = {
  WINE: "Вино",
  CHAMPAGNE: "Шампанское",
  STRONG: "Крепкий алкоголь",
  NONE: "Не пьет",
};

const transportLabels: Record<TransportPreferenceCode, string> = {
  TRANSFER: "Нужен трансфер",
  OWN_CAR: "На своей машине",
  SELF: "Доберется сам",
};

const foodLabels: Record<string, string> = {
  MEAT: "Мясо",
  FISH: "Рыба",
  VEGAN: "Веган",
};

const rsvpQuestionOptions: Array<{
  key: RsvpQuestionKey;
  title: string;
  description: string;
}> = [
  {
    key: "plusOne",
    title: "Гость со спутником",
    description: "Показывать вопрос про +1 и имя спутника.",
  },
  {
    key: "food",
    title: "Меню и аллергии",
    description: "Мясо, рыба, веганское меню и важные ограничения по еде.",
  },
  {
    key: "alcohol",
    title: "Бар и напитки",
    description: "Вино, шампанское, крепкий алкоголь или свадьба без алкоголя.",
  },
  {
    key: "transport",
    title: "Трансфер",
    description: "Помогает заранее понять, кому нужна помощь с дорогой.",
  },
  {
    key: "music",
    title: "Музыкальное пожелание",
    description: "Гости смогут предложить трек, под который хотят танцевать.",
  },
];

const questionPresets: Array<Pick<CustomQuestion, "title" | "type" | "options">> = [
  {
    title: "Будете ли вы с детьми?",
    type: "OPTIONS",
    options: ["Да", "Нет"],
  },
  {
    title: "Нужен ли детский стул?",
    type: "OPTIONS",
    options: ["Да", "Нет", "Пока не знаю"],
  },
  {
    title: "Нужен ли трансфер обратно после банкета?",
    type: "OPTIONS",
    options: ["Да", "Нет"],
  },
  {
    title: "Есть ли важные пожелания организатору?",
    type: "TEXT",
    options: [],
  },
];

function makeQuestionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `question-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toggleTag(tags: GuestTagCode[], tag: GuestTagCode) {
  return tags.includes(tag)
    ? tags.filter((item) => item !== tag)
    : [...tags, tag];
}

function getAlcoholText(values?: AlcoholPreferenceCode[] | null) {
  if (!values?.length) return "не указано";
  return values.map((item) => alcoholLabels[item]).join(", ");
}

function getFoodText(value?: string | null) {
  if (!value) return "не указано";
  return foodLabels[value] ?? value;
}

function getTransportText(value?: TransportPreferenceCode | null) {
  if (!value) return "не указано";
  return transportLabels[value];
}

function getLanguageText(value?: string | null) {
  if (!value) return languageLabels.RU;
  return languageLabels[value as LanguageCode] ?? languageLabels.RU;
}

function downloadCsv(guests: ConstructorGuest[], questions: CustomQuestion[]) {
  const csv = csvRows(guests, questions);
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "vowly-guests.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function GuestsPanel({ onPublish }: { onPublish?: () => void } = {}) {
  const {
    siteId, status, language, customQuestions, rsvpQuestionSettings, setCustomQuestions,
    setRsvpQuestionSetting, setGuests, updateGuest,
  } = useWeddingStore();
  const guests: ConstructorGuest[] = useWeddingStore((state) => state.guests);
  const linksReady = status === "PUBLISHED";
  const api = siteId && siteId !== "quiz-draft"
    ? "/api/wedding-sites/" + encodeURIComponent(siteId) + "/guests" : null;
  const [guestForm, setGuestForm] = useState<GuestFormState>({ ...emptyGuestForm, inviteLanguage: language });
  const [bulkGuests, setBulkGuests] = useState("");
  const [filter, setFilter] = useState<GuestFilter>("ALL");
  const [search, setSearch] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [manualLink, setManualLink] = useState<{ id: string; url: string } | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(api));
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState("");

  const questionById = useMemo(() => new Map(
    customQuestions.map((question) => [question.id, question.title || "Дополнительный вопрос"]),
  ), [customQuestions]);
  const counts = useMemo(() => guestStats(guests), [guests]);
  const filteredGuests = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return guests.filter((guest) =>
      (filter === "ALL" || guest.status === filter) &&
      [guest.name, guest.partnerName, guest.plusOneName, guest.phone]
        .some((value) => value?.toLocaleLowerCase().includes(term)),
    );
  }, [filter, guests, search]);

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    async function loadGuests(url: string) {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error();
        const data = (await response.json()) as { guests: ConstructorGuest[] };
        if (!controller.signal.aborted && useWeddingStore.getState().siteId === siteId) {
          setGuests(data.guests);
        }
      } catch {
        if (!controller.signal.aborted) setError("Не удалось обновить список гостей. Повторите попытку.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    void loadGuests(api);
    return () => controller.abort();
  }, [api, refresh, setGuests, siteId]);

  async function createGuests(batch: boolean) {
    if (isLoading) return;
    if (!api) {
      setError("Сохраните приглашение, прежде чем добавлять гостей.");
      return;
    }
    const names = bulkGuests.split("\n").map((item) => item.trim()).filter(Boolean);
    if (batch && (!names.length || names.length > 100)) {
      setError("Добавляйте от 1 до 100 приглашений за раз.");
      return;
    }
    if (!batch && (!guestForm.name.trim() || (guestForm.isCouple && !guestForm.partnerName.trim()))) {
      setError(guestForm.name.trim() ? "Укажите имя второго гостя." : "Введите имя гостя.");
      return;
    }
    const payload = batch ? {
      guests: names.map((entry) => {
        const [name, ...partner] = entry.split(/\s*\+\s*/);
        return { name, isCouple: partner.length > 0, partnerName: partner.join(" + "), inviteLanguage: guestForm.inviteLanguage };
      }),
    } : {
      ...guestForm, phone: guestForm.phone.trim() || null,
      partnerName: guestForm.isCouple ? guestForm.partnerName.trim() : null,
    };
    setIsLoading(true);
    setError(null);
    setNotice("");
    try {
      const response = await fetch(api, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result = await response.json() as { guest?: ConstructorGuest; guests?: ConstructorGuest[]; error?: string };
      if (!response.ok || !(result.guest || result.guests)) {
        setError(result.error || "Не удалось добавить гостей.");
        return;
      }
      if (useWeddingStore.getState().siteId !== siteId) return;
      const created = result.guests ?? (result.guest ? [result.guest] : []);
      setGuests([...created, ...useWeddingStore.getState().guests]);
      setNotice("Добавлено приглашений: " + created.length + (linksReady ? ". Ссылки доступны в списке ниже." : ". Ссылки станут доступны после публикации."));
      if (batch) setBulkGuests("");
      else setGuestForm({ ...emptyGuestForm, inviteLanguage: guestForm.inviteLanguage });
      setFilter("ALL");
      setSearch("");
    } catch {
      setError("Нет подтверждения от сервера. Обновите список перед повтором.");
    } finally {
      setIsLoading(false);
    }
  }

  async function updateGuestTags(guest: ConstructorGuest, tag: GuestTagCode) {
    if (!api || isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(api, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guestId: guest.id, tags: toggleTag(guest.tags ?? [], tag) }),
      });
      if (!response.ok) throw new Error();
      const saved = await response.json() as { guest: ConstructorGuest };
      if (useWeddingStore.getState().siteId === siteId) updateGuest(saved.guest);
    } catch {
      setError("Не удалось обновить теги. Повторите попытку.");
    } finally {
      setIsLoading(false);
    }
  }

  async function copyGuestLink(guest: ConstructorGuest) {
    const current = useWeddingStore.getState();
    if (current.status !== "PUBLISHED") {
      setError("Сначала опубликуйте приглашение, чтобы гости могли открыть ссылку.");
      return;
    }
    const link = shareableGuestLink(current.status, window.location.origin, current.slug, guest.magicToken);
    if (!guest.magicToken || !link) {
      setError("У этого гостя пока нет персональной ссылки.");
      return;
    }
    setManualLink(null);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedToken(guest.magicToken);
      window.setTimeout(() => setCopiedToken((current) => current === guest.magicToken ? null : current), 1800);
    } catch {
      setManualLink({ id: guest.id, url: link });
    }
  }

  // Site content, including question settings, belongs to the editor's single autosave queue.
  // Guest records above use their own authenticated endpoint and never enter a public snapshot.
  function addQuestion(preset?: Pick<CustomQuestion, "title" | "type" | "options">) {
    if (customQuestions.length >= 5) return;
    setCustomQuestions([...customQuestions, {
      id: makeQuestionId(), title: preset?.title ?? "Новый вопрос",
      type: preset?.type ?? "TEXT", options: preset?.options ?? [],
    }]);
  }

  function updateQuestion(id: string, patch: Partial<CustomQuestion>) {
    setCustomQuestions(customQuestions.map((question) =>
      question.id === id ? { ...question, ...patch } : question,
    ));
  }

  function removeQuestion(id: string) {
    setCustomQuestions(customQuestions.filter((question) => question.id !== id));
  }

  return (
    <section className="constructor-section animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out">
      <div className="space-y-3">
        <p className="section-kicker">Приглашения</p>
        <h1 className="font-display text-4xl leading-tight tracking-tight text-stone-950 md:text-5xl">
          Ваши любимые гости
        </h1>
        <p className="max-w-2xl text-base leading-7 text-stone-600">
          Добавьте гостей, настройте вопросы и отправьте каждому персональную
          ссылку. В подсчёте мест учтены пары и подтверждённые спутники.
        </p>
      </div>

      {error ? (
        <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 px-5 py-4 text-base text-rose-700">
          {error}
        </div>
      ) : null}

      {api && !linksReady && (
        <div data-guest-publication-note className="flex flex-wrap items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-sm">
          <p>Список гостей можно подготовить заранее. Персональные ссылки заработают после публикации.</p>
          {onPublish && <button type="button" className="secondary-action" onClick={onPublish}>К публикации</button>}
        </div>
      )}

      <nav aria-label="Разделы гостей" data-guest-nav>
        {([["add", "Добавить"], ["rsvp", "Анкета"], ["list", "Список"]] as const).map(([id, title]) => (
          <button type="button" key={id} aria-controls={"guest-" + id} onClick={() => {
            const destination = document.getElementById("guest-" + id);
            destination?.focus({ preventScroll: true });
            destination?.scrollIntoView({
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
              block: "start",
            });
          }}>{title}</button>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(
          [
          ["Всего мест", counts.total, Users],
          ["Подтвердили", counts.accepted, Check],
          ["Отказались", counts.declined, Trash2],
          ["Ждём ответ", counts.pending, Copy],
          ] as Array<[string, number, LucideIcon]>
        ).map(([label, value, Icon]) => (
          <div
            className="rounded-[1.75rem] border border-stone-200 bg-white p-5 shadow-sm"
            key={String(label)}
          >
            <Icon className="text-[#51664f]" size={20} />
            <p className="mt-5 text-3xl font-semibold text-stone-950">{value}</p>
            <p className="mt-1 text-sm text-stone-500">{label}</p>
          </div>
        ))}
      </div>

      <section id="guest-add" tabIndex={-1} aria-label="Добавить гостя" className="rounded-[2rem] border border-stone-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f3f5ef] text-[#51664f]">
            <UserRoundPlus size={22} />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-stone-950">Добавить гостя</h2>
            <p className="mt-1 text-base text-stone-600">
              {api ? "Ссылка создаётся сразу. Отправьте её после публикации приглашения." : "Сначала сохраните сайт. В черновике можно настроить вопросы ниже."}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="space-y-2">
            <span className="text-sm font-medium text-stone-600">Имя гостя</span>
            <input
              value={guestForm.name} maxLength={120} required
              onChange={(event) =>
                setGuestForm((state) => ({ ...state, name: event.target.value }))
              }
              placeholder="Александр"
              className="w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base outline-none transition-all duration-200 focus:border-[#51664f]"
            />
          </label>

          <label className="space-y-2">
            <span className="text-sm font-medium text-stone-600">Телефон · необязательно</span>
            <input
              value={guestForm.phone} type="tel" maxLength={30}
              onChange={(event) =>
                setGuestForm((state) => ({ ...state, phone: event.target.value }))
              }
              placeholder="+7 999 123-45-67"
              className="w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base outline-none transition-all duration-200 focus:border-[#51664f]"
            />
          </label>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.3fr]">
          <label className="space-y-2">
            <span className="text-sm font-medium text-stone-600">
              Язык приглашения
            </span>
            <select
              value={guestForm.inviteLanguage}
              onChange={(event) =>
                setGuestForm((state) => ({
                  ...state,
                  inviteLanguage: event.target.value as LanguageCode,
                }))
              }
              className="w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base outline-none transition-all duration-200 focus:border-[#51664f]"
            >
              {Object.entries(languageLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <label className="flex items-center gap-3 text-base font-medium text-stone-800">
              <input
                type="checkbox"
                checked={guestForm.isCouple}
                onChange={(event) =>
                  setGuestForm((state) => ({
                    ...state,
                    isCouple: event.target.checked,
                  }))
                }
                className="h-5 w-5 rounded border-stone-300"
              />
              Пригласить пару по одной ссылке
            </label>

            {guestForm.isCouple ? (
              <input
                value={guestForm.partnerName} maxLength={120} required aria-label="Имя второго гостя"
                onChange={(event) =>
                  setGuestForm((state) => ({
                    ...state,
                    partnerName: event.target.value,
                  }))
                }
                placeholder="Имя спутника или спутницы"
                className="mt-4 w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base outline-none transition-all duration-200 focus:border-[#51664f]"
              />
            ) : null}
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium text-stone-600">Теги</p>
          <div className="flex flex-wrap gap-2">
            {guestTagCodes.map((tag) => {
              const active = guestForm.tags.includes(tag);

              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setGuestForm((state) => ({
                      ...state,
                      tags: toggleTag(state.tags, tag),
                    }))
                  }
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${
                    active
                      ? "border-[#51664f] bg-[#edf3eb] text-[#51664f]"
                      : "border-stone-200 bg-white text-stone-600"
                  }`}
                >
                  <Tag size={14} />
                  {tagLabels[tag]}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void createGuests(false)}
          disabled={isLoading || !api}
          className="primary-action mt-6 w-full whitespace-nowrap"
        >
          <Plus size={18} />
          {guestForm.isCouple ? "Добавить пару" : "Добавить гостя"}
        </button>

        <div className="mt-6 rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-4">
          <label className="space-y-2">
            <span className="text-sm font-medium text-stone-600">
              Добавить списком · до 100 строк
            </span>
            <textarea
              value={bulkGuests}
              onChange={(event) => setBulkGuests(event.target.value)}
              placeholder={"Анна Иванова\nМария Петрова\nИван + Елена"}
              rows={4} maxLength={25000}
              className="w-full resize-none rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base outline-none transition-all duration-200 focus:border-[#51664f]"
            />
            <span className="text-sm text-stone-600">Одно приглашение на строку. Имена пары разделите знаком +.</span>
          </label>
          <button
            type="button"
            onClick={() => void createGuests(true)}
            disabled={isLoading || !api || !bulkGuests.trim()}
            className="secondary-action mt-3 w-full whitespace-nowrap"
          >
            Добавить список
          </button>
        </div>
        {notice && <p className="mt-4 text-sm text-emerald-800" role="status">{notice}</p>}
      </section>

      <section id="guest-rsvp" tabIndex={-1} aria-label="Анкета гостей" className="rounded-[2rem] border border-stone-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="section-kicker">Умный опрос гостей</p>
            <h2 className="mt-2 text-2xl font-semibold text-stone-950">
              Настройки вопросов
            </h2>
            <p className="mt-2 max-w-2xl text-base text-stone-600">
              Включите только то, что нужно вашей свадьбе. Если алкоголя не будет
              или меню не выбирается заранее, просто выключите эти вопросы.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-4 py-2 text-sm font-medium text-stone-600">
            <Settings2 size={16} />
            {customQuestions.length} из 5 своих вопросов
          </div>
        </div>

        <div className="mt-6 grid gap-3">
          {rsvpQuestionOptions.map((option) => {
            const enabled = rsvpQuestionSettings[option.key] !== false;

            return (
              <div
                key={option.key}
                className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-stone-50 p-4"
              >
                <div>
                  <p className="text-base font-semibold text-stone-950">
                    {option.title}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-stone-500">
                    {option.description}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={option.title}
                  onClick={() => setRsvpQuestionSetting(option.key, !enabled)}
                  className={`switch shrink-0 transition-all duration-200 ${
                    enabled ? "is-on" : ""
                  }`}
                >
                  <i />
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-stone-950">Свои вопросы</h3>
              <p className="mt-1 text-sm text-stone-500">
                До 5 вопросов. В каждом можно указать до 6 вариантов ответа.
              </p>
            </div>
            <button
              type="button"
              disabled={customQuestions.length >= 5}
              onClick={() => addQuestion()}
              className="secondary-action whitespace-nowrap"
            >
              <Plus size={16} />
              Добавить вопрос
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {questionPresets.map((preset) => (
              <button
                key={preset.title}
                type="button"
                disabled={customQuestions.length >= 5}
                onClick={() => addQuestion(preset)}
                className="rounded-full border border-stone-200 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-700 transition-all duration-200 hover:border-[#51664f] hover:text-[#51664f]"
              >
                {preset.title}
              </button>
            ))}
          </div>

          {customQuestions.length ? (
            <div className="mt-5 space-y-3">
              {customQuestions.map((question) => (
                <div
                  key={question.id}
                  className="rounded-2xl border border-stone-200 bg-stone-50 p-4"
                >
                  <div className="grid gap-3 md:grid-cols-[1fr_180px_auto]">
                    <input
                      value={question.title} maxLength={240} aria-label="Текст вопроса"
                      onChange={(event) =>
                        updateQuestion(question.id, { title: event.target.value })
                      }
                      className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base outline-none transition-all duration-200 focus:border-[#51664f]"
                    />
                    <select
                      value={question.type} aria-label="Тип ответа"
                      onChange={(event) =>
                        updateQuestion(question.id, {
                          type: event.target.value as CustomQuestion["type"],
                          options:
                            event.target.value === "TEXT"
                              ? []
                              : question.options?.length
                                ? question.options
                                : ["Да", "Нет"],
                        })
                      }
                      className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-base outline-none transition-all duration-200 focus:border-[#51664f]"
                    >
                      <option value="TEXT">Текст</option>
                      <option value="OPTIONS">Варианты</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeQuestion(question.id)}
                      className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-stone-500 transition-all duration-200 hover:text-rose-600"
                      aria-label="Удалить вопрос"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {question.type === "OPTIONS" && (
                    <div className="mt-3 grid gap-2">
                      {question.options.map((option, index) => (
                        <div className="flex items-center gap-2" key={index}>
                          <input
                            aria-label={`Вариант ${index + 1}`}
                            className="w-full min-w-0 rounded-xl border border-stone-200 bg-white px-3 py-2 text-base"
                            value={option}
                            maxLength={120}
                            onChange={(event) => {
                              const options = [...question.options];
                              options[index] = event.target.value;
                              updateQuestion(question.id, { options });
                            }}
                            onBlur={() => {
                              const options = [...question.options];
                              options[index] = option.trim() || "Вариант " + (index + 1);
                              updateQuestion(question.id, { options: [...new Set(options)] });
                            }}
                          />
                          <button
                            type="button" aria-label={`Удалить вариант ${index + 1}`}
                            className="p-3 text-stone-600 disabled:opacity-30"
                            disabled={question.options.length <= 1}
                            onClick={() => updateQuestion(question.id, {
                              options: question.options.filter((_, n) => n !== index),
                            })}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                      {question.options.length < 6 && (
                        <button
                          type="button"
                          className="justify-self-start py-2 text-sm font-medium"
                          onClick={() => {
                            let index = question.options.length + 1;
                            while (question.options.includes("Вариант " + index)) index++;
                            updateQuestion(question.id, { options: [...question.options, "Вариант " + index] });
                          }}
                        >+ Добавить вариант</button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl bg-stone-50 px-4 py-5 text-center text-base text-stone-500">
              Дополнительных вопросов пока нет.
            </div>
          )}
        </div>
      </section>

      <section id="guest-list" tabIndex={-1} aria-label="Список гостей" className="rounded-[2rem] border border-stone-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-stone-950">Список гостей</h2>
            <p className="mt-1 text-base text-stone-600">
              Приглашений: {counts.invitations} · подтвердили: {counts.accepted} из {counts.total} человек.
            </p>
          </div>

          <button
            type="button"
            onClick={() => downloadCsv(guests, customQuestions)}
            disabled={!guests.length}
            className="secondary-action whitespace-nowrap"
          >
            <Download size={16} />
            Скачать CSV
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            aria-label="Поиск по гостям" placeholder="Поиск по имени или телефону"
            className="min-w-0 flex-1 rounded-xl border border-stone-200 px-3 py-2 text-base" />
          <button type="button" className="secondary-action" disabled={!api || isLoading}
            onClick={() => { setError(null); setIsLoading(true); setRefresh((n) => n + 1); }}>
            {isLoading ? "Обновляем…" : "Обновить"}
          </button>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              ["ALL", "Все"],
              ["ACCEPTED", "Придут"],
              ["DECLINED", "Не придут"],
              ["PENDING", "Ждем ответ"],
            ] as Array<[GuestFilter, string]>
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value} onClick={() => setFilter(value)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                filter === value
                  ? "bg-stone-950 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filteredGuests.length ? (
          <div className="mt-6 space-y-4">
            {filteredGuests.map((guest) => {
              const customAnswers = Object.entries(guest.customAnswers ?? {});
              const seats = guestStats([guest]).accepted;
              const secondName = (guest.isCouple ? guest.partnerName : guest.plusOneName) || "Спутник";
              const hasSecondAttendee = guest.isCouple ? guest.attendanceChoice !== "PRIMARY" : guest.hasPlusOne;

              return (
                <article
                  key={guest.id}
                  className="rounded-[1.75rem] border border-stone-200 bg-stone-50 p-4 transition-all duration-200 hover:border-[#51664f]/40 md:p-5"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-xl font-semibold text-stone-950">
                          {guest.name}
                          {guest.partnerName ? ` и ${guest.partnerName}` : guest.plusOneName ? ` + ${guest.plusOneName}` : ""}
                        </h3>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[guest.status]}`}
                        >
                          {guest.status === "ACCEPTED" && seats === 2 ? "Придут оба" : statusLabels[guest.status]}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-stone-500">
                        {guest.phone || "Телефон не указан"} ·{" "}
                        {getLanguageText(guest.inviteLanguage || language)}
                      </p>
                    </div>

                    <button
                      type="button" disabled={!linksReady || !guest.magicToken} data-guest-copy-link
                      onClick={() => void copyGuestLink(guest)}
                      className="secondary-action whitespace-nowrap"
                    >
                      {copiedToken && copiedToken === guest.magicToken ? (
                        <>
                          <Check size={16} />
                          Скопировано
                        </>
                      ) : (
                        <>
                          <Copy size={16} />
                          Ссылка
                        </>
                      )}
                    </button>
                  </div>

                  {linksReady && manualLink?.id === guest.id && (
                    <label className="mt-3 block text-sm">
                      Скопируйте персональную ссылку
                      <input className="mt-2 w-full rounded-lg bg-white p-3" readOnly
                        value={manualLink.url} onFocus={(event) => event.target.select()} />
                    </label>
                  )}
                  {guest.isCouple && guest.status === "ACCEPTED" && seats === 1 && (
                    <p className="mt-3 text-sm">Придёт только {guest.attendanceChoice === "PRIMARY" ? guest.name : guest.partnerName}</p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {guestTagCodes.map((tag) => {
                      const active = guest.tags?.includes(tag);

                      return (
                        <button
                          key={tag}
                          type="button"
                          disabled={isLoading} aria-pressed={active} onClick={() => void updateGuestTags(guest, tag)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                            active
                              ? "border-[#51664f] bg-[#edf3eb] text-[#51664f]"
                              : "border-stone-200 bg-white text-stone-500"
                          }`}
                        >
                          {tagLabels[tag]}
                        </button>
                      );
                    })}
                  </div>

                  {guest.status === "ACCEPTED" ? (
                    <div className="mt-4 grid gap-3 text-sm text-stone-600 md:grid-cols-2">
                      {guest.attendanceChoice !== "PARTNER" && <>
                      <p className="rounded-2xl bg-white px-4 py-3">
                        <b className="text-stone-950">Меню:</b>{" "}
                        {getFoodText(guest.foodPreference)}
                      </p>
                      <p className="rounded-2xl bg-white px-4 py-3">
                        <b className="text-stone-950">Аллергии:</b>{" "}
                        {guest.allergies || guest.dietaryRestrictions || "не указано"}
                      </p>
                      </>}
                      {hasSecondAttendee && <>
                        <p className="rounded-2xl bg-white px-4 py-3">
                          <b className="text-stone-950">{secondName} · меню:</b>{" "}
                          {getFoodText(guest.partnerFoodPreference)}
                        </p>
                        <p className="rounded-2xl bg-white px-4 py-3">
                          <b className="text-stone-950">{secondName} · аллергии:</b>{" "}
                          {guest.partnerAllergies || "не указано"}
                        </p>
                      </>}
                      <p className="rounded-2xl bg-white px-4 py-3">
                        <b className="text-stone-950">Бар:</b>{" "}
                        {getAlcoholText(guest.alcoholPreferences)}
                      </p>
                      <p className="rounded-2xl bg-white px-4 py-3">
                        <b className="text-stone-950">Транспорт:</b>{" "}
                        {getTransportText(guest.transportPreference)}
                      </p>
                      {guest.musicRequest ? (
                        <p className="rounded-2xl bg-white px-4 py-3 md:col-span-2">
                          <b className="text-stone-950">Музыка:</b>{" "}
                          {guest.musicRequest}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {customAnswers.length ? (
                    <div className="mt-4 space-y-2 rounded-2xl bg-white p-4 text-sm text-stone-600">
                      {customAnswers.map(([questionId, answer]) => (
                        <p key={questionId}>
                          <b className="text-stone-950">
                            {questionById.get(questionId) ?? "Дополнительный вопрос"}:
                          </b>{" "}
                          {String(answer)}
                        </p>
                      ))}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-[1.75rem] border border-dashed border-stone-200 bg-stone-50 px-6 py-12 text-center">
            <Users className="mx-auto text-stone-400" size={34} />
            <h3 className="mt-4 text-xl font-semibold text-stone-950">
              {isLoading ? "Обновляем список…" : guests.length ? "Никого не нашли" : "Список пока пуст"}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-base text-stone-500">
              {guests.length ? "Измените запрос или выберите другой статус." : "Добавьте первого гостя, чтобы создать персональную ссылку."}
            </p>
          </div>
        )}
      </section>
    </section>
  );
}
