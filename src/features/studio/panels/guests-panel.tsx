"use client";

import {
  ArrowDown, ArrowRight, ArrowUp, CalendarDays, Check, ChevronDown, ClipboardList, Download, Eye, Link2, List, Mail, Plus, RefreshCw, Trash2, UserRoundPlus, UsersRound,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import type {
  AlcoholPreferenceCode,
  CustomQuestion,
  GuestResponse,
  GuestTagCode,
  LanguageCode,
  RsvpQuestionKey,
  RsvpLabelKey,
  TransportPreferenceCode,
} from "@/entities/wedding/model";
import { defaultMealOptions, mealLabelLimit, mealOptionLimit, rsvpLabelLimit, sanitizeMealOptions } from "@/entities/wedding/questionnaire";
import { lunaQuestion, bloomQuestion, kissQuestion, lakeQuestion, supportsGuestLetters } from "@/invitations/presets";
import { guestTagCodes, personalLetterLimit } from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { TextPicker } from "../text-picker";
import type { GuestSection } from "../sections";

import { csvRows, customAnswerRows, guestStats, shareableGuestLink } from "@/features/guests/guest-tools";

import { CrewEditor } from "@/features/constructor/ui/crew-editor";
import { RsvpRehearsal } from "@/features/constructor/ui/rsvp-rehearsal";
import { afterWedding } from "@/features/constructor/ui/theme/invitation-time";
import s from "./guests-panel.module.css";

type GuestFilter = "ALL" | "ACCEPTED" | "DECLINED" | "PENDING";

type GuestsPanelProps = {
  onPublish?: () => void;
  section?: GuestSection;
  onSectionChange: (section: GuestSection) => void;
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

const tagLabels: Record<GuestTagCode, string> = {
  FAMILY: "Семья",
  FRIENDS: "Друзья",
  COLLEAGUES: "Коллеги",
};

const alcoholLabels: Record<AlcoholPreferenceCode, string> = {
  WINE: "Вино",
  CHAMPAGNE: "Шампанское",
  STRONG: "Крепкий алкоголь",
  NONE: "Без алкоголя",
};

const transportLabels: Record<TransportPreferenceCode, string> = {
  TRANSFER: "Нужен трансфер",
  OWN_CAR: "На своей машине",
  SELF: "Самостоятельно",
};

const foodLabels: Record<string, string> = {
  MEAT: "Мясо",
  FISH: "Рыба",
  VEGAN: "Веган",
};

const rsvpQuestionOptions: [RsvpQuestionKey, string][] = [
  ["plusOne", "Спутник"],
  ["food", "Выбор блюда"],
  ["alcohol", "Напитки"],
  ["transport", "Трансфер"],
  ["music", "Заказ музыки"],
];

const defaultPrompts: Record<RsvpLabelKey, string> = {
  attendance: "Вы будете с нами?", couple: "Кто сможет быть с нами?",
  accept: "Да, буду", decline: "Не смогу",
  plusOne: "Вы будете со спутником?", alone: "Буду без пары", together: "Буду с парой",
  companion: "Имя спутника или спутницы", food: "Предпочтение в еде",
  alcohol: "Какие напитки вы предпочитаете?",
  wine: "Вино", champagne: "Шампанское", spirits: "Крепкий алкоголь", noAlcohol: "Я не пью",
  transport: "Как вы планируете добраться?", transfer: "Нужен трансфер",
  ownCar: "На своей машине", self: "Доберусь самостоятельно",
  music: "Под какой трек вы точно пойдёте танцевать?",
};

const questionFields: Record<"attendance" | RsvpQuestionKey, Array<[RsvpLabelKey, string]>> = {
  attendance: [["attendance", "Заголовок анкеты"], ["couple", "Вопрос для пары"],
    ["accept", "Кнопка «Приду»"], ["decline", "Кнопка «Не приду»"]],
  plusOne: [["plusOne", "Формулировка вопроса"], ["alone", "Ответ без спутника"],
    ["together", "Ответ со спутником"], ["companion", "Подпись к полю имени"]],
  food: [["food", "Формулировка вопроса"]],
  alcohol: [["alcohol", "Формулировка вопроса"], ["wine", "Вариант «Вино»"],
    ["champagne", "Вариант «Шампанское»"], ["spirits", "Вариант «Крепкие напитки»"], ["noAlcohol", "Вариант «Без алкоголя»"]],
  transport: [["transport", "Формулировка вопроса"], ["transfer", "Вариант «Трансфер»"],
    ["ownCar", "Вариант «На машине»"], ["self", "Вариант «Самостоятельно»"]],
  music: [["music", "Формулировка вопроса"]],
};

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

function downloadCsv(guests: GuestResponse[], questions: CustomQuestion[]) {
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

function GuestTags({ tags, toggle, disabled }: {
  tags: GuestTagCode[]; toggle: (tag: GuestTagCode) => void; disabled?: boolean;
}) {
  return (
    <div className={s.tags} role="group" aria-label="Теги">
      {guestTagCodes.map((tag) => (
        <button key={tag} type="button" disabled={disabled}
          aria-pressed={tags.includes(tag)} onClick={() => toggle(tag)}>
          {tags.includes(tag) && <Check size={14} aria-hidden/>}{tagLabels[tag]}
        </button>
      ))}
    </div>
  );
}

type Address = { mode: string; custom: string };
const automaticAddress: Address = { mode: "", custom: "" };
function salutation(value: Address, names: string) {
  if (!value.mode) return null;
  return value.mode === "custom" ? value.custom.trim() : value.mode+" "+names+"!";
}

type GuestDraft = { address?: Address; letter?: string };
type GuestChanges = { salutation?: string | null; personalLetter?: string | null };
type LetterFields = {
  pair: boolean;
  startOpen?: boolean;
  value: string;
  saved?: string | null;
  warning?: string;
  onChange: (text: string) => void;
};

// Letter bodies stay in this owner's panel, outside the shared studio store and exports.
function splitGuestLetters(rows: GuestResponse[]) {
  const letters: Record<string, string | null> = {};
  const guests = rows.map(({personalLetter, ...guest}) => {
    if (personalLetter !== undefined) letters[guest.id] = personalLetter;
    return guest;
  });
  return { guests, letters };
}

function PersonalLetter({fields, greeting}: {fields: LetterFields; greeting: string}) {
  const {value, saved, warning, onChange} = fields;
  const text = value.trim();
  const pending = text !== (saved ?? "");
  const [open, setOpen] = useState(pending || fields.startOpen === true);
  const id = useId();
  return <div className={s.letter} data-written={!!text} data-guest-letter="">
    <button className={s.letterToggle} type="button" aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(!open)}>
      <Mail size={18} aria-hidden/>
      <span>Личное письмо</span>
      <span>{pending ? "Черновик" : saved ? open ? "Сохранено" : "Изменить" : "Необязательно"}</span>
      <ChevronDown size={16} aria-hidden/>
    </button>
    <div id={id} hidden={!open}>
      {open && <div className={s.letterBody}>
        <p id={id+"-privacy"}>Имя добавится автоматически. Письмо увидит каждый, у кого есть личная ссылка. Без письма останется общее вступление.</p>
        <div className={s.letterField}>
          <div className={s.letterBar}>
            <label htmlFor={id+"-body"}>Текст личного письма</label>
            <span id={id+"-limit"}>{value.length} / {personalLetterLimit}</span>
          </div>
          <textarea id={id+"-body"} maxLength={personalLetterLimit} rows={5} value={value}
            aria-describedby={id+"-privacy "+id+"-limit"} autoComplete="off"
            placeholder={fields.pair ? "Как же мы ждём вас обоих!" : "Напишите несколько слов от себя…"}
            onChange={event => onChange(event.currentTarget.value)}/>
          <TextPicker field="letter" pair={fields.pair} value={value} change={onChange}/>
          {saved && text && <button className={s.link} type="button" onClick={()=>onChange("")}>
            <Trash2 size={15} aria-hidden/>Убрать письмо
          </button>}
          {pending && saved !== undefined && <button className={s.link} type="button"
            onClick={()=>onChange(saved ?? "")}>Отменить правки</button>}
        </div>
        {text && <div className={s.letterPreview} aria-label="Предпросмотр письма" role="group">
          {greeting && <strong>{greeting}</strong>}
          <p>{text}</p>
        </div>}
      </div>}
    </div>
    {warning && (open || text) && <p className={s.letterAlert} role="status">{warning}</p>}
  </div>;
}

function AddressEditor({value, names, change, letter}: {
  value: Address; names: string; change: (address: Address)=>void; letter?: LetterFields;
}) {
  const preview = salutation(value,names);
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (letter?.startOpen) editor.current?.scrollIntoView({ block: "start" });
  }, [letter?.startOpen]);
  return <div ref={editor} className={s.wide} data-address-editor="">
    <label className={s.field}>Обращение в личном приглашении
      <select value={value.mode} onChange={event=>change({...value,mode:event.target.value})}>
        <option value="">По имени</option>
        {["Дорогая","Дорогой","Дорогие","Уважаемая","Уважаемый","Уважаемые"].map(mode=>
          <option key={mode}>{mode}</option>)}
        <option value="custom">Свой текст</option>
      </select>
    </label>
    {value.mode==="custom" && <label className={s.field}>Текст обращения
      <input required maxLength={120} value={value.custom} placeholder="Любимые мама и папа!"
        onChange={event=>change({...value,custom:event.target.value})}/>
    </label>}
    {letter && <PersonalLetter fields={letter} greeting={preview ?? names}/>}
    {names && <p className={s.address}><span>В приглашении</span><strong>{preview ?? names}</strong></p>}
    {preview && preview.length>120 && <span role="alert">Сократите обращение до 120 символов.</span>}
  </div>;
}

function GuestReminder({ greeting, token, disabled }: { greeting: string; token: string; disabled: boolean }) {
  const [copied, setCopied] = useState(false);
  const [manualText, setManualText] = useState("");
  const message = greeting + "\nСможете прийти на нашу свадьбу? Когда будет минутка, отметьте, пожалуйста, свой ответ в приглашении:";

  async function copyReminder() {
    const { status, slug } = useWeddingStore.getState();
    const link = shareableGuestLink(status, window.location.origin, slug, token);
    if (!link) return;
    const text = message + "\n" + link;
    try {
      await navigator.clipboard.writeText(text);
      setManualText("");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setManualText(text);
    }
  }

  return <div className={s.reminder}>
    <p>{message}</p>
    <button type="button" className={s.link} disabled={disabled} onClick={copyReminder} aria-live="polite">
      {copied ? <Check size={16} aria-hidden/> : <Link2 size={16} aria-hidden/>}
      {copied ? "Скопировано" : "Скопировать с личной ссылкой"}
    </button>
    {manualText && !disabled && <label className={s.field}>Скопируйте сообщение вручную
      <textarea readOnly rows={5} value={manualText} onFocus={event => event.target.select()}/>
    </label>}
  </div>;
}

function GuestRow({ guest, linksReady, canRemind, copied, manualLink, disabled, declinedView, copy, toggleTag,
  savedLetter, letterWarning, draft, changeDraft, saveDetails }: {
  guest: GuestResponse;
  linksReady: boolean;
  canRemind: boolean;
  copied: boolean;
  manualLink?: string;
  disabled: boolean;
  declinedView: boolean;
  copy: (share?:boolean) => void;
  savedLetter?: string | null;
  letterWarning?: string;
  draft?: GuestDraft;
  changeDraft: (patch: GuestDraft) => void;
  saveDetails: (changes: GuestChanges) => void;
  toggleTag: (tag: GuestTagCode) => void;
}) {
  const [expanded, setExpanded] = useState<false | "details" | "letter">(false);
  const address = draft?.address ?? (guest.salutation ? {mode:"custom",custom:guest.salutation} : automaticAddress);
  const letter = draft?.letter ?? savedLetter ?? "";
  const letterChanged = savedLetter !== undefined && letter.trim() !== (savedLetter ?? "");
  const names=[guest.name,guest.isCouple && guest.partnerName].filter(Boolean).join(" и ");
  const text=salutation(address,names);
  const addressChanged = text !== (guest.salutation ?? null);
  const changed = addressChanged || letterChanged;
  const removing = letterChanged && !letter.trim();
  const reminderToken = canRemind && guest.status === "PENDING" ? guest.magicToken : null;
  const partner = guest.isCouple ? guest.partnerName : guest.plusOneName;
  const name = guest.name + (partner ? (guest.isCouple ? " и " : " + ") + partner : "");
  const seats = guestStats([guest]).accepted;
  const statusText = guest.status === "PENDING" ? "Ждём ответ"
    : guest.status === "DECLINED" ? (guest.isCouple ? "Не придут" : "Не придёт")
    : seats === 2 ? "Придут оба"
    : guest.isCouple && declinedView ? "Не придёт " + (guest.attendanceChoice === "PRIMARY" ? partner : guest.name)
    : guest.isCouple ? "Придёт только " + (guest.attendanceChoice === "PRIMARY" ? guest.name : partner)
    : "Придёт";
  const tags = guest.tags ?? [];
  const meta = [guest.phone, letterChanged ? "Черновик письма" : savedLetter ? "Есть письмо" : "",
    ...(expanded ? [] : tags.map((tag) => tagLabels[tag]))].filter(Boolean).join(" · ");
  const answers: [string, string][] = [];
  if (expanded) {
    if (guest.status === "ACCEPTED") {
      const addMeal = (who: string, food: string) => {
        const prefix = who ? who + " · " : "";
        if (food) answers.push([prefix + "Меню", foodLabels[food] ?? food]);
      };
      if (guest.attendanceChoice !== "PARTNER") {
        addMeal(seats === 2 ? guest.name : "", guest.foodPreference);
      }
      if (guest.isCouple ? guest.attendanceChoice !== "PRIMARY" : guest.hasPlusOne) {
        addMeal(partner || "Спутник", guest.partnerFoodPreference);
      }
      if (guest.alcoholPreferences?.length) {
        answers.push(["Напитки", guest.alcoholPreferences.map((drink) => alcoholLabels[drink]).join(", ")]);
      }
      const travel = guest.transportPreference ?? (guest.needsTransport ? "TRANSFER" : null);
      if (travel) answers.push(["Транспорт", transportLabels[travel]]);
      if (guest.musicRequest) answers.push(["Музыка", guest.musicRequest]);
    }
    answers.push(...customAnswerRows(guest));
  }

  return (
    <article className={s.guest}>
      <div className={s.guestTop}>
        <button type="button" className={s.identity} aria-expanded={!!expanded}
          aria-controls={"guest-details-" + guest.id} onClick={() => setExpanded(expanded ? false : "details")}>
          <span className={s.person}>
            <strong>{name}</strong>
            <span className={s.meta}>{meta}</span>
          </span>
          <span className={s.answer} data-status={declinedView ? "DECLINED" : guest.status}>
            {statusText}
            {reminderToken && !expanded && !changed && <> · <span className={s.remind}>Напомнить</span></>}
          </span>
          <ChevronDown size={16} aria-hidden/>
        </button>
        {!expanded && savedLetter !== undefined && <button type="button" className={s.copy}
          aria-label={(savedLetter ? "Изменить письмо: " : "Написать письмо: ") + name}
          aria-controls={"guest-details-" + guest.id} title={savedLetter ? "Изменить письмо" : "Написать письмо"}
          data-letter-ready={!!savedLetter || undefined} onClick={() => setExpanded("letter")}>
          <Mail size={18} aria-hidden/><span>Письмо</span>
        </button>}
        <button type="button" disabled={!linksReady || !guest.magicToken || changed} data-guest-copy-link
          className={s.copy} onClick={()=>copy()} aria-label={(copied ? "Скопировано" : "Скопировать ссылку") + ": " + name}
          title={linksReady ? "Скопировать личную ссылку" : "Ссылка доступна после публикации"}>
          {copied ? <Check size={17} aria-hidden/> : <Link2 size={17} aria-hidden/>}
          <span>{copied ? "Скопировано" : "Ссылка"}</span>
        </button>
      </div>
      {linksReady && manualLink && (
        <label className={s.field}>
          Скопируйте персональную ссылку
          <input readOnly value={manualLink} onFocus={(event) => event.target.select()} />
        </label>
      )}
      <div id={"guest-details-" + guest.id} hidden={!expanded}>
        {expanded && <div className={s.detail}>
          {reminderToken && <GuestReminder key={guest.salutation} token={reminderToken} disabled={changed || disabled}
            greeting={guest.salutation || names + ", здравствуйте!"}/>}
          <fieldset className={s.editDetails} disabled={disabled}>
            <AddressEditor value={address} names={names} change={address=>changeDraft({address})}
              letter={savedLetter !== undefined ? {
                pair:guest.isCouple, startOpen:expanded === "letter",
                value:letter, saved:savedLetter, warning:letterWarning,
                onChange:value=>changeDraft({letter:value === (savedLetter ?? "") ? undefined : value}),
              } : undefined}/>
          </fieldset>
          {removing && <p className={s.letterAlert} role="status">После удаления по этой ссылке будет общее вступление.</p>}
          <div className={s.delivery}>
            {changed && <button type="button" className={s.primary} disabled={disabled || text==="" || (text?.length??0)>120}
              onClick={()=>saveDetails({
                ...(addressChanged && { salutation:text }),
                ...(letterChanged && { personalLetter:letter.trim() || null }),
              })}>{removing ? "Удалить письмо" : letterChanged ? "Сохранить письмо" : "Сохранить обращение"}</button>}
            <button type="button" className={s.primary} disabled={!linksReady || !guest.magicToken || changed || disabled}
              onClick={()=>copy(true)}>Отправить личную ссылку</button>
          </div>
          <GuestTags tags={tags} disabled={disabled} toggle={toggleTag}/>

          {answers.length > 0 && (
            <dl className={s.answers}>
              {answers.map(([label, value], index) => (
                <div key={index}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          )}
        </div>}
      </div>
    </article>
  );
}

export function GuestsPanel(props: GuestsPanelProps) {
  const siteId = useWeddingStore(state=>state.siteId);
  return <GuestDesk key={siteId} {...props}/>;
}

function GuestDesk({ onPublish, section, onSectionChange }: GuestsPanelProps) {
  const {
    siteId, status, slug, guests, customQuestions, rsvpQuestionSettings, setCustomQuestions,
    moduleVisibility, platformContent, postWeddingMode, postWeddingAutoEnabled, weddingDate, currentTheme, photoComposer, hiddenBlocks,
    setRsvpQuestionSetting, setGuests, updateGuest,
  } = useWeddingStore();
  const linksReady = status === "PUBLISHED";
  const api = siteId && siteId !== "quiz-draft"
    ? "/api/wedding-sites/" + encodeURIComponent(siteId) + "/guests" : null;
  const [guestForm, setGuestForm] = useState<GuestFormState>(emptyGuestForm);
  const [newLetter, setNewLetter] = useState("");
  const [canManageLetters, setCanManageLetters] = useState(false);
  const [letters, setLetters] = useState<Record<string, string | null>>({});
  // Key edits by recipient so switching sections, filters or refreshing cannot move an unsaved letter.
  const [drafts, setDrafts] = useState<Record<string, GuestDraft>>({});
  const attendance = photoComposer?.edition === "LUNA" ? lunaQuestion
    : photoComposer?.edition === "BLOOM" ? bloomQuestion
    : photoComposer?.edition === "LAKE" ? lakeQuestion : photoComposer?.edition === "KISS" ? kissQuestion : null;
  const prompts = currentTheme === "EDITORIAL" && attendance
    ? { ...defaultPrompts, attendance } : defaultPrompts;
  const showLetters = canManageLetters && currentTheme === "EDITORIAL" && supportsGuestLetters(photoComposer?.edition);
  const thanks = postWeddingMode || (postWeddingAutoEnabled && afterWedding(weddingDate));
  const letterWarning = !platformContent.greetingEnabled || hiddenBlocks?.includes("WELCOME")
    ? "Раздел «Приглашение» скрыт. Чтобы гости увидели письмо, включите его в «Деталях» и обновите публикацию."
    : thanks ? "Сейчас открывается страница благодарности. Письмо будет видно, если вы вернёте обычное приглашение."
    : undefined;
  const [bulkGuests, setBulkGuests] = useState("");
  const [batch, setBatch] = useState(false);
  const [address,setAddress]=useState(automaticAddress);
  const addressee = [guestForm.name.trim(), guestForm.isCouple && guestForm.partnerName.trim()]
    .filter(Boolean).join(" и ");
  const greeting=salutation(address,addressee);
  const panel = useRef<HTMLDivElement>(null);
  const sectionChanges = useRef(0);
  const [filter, setFilter] = useState<GuestFilter>("ALL");
  const [tagFilter, setTagFilter] = useState<GuestTagCode | null>(null);
  const [search, setSearch] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [manualLink, setManualLink] = useState<{ id: string; url: string } | null>(null);
  const [guestLoadState, setGuestLoadState] = useState<"loading" | "ready" | "error">(api ? "loading" : "ready");
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState("");
  const [sampleOpen, setSampleOpen] = useState(false);
  // Adding is the starting action on saved invitations, regardless of guest count.
  // Explicit navigation wins; the unsaved rehearsal starts on the questionnaire.
  const activeSection: GuestSection = section ?? (api ? "add" : "rsvp");
  const isLoading = guestLoadState === "loading" || mutating;
  const canRemind = !!api && linksReady && !!slug && guestLoadState === "ready" &&
    moduleVisibility.RSVP && platformContent.rsvpEnabled && !postWeddingMode && !afterWedding(weddingDate);

  function resetFilters() {
    setFilter("ALL");
    setTagFilter(null);
    setSearch("");
  }

  function openSection(next: GuestSection) {
    sectionChanges.current++;
    onSectionChange(next);
    setError(null);
    setNotice("");
    setManualLink(null);
    panel.current?.scrollIntoView({ block: "start" });
  }

  function refreshGuestList() {
    if (!api || isLoading) return;
    setError(null);
    setNotice("");
    setGuestLoadState("loading");
    setRefresh(n => n + 1);
  }

  const counts = useMemo(() => guestStats(guests), [guests]);
  const replies = guests.filter(guest => guest.status !== "PENDING").length;
  const usedTags = guestTagCodes.filter(tag => tag === tagFilter || guests.some(guest => guest.tags?.includes(tag)));
  const hasFilters = filter !== "ALL" || tagFilter !== null || !!search.trim();
  const filteredGuests = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return guests.filter((guest) =>
      (!tagFilter || guest.tags?.includes(tagFilter)) &&
      // A split couple contributes one seat to each answer, not two to "yes".
      (filter === "ALL" || guest.status === filter || (filter === "DECLINED" && guestStats([guest]).declined > 0)) &&
      [guest.name, guest.partnerName, guest.plusOneName, guest.phone]
        .some((value) => value?.toLocaleLowerCase().includes(term)),
    );
  }, [filter, tagFilter, guests, search]);

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    async function loadGuests(url: string) {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error();
        const data = (await response.json()) as { guests?: GuestResponse[]; canManageLetters?: boolean };
        if (!Array.isArray(data?.guests)) throw new Error();
        if (!controller.signal.aborted && useWeddingStore.getState().siteId === siteId) {
          const list = splitGuestLetters(data.guests);
          setCanManageLetters(data.canManageLetters === true);
          setLetters(list.letters);
          setGuests(list.guests);
          setGuestLoadState("ready");
        }
      } catch {
        if (!controller.signal.aborted) setGuestLoadState("error");
      }
    }
    void loadGuests(api);
    return () => controller.abort();
  }, [api, refresh, setGuests, siteId]);

  async function createGuests() {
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
    if (!batch && (greeting==="" || (greeting?.length??0)>120)) {
      setError("Введите обращение от 1 до 120 символов.");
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
      ...guestForm, salutation:greeting, phone: guestForm.phone.trim() || null,
      ...(showLetters && newLetter.trim() && { personalLetter:newLetter.trim() }),
      partnerName: guestForm.isCouple ? guestForm.partnerName.trim() : null,
    };
    const sectionAtSubmit = sectionChanges.current;
    setMutating(true);
    setError(null);
    setNotice("");
    try {
      const response = await fetch(api, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result = await response.json() as { guest?: GuestResponse; guests?: GuestResponse[]; error?: string };
      if (!response.ok || !(result.guest || result.guests)) {
        setError(result.error || "Не удалось добавить гостей.");
        return;
      }
      if (useWeddingStore.getState().siteId !== siteId) return;
      const created = splitGuestLetters(result.guests ?? (result.guest ? [result.guest] : []));
      setLetters(values => ({ ...values, ...created.letters }));
      setGuests([...created.guests, ...useWeddingStore.getState().guests]);
      resetFilters();
      if (panel.current && sectionAtSubmit === sectionChanges.current) {
        openSection("list");
      }
      setNotice(showLetters && !batch && newLetter.trim()
        ? "Личное приглашение с письмом создано."
        : "Добавлено приглашений: " + created.guests.length + ".");
      if (batch) setBulkGuests("");
      else { setGuestForm(emptyGuestForm); setAddress(automaticAddress); setNewLetter(""); }
    } catch {
      setError("Нет подтверждения от сервера. Обновите список перед повтором.");
    } finally {
      setMutating(false);
    }
  }

  async function updateGuestDetails(guest: GuestResponse, changes: { tags: GuestTagCode[] } | GuestChanges) {
    if (!api || isLoading) return;
    setMutating(true);
    setError(null);
    setNotice("");
    try {
      const response = await fetch(api, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guestId: guest.id, ...changes }),
      });
      const saved = await response.json() as { guest?: GuestResponse; error?: string };
      if (useWeddingStore.getState().siteId !== siteId) return;
      if (!response.ok || saved.guest?.id !== guest.id) {
        setError(saved.error || "Не удалось обновить гостя. Повторите попытку.");
        return;
      }
      const result = splitGuestLetters([saved.guest]);
      setLetters(values => ({...values, ...result.letters}));
      updateGuest(result.guests[0]);
      if ("tags" in changes) return;
      setDrafts(current => {
        const next = {...current};
        delete next[guest.id];
        return next;
      });
      const action = "personalLetter" in changes
        ? changes.personalLetter ? "Письмо сохранено." : "Письмо удалено."
        : "Обращение сохранено.";
      setNotice(action + " Ссылка осталась прежней.");
    } catch {
      setError("Не удалось обновить гостя. Повторите попытку.");
    } finally {
      setMutating(false);
    }
  }

  async function copyGuestLink(guest: GuestResponse, share=false) {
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
    if (share && navigator.share) {
      try {
        await navigator.share({ title:"Свадебное приглашение", url:link });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name==="AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      if (share) setNotice("Личная ссылка скопирована. Вставьте её в сообщение гостю.");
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
    const id = makeQuestionId();
    setCustomQuestions([...customQuestions, {
      id, title: preset?.title ?? "Новый вопрос",
      type: preset?.type ?? "TEXT", options: preset?.options ?? [],
    }]);
    requestAnimationFrame(() => {
      const field = document.getElementById("guest-question-" + id);
      if (field instanceof HTMLInputElement) {
        field.focus();
        field.select();
      }
    });
  }

  function updateQuestion(id: string, patch: Partial<CustomQuestion>) {
    setCustomQuestions(customQuestions.map((question) =>
      question.id === id ? { ...question, ...patch } : question,
    ));
  }

  function moveQuestion(index: number, offset: -1 | 1) {
    const next = index + offset;
    if (next < 0 || next >= customQuestions.length) return;
    const ordered = [...customQuestions];
    [ordered[next], ordered[index]] = [ordered[index], ordered[next]];
    setCustomQuestions(ordered);
  }

  function removeQuestion(id: string) {
    setCustomQuestions(customQuestions.filter((question) => question.id !== id));
  }

  const publicationNote = !linksReady && (
    <div className={s.publication} data-guest-publication-note>
      <Mail size={18} aria-hidden/>
      <p>{api ? "Личные ссылки доступны после публикации." : "Сохраните приглашение, чтобы добавлять гостей."}</p>
      {api && onPublish && <button type="button" className={s.link} onClick={onPublish}>
        К публикации <ArrowRight size={15} aria-hidden/>
      </button>}
    </div>
  );

  return (
    <div ref={panel} className={s.panel}>
      <header className={s.header}>
        <h1>Гости и ответы</h1>
        <span>{guestLoadState === "error" ? "Список не обновлён" : guestLoadState === "loading" ? "Загрузка…" : "Приглашений: " + counts.invitations}</span>
      </header>
      <nav className={s.nav} aria-label="Разделы гостей" data-guest-nav>
        {([["add", "Добавить", UserRoundPlus], ["list", "Список", List], ["rsvp", "Анкета", ClipboardList],
          ["day", "Команда", CalendarDays]] as const).map(([id, title, Icon]) => (
          <button type="button" key={id} aria-controls={"guest-" + id}
            aria-current={activeSection === id ? "page" : undefined}
            onClick={() => openSection(id)}><Icon size={16} aria-hidden/><span>{title}</span></button>
        ))}
      </nav>

      {guestLoadState === "error" && (activeSection === "add" || (activeSection === "list" && guests.length > 0)) &&
        <div className={s.loadWarning}>
          <p role="alert">{guests.length > 0 ? "Не удалось обновить гостей. Показан последний доступный список."
            : "Не удалось проверить список гостей. Повторите загрузку перед добавлением."}</p>
          <button type="button" className={s.link} onClick={refreshGuestList}>Повторить загрузку</button>
        </div>}
      {error && <p role="alert" className={s.error}>{error}</p>}
      {notice && <p role="status" className={s.notice}>{notice}</p>}

      {activeSection === "list" && publicationNote}
      <section className={s.deskSheet} id="guest-list" aria-label="Список гостей" hidden={activeSection !== "list"}>
        {activeSection === "list" && <>
          <div className={s.sectionHead}>
            <div>
              <h2>{counts.invitations ? `Ответов: ${replies} из ${counts.invitations}` : "Список приглашённых"}</h2>
              {counts.invitations > 0 && <p>Места с учётом пар и спутников</p>}
            </div>
            {api && guests.length > 0 && <button className={s.listAdd} type="button" onClick={() => openSection("add")}>
              <Plus size={16} aria-hidden/> Добавить гостей
            </button>}
          </div>
          {guests.length > 0 && (
            <div className={s.seats} role="group" aria-label="Места с учётом пар и спутников. Фильтр по ответу">
              {([
                ["ALL", "Всего мест", counts.total],
                ["ACCEPTED", "Придут", counts.accepted],
                ["DECLINED", "Не придут", counts.declined],
                ["PENDING", "Ждём ответ", counts.pending],
              ] as const).map(([key, title, count]) => (
                <button type="button" key={key} aria-pressed={filter === key}
                  onClick={() => setFilter(key)}>
                  <strong>{count}</strong><span>{title}</span>
                </button>
              ))}
            </div>
          )}
          {guests.length > 0 && <div className={s.tools}>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
              aria-label="Поиск по гостям" placeholder="Имя, телефон" />
            <button type="button" className={s.tool} disabled={!api || isLoading}
              aria-label="Обновить список" title="Обновить список"
              onClick={refreshGuestList}>
              <RefreshCw size={17} aria-hidden/><span>Обновить</span>
            </button>
            <button type="button" className={s.tool} aria-label="Скачать CSV" title="Скачать весь список в CSV"
              disabled={!guests.length} onClick={() => downloadCsv(guests, customQuestions)}>
              <Download size={17} aria-hidden/><span>Скачать CSV</span>
            </button>
            {usedTags.length > 0 && <div className={s.tags} role="group" aria-label="Фильтр по тегу">
              {usedTags.map(tag => <button key={tag} type="button" aria-pressed={tagFilter === tag}
                onClick={() => setTagFilter(tagFilter === tag ? null : tag)}>{tagLabels[tag]}</button>)}
            </div>}
            {hasFilters && filteredGuests.length > 0 && <div className={s.results}>
              <span role="status">Показано: {filteredGuests.length} из {counts.invitations}</span>
              <button type="button" className={s.link} onClick={resetFilters}>Сбросить фильтры</button>
            </div>}
          </div>}
          <div className={s.roster} aria-busy={isLoading}>
            {filteredGuests.map((guest) => (
              <GuestRow key={guest.id} guest={guest}
                declinedView={filter === "DECLINED"}
                canRemind={canRemind}
                linksReady={linksReady} copied={!!copiedToken && copiedToken === guest.magicToken}
                manualLink={manualLink?.id === guest.id ? manualLink.url : undefined}
                disabled={isLoading || !api} copy={share => void copyGuestLink(guest,share)}
                savedLetter={showLetters && guest.magicToken ? letters[guest.id] : undefined}
                letterWarning={letterWarning} draft={drafts[guest.id]}
                changeDraft={patch=>setDrafts(current=>({...current, [guest.id]:{...current[guest.id], ...patch}}))}
                saveDetails={changes=>void updateGuestDetails(guest,changes)}
                toggleTag={(tag) => void updateGuestDetails(guest, { tags: toggleTag(guest.tags ?? [], tag) })}/>
            ))}
            {!filteredGuests.length && <div className={s.empty}>
              <span className={s.emptyIcon}><UsersRound size={22} aria-hidden/></span>
              <h3 role={guestLoadState === "error" && !guests.length ? "alert" : undefined}>{isLoading ? "Обновляем список…" : guests.length ? "Никого не нашли"
                : guestLoadState === "error" ? "Не удалось проверить список гостей" : "Список пока пуст"}</h3>
              {!isLoading && (guests.length
                ? <><p>Измените запрос или сбросьте фильтры.</p>
                  <button className={s.link} type="button" onClick={resetFilters}>Сбросить фильтры</button></>
                : guestLoadState === "error"
                  ? <button className={s.link} type="button" onClick={refreshGuestList}>Повторить загрузку</button>
                  : api && <><p>Создайте личное приглашение для одного гостя или пары.</p>
                    <button className={s.link} type="button" onClick={() => openSection("add")}>
                      <Plus size={16} aria-hidden/> Добавить первого гостя
                    </button></>)}
            </div>}
          </div>
        </>}
      </section>

      <section className={s.deskSheet} id="guest-add" aria-label="Добавить гостя" hidden={activeSection !== "add"}>
        <form className={s.createForm} onSubmit={(event) => { event.preventDefault(); void createGuests(); }}>
          <div className={s.formHead}>
            <h2>Кого пригласим?</h2>
            <div className={s.mode} role="radiogroup" aria-label="Способ добавления">
              {([["one", "Один гость"], ["pair", "Пара"], ["many", "Списком"]] as const).map(([id, title]) =>
                <label key={id}>
                  <input type="radio" name="guest-mode" value={id} disabled={mutating}
                    checked={batch ? id === "many" : guestForm.isCouple ? id === "pair" : id === "one"}
                    onChange={() => {
                      setBatch(id === "many");
                      if (id !== "many") setGuestForm({ ...guestForm, isCouple: id === "pair" });
                      setError(null);
                    }}/>
                  {title}
                </label>)}
            </div>
          </div>
          <fieldset className={s.formGrid} disabled={mutating} data-pair={!batch && guestForm.isCouple}>
            {batch ? (
              <label className={s.wide}>
                <span>Список гостей · до 100 строк</span>
                <textarea value={bulkGuests} onChange={(event) => setBulkGuests(event.target.value)}
                  placeholder={"Анна Иванова\nМария Петрова\nИван + Елена"} rows={5} maxLength={25000} required/>
                <small>Одно приглашение на строку. Имена пары разделите знаком +.</small>
              </label>
            ) : <>
              <label className={s.field}>
                Имя гостя
                <input value={guestForm.name} maxLength={120} required placeholder="Александр"
                  onChange={(event) => setGuestForm({ ...guestForm, name: event.target.value })}/>
              </label>
              {guestForm.isCouple && (
                <label className={s.field}>
                  Имя второго гостя
                  <input value={guestForm.partnerName} maxLength={120} placeholder="Валентина" required
                    onChange={(event) => setGuestForm({ ...guestForm, partnerName: event.target.value })}/>
                </label>
              )}
              <label className={s.field}>
                Телефон · необязательно
                <input value={guestForm.phone} type="tel" maxLength={30} placeholder="+7 999 123-45-67"
                  onChange={(event) => setGuestForm({ ...guestForm, phone: event.target.value })}/>
              </label>
            </>}

            {!batch && <>
              <AddressEditor value={address} names={addressee} change={setAddress}
                letter={showLetters ? {pair:guestForm.isCouple,value:newLetter,warning:letterWarning,onChange:setNewLetter} : undefined}/>
              <div className={s.wide}>
                <span>Теги</span>
                <GuestTags tags={guestForm.tags} toggle={(tag) => setGuestForm({
                  ...guestForm, tags: toggleTag(guestForm.tags, tag),
                })}/>
              </div>
            </>}
          </fieldset>
          <button type="submit" className={s.primary} disabled={isLoading || !api || (batch && !bulkGuests.trim())}>
            <Plus size={17} aria-hidden/>
            {batch ? "Добавить список" : guestForm.isCouple ? "Добавить пару" : "Добавить гостя"}
          </button>
        </form>
      </section>

      {activeSection === "add" && publicationNote}

      <section className={s.deskSheet} id="guest-rsvp" aria-label="Анкета гостей" hidden={activeSection !== "rsvp"}>
        <div className={s.rsvpIntro}>
          <div><h2>Настройте анкету гостей</h2>
            <p className={s.caption}>Если гость не сможет прийти, остальные вопросы не появятся.</p>
          </div>
          <button type="button" className={s.tool} aria-haspopup="dialog"
            onClick={() => setSampleOpen(true)}>
            <Eye size={17} aria-hidden />Попробовать анкету
          </button>
        </div>
        <RsvpRehearsal open={sampleOpen && activeSection === "rsvp"} onClose={() => setSampleOpen(false)} />
        <div className={s.questionnaire}>
          <div>
            <h2>Основные вопросы</h2>
            <p className={s.caption}>Откройте вопрос и отредактируйте готовый текст или варианты ответа.</p>
            <div className={s.builtins}>
              {([["attendance", "Подтверждение участия"], ...rsvpQuestionOptions] as const).map(([key, title]) => {
                const enabled = key === "attendance" || rsvpQuestionSettings[key];
                const fields = questionFields[key];
                const changed = fields.some(([field]) => rsvpQuestionSettings.labels?.[field]?.trim());
                return <div key={key} className={s.builtin} data-enabled={enabled}>
                  <details name="guest-rsvp-built-ins">
                    <summary>
                      <span><strong>{title}</strong><small>{key === "attendance" ? "Всегда в анкете" : enabled ? "Гости увидят вопрос" : "Скрыт от гостей"}</small></span>
                      <ChevronDown size={17} aria-hidden />
                    </summary>
                    <div className={s.builtinFields}>
                      {fields.map(([field, label]) => <label key={field}>
                        <span>{label}</span>
                        <textarea rows={2} value={rsvpQuestionSettings.labels?.[field] ?? prompts[field]}
                          maxLength={rsvpLabelLimit}
                          onBlur={event => {
                            if (event.currentTarget.value.trim()) return;
                            useWeddingStore.setState(state => {
                              const labels = { ...state.rsvpQuestionSettings.labels };
                              delete labels[field];
                              return { rsvpQuestionSettings: { ...state.rsvpQuestionSettings, labels } };
                            });
                          }}
                          onChange={event => {
                            const value = event.currentTarget.value;
                            useWeddingStore.setState(state => ({
                              rsvpQuestionSettings: {
                                ...state.rsvpQuestionSettings,
                                labels: { ...state.rsvpQuestionSettings.labels, [field]: value },
                              },
                            }));
                          }} />
                      </label>)}
                      {key === "food" && <MenuChoices value={rsvpQuestionSettings.mealOptions}
                        change={(mealOptions) => useWeddingStore.setState(state => ({
                          rsvpQuestionSettings: { ...state.rsvpQuestionSettings, mealOptions },
                        }))} />}
                      {changed && <button className={s.link} type="button" onClick={() => useWeddingStore.setState(state => {
                        const labels = { ...state.rsvpQuestionSettings.labels };
                        for (const [field] of fields) delete labels[field];
                        return { rsvpQuestionSettings: { ...state.rsvpQuestionSettings, labels } };
                      })}>Вернуть стандартный текст</button>}
                    </div>
                  </details>
                  {key !== "attendance" && <button type="button" className={s.questionSwitch} role="switch" aria-label={title}
                    aria-checked={enabled} onClick={() => setRsvpQuestionSetting(key, !enabled)}>
                    <i aria-hidden />
                  </button>}
                </div>;
              })}
            </div>
          </div>
          <div>
            <div className={s.subheading}>
              <h2>Свои вопросы</h2>
              <span>{customQuestions.length} из 5</span>
            </div>
            <p className={s.caption}>Свободный ответ или выбор одного варианта. Можно изменить порядок и сделать вопрос обязательным.</p>

            {customQuestions.map((question, index) => (
              <div key={question.id} className={s.question} data-rsvp-question={question.id}>
                <div className={s.questionOrder}>
                  <span>Вопрос {index + 1}</span>
                  <button type="button" disabled={index === 0} aria-label={"Поднять вопрос " + (index + 1)}
                    onClick={() => moveQuestion(index, -1)}><ArrowUp size={16} aria-hidden /></button>
                  <button type="button" disabled={index === customQuestions.length - 1} aria-label={"Опустить вопрос " + (index + 1)}
                    onClick={() => moveQuestion(index, 1)}><ArrowDown size={16} aria-hidden /></button>
                </div>
                <div className={s.questionHead}>
                  <textarea rows={2} id={"guest-question-" + question.id} aria-label="Текст вопроса" value={question.title}
                    maxLength={240} onChange={(event) => updateQuestion(question.id, { title: event.target.value })}/>
                  <select value={question.type} aria-label="Тип ответа"
                    onChange={(event) => updateQuestion(question.id, {
                      type: event.target.value as CustomQuestion["type"],
                      options: event.target.value === "TEXT" ? [] : question.options?.length ? question.options : ["Да", "Нет"],
                    })}>
                    <option value="TEXT">Текст</option>
                    <option value="OPTIONS">Варианты</option>
                  </select>
                  <button type="button" className={s.remove} onClick={() => removeQuestion(question.id)} aria-label="Удалить вопрос">
                    <Trash2 size={17} aria-hidden/>
                  </button>
                </div>
                <label className={s.couple}>
                  <input type="checkbox" checked={question.required ?? false}
                    onChange={(event) => updateQuestion(question.id, { required: event.currentTarget.checked })}/>
                  Обязательный вопрос
                </label>
                {question.type === "OPTIONS" && <>
                  {question.options.map((option, index) => (
                    <div className={s.option} key={index}>
                      <input aria-label={"Вариант " + (index + 1)} value={option} maxLength={120}
                        onChange={(event) => {
                          const options = [...question.options];
                          options[index] = event.target.value;
                          updateQuestion(question.id, { options });
                        }}
                        onBlur={() => {
                          const options = [...question.options];
                          options[index] = option.trim() || "Вариант " + (index + 1);
                          updateQuestion(question.id, { options: [...new Set(options)] });
                        }}/>
                      <button type="button" className={s.remove} aria-label={"Удалить вариант " + (index + 1)}
                        disabled={question.options.length <= 1} onClick={() => updateQuestion(question.id, {
                          options: question.options.filter((_, n) => n !== index),
                        })}>
                        <Trash2 size={15} aria-hidden/>
                      </button>
                    </div>
                  ))}
                  {question.options.length < 6 && (
                    <button className={s.link} type="button" onClick={() => {
                      let index = question.options.length + 1;
                      while (question.options.includes("Вариант " + index)) index++;
                      updateQuestion(question.id, { options: [...question.options, "Вариант " + index] });
                    }}>
                      <Plus size={15} aria-hidden/> Добавить вариант
                    </button>
                  )}
                </>}
              </div>
            ))}
            <button type="button" className={s.primary} disabled={customQuestions.length >= 5} onClick={() => addQuestion()}>
              <Plus size={17} aria-hidden/> Добавить вопрос
            </button>
            {customQuestions.length < 5 && <div className={s.suggestions}>
              {questionPresets.filter((preset) => !customQuestions.some((q) => q.title.trim() === preset.title))
                .map((preset) => (
                  <button type="button" key={preset.title} onClick={() => addQuestion(preset)}>
                    {preset.title} <Plus size={15} aria-hidden/>
                  </button>
                ))}
            </div>}
          </div>
        </div>
      </section>
      <section className={s.deskSheet} id="guest-day" aria-label="День свадьбы" hidden={activeSection !== "day"}>
        {activeSection === "day" && <CrewEditor/>}
      </section>
    </div>
  );
}

function MenuChoices({ value, change }: { value?: string[] | null; change: (options: string[] | null) => void }) {
  const [lines, setLines] = useState((value ?? defaultMealOptions).join("\n"));
  const items = sanitizeMealOptions(lines.split("\n"));
  const invalid = !items?.length || lines.split("\n").filter(line => line.trim()).length > mealOptionLimit
    || lines.split("\n").some(line => line.trim().length > mealLabelLimit);
  const same = JSON.stringify(items) === JSON.stringify(value ?? defaultMealOptions);
  return <details className={s.meals}>
    <summary>Варианты меню <ChevronDown size={16} aria-hidden /></summary>
    <label>
      <span>Блюда для гостей</span>
      <textarea rows={4} maxLength={520} value={lines}
        onChange={event => setLines(event.currentTarget.value)} />
    </label>
    <p>По одному блюду на строку. До {mealOptionLimit} вариантов, каждый до {mealLabelLimit} символов.</p>
    <div className={s.sampleOptions}>
      <button type="button" disabled={invalid || same} onClick={() => {
        if (!items) return;
        change(items);
        setLines(items.join("\n"));
      }}>Применить меню</button>
      <button type="button" disabled={!value?.length && same} onClick={() => {
        setLines(defaultMealOptions.join("\n"));
        change(null);
      }}>Вернуть стандартное</button>
    </div>
  </details>;
}
