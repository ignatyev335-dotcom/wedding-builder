"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState, type ComponentType, type ReactElement, type ReactNode } from "react";

import {
  alcoholPreferenceCodes,
  type AlcoholPreferenceCode,
  type CoupleAttendanceCode,
  type GuestResponse,
  type GuestStatus,
  type LanguageCode,
  type RsvpLabelKey,
  type PersonalizedGuest,
  type TransportPreferenceCode,
} from "@/entities/wedding/model";
import { mealOptions, rsvpText, visibleRsvpQuestions } from "@/entities/wedding/questionnaire";
import { revealResponse } from "@/features/constructor/lib/reveal-response";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { coupleCopy, coupleOptions } from "@/invitations/attendance";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";

import s from "./rsvp-questionnaire.module.css";

const labels = {
  RU: {
    WINE: "Вино", CHAMPAGNE: "Шампанское", STRONG: "Крепкий алкоголь", NONE: "Я не пью",
    TRANSFER: "Нужен трансфер", OWN_CAR: "На своей машине", SELF: "Доберусь самостоятельно",
    guest: "Имя спутника или спутницы", plus: "Вы будете со спутником?", alone: "Буду без пары", together: "Буду с парой",
    editCompanion: "Изменить имя",
    couple: "Кто сможет быть с нами?", both: "Да, будем", only: "Только", neither: "Не сможем прийти",
    food: "Предпочтение в еде", meat: "Мясо", fish: "Рыба", vegan: "Веган",
    drinks: "Какие напитки вы предпочитаете?",
    travel: "Как вы планируете добраться?", track: "Под какой трек вы точно пойдёте танцевать?",
    other: "Дополнительный вопрос", choose: "Выберите вариант", answer: "Ваш ответ", and: "и",
    loading: "Загружаем анкету…", reload: "Повторить", step: "Шаг", of: "из",
    loadError: "Не удалось открыть анкету. Проверьте соединение и ссылку.",
    error: "Не получили подтверждение. Проверьте связь и отправьте ответ ещё раз.", edit: "Вернуться к анкете",
    stages: ["Участие", "Меню и напитки", "Дополнительные вопросы"],
    required: "Обязательно", missing: "Ответьте на вопрос:", chooseMeal: "Не выбрано",
    changed: "Новые изменения не сохранены. Откройте прежний ответ, проверьте его и внесите изменения ещё раз.",
    openSaved: "Открыть сохранённый ответ",
    unavailable: "Не удалось сверить ответ. Уточните у пары, какой вариант сохранился.",
    demo: "Это предпросмотр. Ответ не отправлен.", conflict: "Анкета изменилась. Обновите страницу.",
  },
  EN: {
    WINE: "Wine", CHAMPAGNE: "Champagne", STRONG: "Spirits", NONE: "No alcohol",
    TRANSFER: "Shuttle", OWN_CAR: "By car", SELF: "I’ll make my own way",
    guest: "Your guest’s name", plus: "Are you bringing a guest?", alone: "Just me", together: "With a guest",
    editCompanion: "Change name",
    couple: "Who will join us?", both: "Both of us", only: "Only", neither: "Neither of us",
    food: "Meal preference", meat: "Meat", fish: "Fish", vegan: "Vegan",
    drinks: "What would you like to drink?",
    travel: "How will you get there?", track: "What song will get you dancing?",
    other: "Additional question", choose: "Choose an option", answer: "Your answer", and: "and",
    loading: "Loading your RSVP…", reload: "Retry", step: "Step", of: "of",
    loadError: "Couldn’t open this RSVP. Check your connection and invitation link.",
    error: "Couldn’t confirm your RSVP. Please try again.", edit: "Back to the RSVP",
    stages: ["Attendance", "Food and drinks", "Additional questions"],
    required: "Required", missing: "Please answer:", chooseMeal: "Not selected",
    changed: "Your changes weren’t saved. You can reopen the response the couple received.",
    openSaved: "Open saved response", unavailable: "Couldn’t verify this response. Please check with the couple.",
    demo: "Preview only. No response was sent.", conflict: "The RSVP has changed. Please refresh the page.",
  },
  ZH: {
    WINE: "葡萄酒", CHAMPAGNE: "香槟", STRONG: "烈酒", NONE: "不饮酒",
    TRANSFER: "需要接送", OWN_CAR: "自驾", SELF: "自行前往",
    guest: "同行者姓名", plus: "您会携伴出席吗？", alone: "独自出席", together: "携伴出席",
    editCompanion: "修改姓名",
    couple: "哪位可以出席？", both: "两位都出席", only: "仅", neither: "都无法出席",
    food: "餐饮偏好", meat: "肉类", fish: "鱼类", vegan: "纯素",
    drinks: "喜欢哪些饮品？", travel: "您打算如何前往？", track: "您想听哪首歌？",
    other: "其他问题", choose: "请选择", answer: "您的回答", and: "和",
    loading: "正在加载问卷…", reload: "重试", step: "步骤", of: "/",
    loadError: "无法打开问卷。请检查网络连接和邀请链接。",
    error: "无法确认是否已保存。请重试。", edit: "返回问卷",
    stages: ["出席", "餐饮", "其他问题"],
    required: "必填", missing: "请回答：", chooseMeal: "未选择",
    changed: "更改未保存。您可以查看新人已收到的回复。",
    openSaved: "查看已保存的回复", unavailable: "未能核实回复。请向新人确认。",
    demo: "仅供预览，未发送回复。", conflict: "问卷已更新，请刷新页面。",
  },
} as const;

const drinkLabelKeys = { WINE: "wine", CHAMPAGNE: "champagne", STRONG: "spirits", NONE: "noAlcohol" } as const;
const travelLabelKeys = { TRANSFER: "transfer", OWN_CAR: "ownCar", SELF: "self" } as const;

type Props = {
  villa?: boolean;
  compactAttendance?: boolean;
  focusOnMount?: boolean;
  /** Decorative content inside the usual affirmative choice for single and open invitations. */
  acceptArt?: ReactNode;
  couplePicker?: ComponentType<{
    names: [string, string];
    prompt?: string;
    language: LanguageCode;
    value: CoupleAttendanceCode | null;
    onChange: (choice: CoupleAttendanceCode | null) => void;
  }>;
  previewArt?: ReactNode | ((attending: boolean) => ReactNode);
  wrapSelection?: boolean;
  personalizedGuest: PersonalizedGuest | null;
  fallbackErrorText: string;
  isPublic?: boolean;
  languageOverride?: LanguageCode;
  onComplete: (guest: PersonalizedGuest, state: "sent" | "editing") => void;
};

const replyTimeout = 15_000;

type SavedAnswers = Partial<Pick<GuestResponse,
  "status" | "hasPlusOne" | "plusOneName" | "foodPreference" | "partnerFoodPreference" |
  "attendanceChoice" | "customAnswers" |
  "alcoholPreferences" | "transportPreference" | "musicRequest"
>> & { revision?: string };

const villaCopy = {
  RU: {
    preview: "Пробный режим", previewTitle: "Это предпросмотр", noWrite: "Ответ не отправлен.",
    waiting: "Ожидание сервера", sending: "Отправляем ответ", stay: "Пожалуйста, не закрывайте страницу.",
    network: "Ошибка сети", failed: "Не удалось отправить", retry: "Повторить отправку",
    requiredName: "Укажите имя.", requiredAnswer: "Укажите ответ.", requiredOption: "Выберите вариант ответа.",
  },
  EN: {
    preview: "Trial mode", previewTitle: "This is a preview", noWrite: "No response was sent.",
    waiting: "Waiting for the server", sending: "Sending your RSVP", stay: "Please keep this page open.",
    network: "Connection problem", failed: "Couldn’t send your RSVP", retry: "Try sending again",
    requiredName: "Enter a name.", requiredAnswer: "Enter your answer.", requiredOption: "Choose an option.",
  },
  ZH: {
    preview: "试用模式", previewTitle: "这是预览", noWrite: "回复未发送。",
    waiting: "正在等待服务器", sending: "正在提交回复", stay: "请不要关闭此页面。",
    network: "网络错误", failed: "发送失败", retry: "重新发送",
    requiredName: "请输入姓名。", requiredAnswer: "请输入答案。", requiredOption: "请选择一个选项。",
  },
} as const;

// Reuse the same selected state and handlers. Only Villa replaces the legacy
// toggle buttons with native radio/checkbox controls and their keyboard semantics.
function Choice({ group, selected, label, onChoose, multiple, art }: {
  group?: string;
  art?: ReactNode;
  selected: boolean;
  label: string;
  onChoose: () => void;
  multiple?: boolean;
}) {
  if (!group) {
    return <button aria-pressed={selected} className={selected ? "is-selected" : ""} type="button" onClick={onChoose}>
      {multiple && <Check size={12} />}{art ? <>{art}<span>{label}</span></> : label}
    </button>;
  }
  return <label data-villa-choice="">
    <input type={multiple ? "checkbox" : "radio"} name={group} required={!multiple} checked={selected} onChange={onChoose} />
    <span>{label}</span>
  </label>;
}

function guestPath(token: string) {
  return "/api/guests/" + encodeURIComponent(token);
}

function commonPath(slug: string) {
  return "/api/wedding/" + encodeURIComponent(slug) + "/rsvp";
}

export function RsvpQuestionnaire(props: Props) {
  const storeLanguage = useWeddingStore((state) => state.language);
  const c = labels[props.languageOverride ?? storeLanguage];
  const draft = useWeddingStore((state) => state.siteId === "quiz-draft");
  const isPublic = Boolean(props.isPublic && !draft);
  const token = isPublic ? props.personalizedGuest?.magicToken : undefined;
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    token: string; attempt: number; reply: { guest: PersonalizedGuest; answers: SavedAnswers } | null;
  } | null>(null);

  const loadError = useRef<HTMLParagraphElement>(null);
  const focusOnMount = props.focusOnMount || attempt > 0;
  useEffect(() => {
    if (!token) return;
    let disposed = false;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), replyTimeout);
    async function readAnswers(key: string) {
      try {
        const response = await fetch(guestPath(key), { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const reply = await response.json() as { guest: PersonalizedGuest; answers: SavedAnswers };
        if (reply.guest?.magicToken !== key || !reply.answers?.revision) throw new Error();
        if (!disposed) setLoaded({ token: key, reply, attempt });
      } catch {
        if (!disposed) setLoaded({ token: key, reply: null, attempt });
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void readAnswers(token);
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [token, attempt]);

  useEffect(() => {
    if (props.compactAttendance && focusOnMount && loaded?.attempt === attempt && !loaded.reply) {
      return revealResponse(loadError, "center");
    }
  }, [props.compactAttendance, focusOnMount, loaded, attempt]);

  if (token && (loaded?.token !== token || loaded.attempt !== attempt)) {
    return <p role="status">{c.loading}</p>;
  }
  const reply = token ? loaded?.reply : null;
  if (isPublic && props.personalizedGuest && !reply) {
    return <div className="rsvp-form">
      <p className="rsvp-error" ref={loadError} tabIndex={props.compactAttendance ? -1 : undefined} role="alert">{c.loadError}</p>
      <button type="button" onClick={() => setAttempt((value) => value + 1)}>{c.reload}</button>
    </div>;
  }
  return <QuestionnaireForm key={token ?? "common"} {...props} focusOnMount={focusOnMount} isPublic={isPublic}
    personalizedGuest={reply?.guest ?? props.personalizedGuest} saved={reply?.answers ?? {}}
    onReload={() => setAttempt((value) => value + 1)} />;
}

function QuestionnaireForm({ villa, compactAttendance, focusOnMount, wrapSelection, couplePicker: CouplePicker, acceptArt, previewArt, personalizedGuest, fallbackErrorText, isPublic, onComplete, saved, languageOverride, onReload }: Props & { saved: SavedAnswers; onReload: () => void }) {
  const storeLanguage = useWeddingStore((state) => state.language);
  const language = languageOverride ?? storeLanguage;
  const folk = useWeddingStore((state) => state.currentTheme === "FOLK");
  const slug = useWeddingStore((state) => state.slug);
  const configuredQuestions = useWeddingStore((state) => state.customQuestions);
  const customQuestions = visibleRsvpQuestions(configuredQuestions);
  const rsvpQuestionSettings = useWeddingStore((state) => state.rsvpQuestionSettings);
  const text = (key: RsvpLabelKey, fallback: string) => rsvpText(rsvpQuestionSettings, key, fallback);
  const t = weddingCopy[language];
  const c = labels[language];
  const v = villaCopy[language];
  const [requestedStep, setStep] = useState(1);
  const [guestName, setGuestName] = useState("");
  const [status, setStatus] = useState<GuestStatus | null>(saved.status && saved.status !== "PENDING" ? saved.status : null);
  const [hasPlusOne, setHasPlusOne] = useState(saved.hasPlusOne ?? false);
  const savedCompanion = saved.hasPlusOne ? saved.plusOneName?.trim() : undefined;
  const [plusOneName, setPlusOneName] = useState(savedCompanion ?? "");
  const [editingCompanion, setEditingCompanion] = useState(false);
  const [foodPreference, setFoodPreference] = useState(saved.foodPreference || "");
  const [partnerFoodPreference, setPartnerFoodPreference] = useState(saved.partnerFoodPreference || "");
  const [attendanceChoice, setAttendanceChoice] =
    useState<CoupleAttendanceCode | null>(saved.attendanceChoice ?? (saved.status === "DECLINED" ? "NONE" : null));
  const chooseAttendance = (value: CoupleAttendanceCode | null) => {
    setAttendanceChoice(value);
    setStatus(value === null ? null : value === "NONE" ? "DECLINED" : "ACCEPTED");
  };
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(customQuestions.flatMap((question) => {
      const value = saved.customAnswers?.[question.id];
      return typeof value === "string" && (question.type !== "OPTIONS" || question.options.includes(value))
        ? [[question.id, value]] : [];
    })),
  );
  const [alcoholPreferences, setAlcoholPreferences] = useState<AlcoholPreferenceCode[]>(saved.alcoholPreferences ?? []);
  const [transportPreference, setTransportPreference] = useState<TransportPreferenceCode | null>(saved.transportPreference ?? null);
  const [musicRequest, setMusicRequest] = useState(saved.musicRequest ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [previewDone, setPreviewDone] = useState(false);
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const [networkFailure, setNetworkFailure] = useState(false);
  const [conflict, setConflict] = useState(false);
  // Only this mounted form can look up an interrupted submission. Never persist its contents.
  const unconfirmed = useRef<string[]>([]);
  const busy = useRef(false);
  const requestId = useRef<string | null>(null);
  const stepHeading = useRef<HTMLDivElement>(null);
  const previewNotice = useRef<HTMLParagraphElement>(null);
  const sendError = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!compactAttendance) return;
    if (previewDone) return revealResponse(previewNotice, "center");
    if (focusOnMount) return revealResponse(stepHeading, "start");
  }, [compactAttendance, focusOnMount, previewDone]);

  useEffect(() => {
    if (compactAttendance && error) return revealResponse(sendError, "center");
  }, [compactAttendance, error]);

  const questionPrefix = useId() + "-answer-";
  const groupName = (key: string) => villa ? questionPrefix + key : undefined;
  const errorId = useId();
  const errorProps = (id: string) => invalidField === id
    ? { "aria-invalid": true, "aria-describedby": errorId } as const
    : {};
  const fieldError = (id: string, message: string) => invalidField === id
    ? <small id={errorId} role="alert" className="rsvp-error">{message}</small> : null;
  const clearInvalid = (id: string) => { if (invalidField === id) setInvalidField(null); };

  const toggleAlcohol = (value: AlcoholPreferenceCode) => {
    setAlcoholPreferences((current) => {
      if (value === "NONE") {
        return current.includes("NONE") ? [] : ["NONE"];
      }

      const withoutNone = current.filter((item) => item !== "NONE");
      return withoutNone.includes(value)
        ? withoutNone.filter((item) => item !== value)
        : [...withoutNone, value];
    });
  };

  const isDeclined = status === "DECLINED";
  const menu = mealOptions(rsvpQuestionSettings);
  const hasMenuStep = rsvpQuestionSettings.food || rsvpQuestionSettings.alcohol;
  const hasDetailsStep =
    rsvpQuestionSettings.transport ||
    rsvpQuestionSettings.music ||
    customQuestions.length > 0;
  const visibleSteps = [
    1,
    ...(!isDeclined && hasMenuStep ? [2] : []),
    ...(!isDeclined && hasDetailsStep ? [3] : []),
  ];
  const step = visibleSteps.includes(requestedStep) ? requestedStep : visibleSteps[0];
  const currentStepIndex = visibleSteps.indexOf(step);
  const isLastStep = currentStepIndex === visibleSteps.length - 1;
  const moveTo = (newIndex: number) => {
    setStep(visibleSteps[newIndex]);
    setConflict(false);
    setInvalidField(null);
    setError("");
    revealResponse(stepHeading, "start");
  };
  const goNext = () => moveTo(Math.min(currentStepIndex + 1, visibleSteps.length - 1));
  const goBack = () => moveTo(Math.max(currentStepIndex - 1, 0));

  const progressSteps = visibleSteps;
  const stepLabel = `${c.step} ${currentStepIndex + 1} ${c.of} ${progressSteps.length}`;
  const stepTitle = c.stages[step - 1];
  const primaryAttending = !isDeclined && (!personalizedGuest?.isCouple || attendanceChoice !== "PARTNER");
  const partnerAttending = !isDeclined && (personalizedGuest?.isCouple
    ? attendanceChoice === "BOTH" || attendanceChoice === "PARTNER"
    : rsvpQuestionSettings.plusOne && hasPlusOne);
  // Named cards already identify both people. On the menu, each name should
  // appear just once above their own field, including partner-only attendance.
  const namedCards = (CouplePicker || compactAttendance) && personalizedGuest?.isCouple;
  const couplePrompt = text("couple", compactAttendance ? "" : c.couple);
  const separateMeals = namedCards && step === 2 && rsvpQuestionSettings.food;
  const showPrimary = !namedCards || (step !== 1 && primaryAttending);
  const showPartner = personalizedGuest?.isCouple && (!namedCards || (step !== 1 && partnerAttending && !separateMeals));
  const canContinue = !!status && (!personalizedGuest?.isCouple || !!attendanceChoice)
    && Boolean(personalizedGuest || guestName.trim())
    && (isDeclined || personalizedGuest?.isCouple || !rsvpQuestionSettings.plusOne || !hasPlusOne || Boolean(plusOneName.trim()));
  const activeAnswers = () => Object.fromEntries(customQuestions.flatMap(question => {
    const value = customAnswers[question.id]?.trim();
    return value && (question.type !== "OPTIONS" || question.options.includes(value)) ? [[question.id, value]] : [];
  }));

  async function restore() {
    if (busy.current) return;
    if (personalizedGuest) return onReload();
    if (!slug) return;
    busy.current = true;
    setIsSaving(true);
    setError("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), replyTimeout);
    try {
      for (const body of unconfirmed.current) {
        const response = await fetch(commonPath(slug), {
          method: "POST", cache: "no-store", signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lookup: JSON.parse(body) }),
        });
        if (response.status === 409) continue;
        if (response.status === 400) continue;
        if (!response.ok) throw new Error();
        const result = await response.json() as { guest?: PersonalizedGuest };
        if (!result.guest?.magicToken) throw new Error();
        return onComplete(result.guest, "editing");
      }
      setConflict(false);
      setError(c.unavailable);
    } catch {
      setError(c.loadError);
    } finally {
      window.clearTimeout(timeout);
      busy.current = false;
      setIsSaving(false);
    }
  }

  const submit = async () => {
    if (!canContinue || busy.current || conflict) return;
    const answers = activeAnswers();
    const missing = !isDeclined && customQuestions.find(question => question.required && !Object.hasOwn(answers, question.id));
    if (missing) {
      if (villa || compactAttendance) {
        setError("");
        setInvalidField("custom:" + missing.id);
      } else setError(c.missing + " " + missing.title);
      document.getElementById(questionPrefix + missing.id)?.focus();
      return;
    }
    setError("");
    setConflict(false);
    setInvalidField(null);
    if (villa) setNetworkFailure(false);
    if (!isPublic) {
      setPreviewDone(true);
      return;
    }

    busy.current = true;
    setIsSaving(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), replyTimeout);
    let body = "";
    const rememberAttempt = () => {
      if (personalizedGuest || !body || unconfirmed.current.includes(body)) return;
      // Bound lookup work, but retain the first attempt through repeated outages.
      const pending = unconfirmed.current;
      if (pending.length >= 3) pending.splice(1, 1);
      pending.push(body);
    };
    try {
      if (!personalizedGuest && !slug) throw new Error(c.loadError);
      if (!personalizedGuest && !requestId.current) requestId.current = crypto.randomUUID();
      const url = personalizedGuest
        ? guestPath(personalizedGuest.magicToken)
        : commonPath(slug ?? "");
      body = JSON.stringify({
        ...(personalizedGuest ? { revision: saved.revision } : { name: guestName.trim(), requestId: requestId.current, language }),
        status, attendanceChoice: personalizedGuest?.isCouple ? attendanceChoice : null,
        ...(!isDeclined && {
          ...(rsvpQuestionSettings.plusOne && !personalizedGuest?.isCouple && {
            hasPlusOne,
            ...(hasPlusOne && plusOneName.trim() !== savedCompanion && { plusOneName: plusOneName.trim() }),
          }),
          ...(rsvpQuestionSettings.food && {
            ...(primaryAttending && { foodPreference: menu.includes(foodPreference) ? foodPreference : null }),
            ...(partnerAttending && { partnerFoodPreference: menu.includes(partnerFoodPreference) ? partnerFoodPreference : null }),
          }),
          ...(rsvpQuestionSettings.alcohol && { alcoholPreferences }),
          ...(rsvpQuestionSettings.transport && { transportPreference }),
          ...(rsvpQuestionSettings.music && { musicRequest: musicRequest.trim() }),
          customAnswers: answers,
          questionTitles: Object.fromEntries(customQuestions.map(({ id, title }) => [id, title])),
        }),
      });
      const response = await fetch(url, {
        method: personalizedGuest ? "PATCH" : "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body,
      });
      const result = await response.json().catch(() => null) as { guest?: PersonalizedGuest; error?: string } | null;
      if (!response.ok || !result?.guest?.magicToken) {
        if (response.status === 409 && (personalizedGuest || unconfirmed.current.length)) {
          setConflict(true);
          setError(c.changed);
          return;
        }
        if (response.ok || response.status >= 500) rememberAttempt();
        if (villa && response.status >= 500) setNetworkFailure(true);
        setError(language === "RU" ? result?.error || fallbackErrorText || c.error : response.status === 409 ? c.conflict : c.error);
        return;
      }
      onComplete(result.guest, "sent");
    } catch {
      rememberAttempt();
      if (villa) setNetworkFailure(true);
      setError(c.error);
    } finally {
      window.clearTimeout(timeout);
      busy.current = false;
      setIsSaving(false);
    }
  };

  // Native selects crop long labels to one line. Keep the actual control,
  // focus, and picker; editions can wrap the selected value on narrow paper.
  function displayChoice(caption: string, select: ReactElement) {
    if (wrapSelection || compactAttendance) {
      return <span data-rsvp-selection="" className={wrapSelection ? undefined : s.selection}>
        {select}<span aria-hidden="true">{caption}</span>
      </span>;
    }
    return villa ? <span data-villa-select="">{select}<span aria-hidden="true">{caption}</span></span> : select;
  }

  function mealField(value: string, change: (value: string) => void) {
    const mealName = (item: string) => rsvpQuestionSettings.mealOptions?.length ? item
      : item === "Мясо" ? c.meat : item === "Рыба" ? c.fish : c.vegan;
    const selected = menu.includes(value) ? value : "";
    return <label><span>{text("food", c.food)}</span>
      {displayChoice(selected ? mealName(selected) : c.chooseMeal,
        <select value={selected} onChange={(event) => change(event.currentTarget.value)}>
          <option value="">{c.chooseMeal}</option>
          {menu.map(item => <option value={item} key={item}>{mealName(item)}</option>)}
        </select>,
      )}
    </label>;
  }
  if (villa && (previewDone || isSaving || networkFailure)) {
    return (
      <div className="rsvp-form rsvp-questionnaire" onClick={(event) => event.stopPropagation()}>
        <div role={networkFailure ? "alert" : "status"}>
          <span data-villa-caption="">{previewDone ? v.preview : networkFailure ? v.network : v.waiting}</span>
          <h3>{previewDone ? v.previewTitle : networkFailure ? v.failed : v.sending}</h3>
          <p className={networkFailure ? "rsvp-error" : undefined}>
            {previewDone ? v.noWrite : networkFailure ? error : v.stay}
          </p>
        </div>
        {isSaving && <button type="button" disabled>{t.saving}</button>}
        {networkFailure && <button type="button" onClick={() => void submit()}>{v.retry}</button>}
        {!isSaving && <button type="button" data-villa-outline="" onClick={() => {
          setPreviewDone(false);
          setNetworkFailure(false);
          setError("");
        }}>{c.edit}</button>}
      </div>
    );
  }

  if (conflict) {
    return <div className={`rsvp-form rsvp-questionnaire ${s.form}`} data-rsvp-active={compactAttendance || undefined}
      aria-busy={isSaving} onClick={(event) => event.stopPropagation()}>
      <p className="rsvp-error" ref={sendError} tabIndex={-1} role="alert">{error || c.loading}</p>
      <div className={`rsvp-navigation ${s.navigation}`}>
        <button type="button" disabled={isSaving} onClick={() => void restore()}>{c.openSaved}</button>
      </div>
    </div>;
  }

  if (previewDone) {
    return <div className={`rsvp-form ${s.receipt}`} onClick={(event) => event.stopPropagation()}>
      {typeof previewArt === "function" ? previewArt(!isDeclined) : previewArt}
      <p role="status" ref={previewNotice} tabIndex={compactAttendance ? -1 : undefined}><Check size={18} aria-hidden />{c.demo}</p>
      <button type="button" onClick={() => {
        setPreviewDone(false);
        if (compactAttendance && !focusOnMount) revealResponse(stepHeading, "start");
      }}>{c.edit}</button>
    </div>;
  }

  const progress = (
    <div className={`rsvp-progress ${s.progress}`} role="progressbar"
      aria-valuemin={1} aria-valuemax={progressSteps.length} aria-valuenow={currentStepIndex + 1}
      aria-label={stepLabel}>
      {progressSteps.map((item, index) => (
        <i key={item} className={index <= currentStepIndex ? "is-active" : ""} />
      ))}
    </div>
  );

  return (
    <div className={`rsvp-form rsvp-questionnaire ${s.form}`} data-rsvp-active={compactAttendance || undefined} aria-busy={isSaving} inert={isSaving}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={villa ? (event) => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing || !(event.target instanceof HTMLInputElement)) return;
        event.preventDefault();
        if (event.repeat) return;
        if (event.target.type !== "text") {
          event.target.click();
          return;
        }
        if (!canContinue) {
          const empty = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>("input[required]"))
            .find(field => field.type === "text" ? !field.value.trim() : !field.validity.valid);
          if (empty?.type === "text") setInvalidField(empty.autocomplete === "name" ? "name" : "companion");
          empty?.focus();
        } else if (isLastStep) void submit();
        else goNext();
      } : undefined}
    >
      {villa ? (
        <div ref={stepHeading} tabIndex={-1} role="group" aria-label={stepLabel + ": " + stepTitle}>
          <span data-villa-caption="">{stepLabel}</span>
          <h3>{step === 1 && personalizedGuest
            ? personalizedGuest.isCouple
              ? `${personalizedGuest.name} ${c.and} ${personalizedGuest.partnerName}`
              : personalizedGuest.name
            : stepTitle}</h3>
        </div>
      ) : folk ? (
        <div data-rsvp-step-heading="" ref={stepHeading} tabIndex={-1} role="group" aria-label={stepLabel + ": " + stepTitle}>
          <span data-rsvp-step-label="" aria-hidden="true">{stepLabel}</span>
          <p className={s.stepTitle}>{stepTitle}</p>
          {progress}
        </div>
      ) : <div data-rsvp-step-heading={compactAttendance ? "" : undefined} ref={stepHeading} tabIndex={-1} role="group" aria-label={stepLabel + ": " + stepTitle}>
        {(!compactAttendance || step !== 1) && <p className={s.stepTitle}>{stepTitle}</p>}
        {progress}
      </div>}

      {personalizedGuest && !(step === 1 && villa) && (showPrimary || showPartner) && (
        <p className="personal-rsvp-copy">
          {[showPrimary && personalizedGuest.name, showPartner && personalizedGuest.partnerName].filter(Boolean).join(` ${c.and} `)}
        </p>
      )}

      {step === 1 && (
        <div className="rsvp-step">
          {!personalizedGuest && (
            <label>
              <span>{t.yourName}{villa && " *"}</span>
              <input
                required maxLength={120} autoComplete="name"
                value={guestName}
                placeholder={villa ? c.answer : t.namePlaceholder}
                {...errorProps("name")}
                onChange={(event) => { setGuestName(event.target.value); clearInvalid("name"); }}
                onBlur={villa ? (event) => { if (!event.target.value.trim()) setInvalidField("name"); } : undefined}
              />
              {fieldError("name", v.requiredName)}
            </label>
          )}
          {personalizedGuest?.isCouple && CouplePicker ? (
            <CouplePicker
              names={[personalizedGuest.name, personalizedGuest.partnerName]}
              prompt={text("couple", "")}
              language={language}
              value={attendanceChoice}
              onChange={chooseAttendance}
            />
          ) : personalizedGuest?.isCouple ? (
            <div className="rsvp-couple-attendance" role="group"
              aria-label={villa ? undefined : couplePrompt || coupleCopy[language].group} aria-labelledby={groupName("couple")}>
              {couplePrompt && <p className="rsvp-question" id={groupName("couple")}>{couplePrompt}{villa && " *"}</p>}
              {(compactAttendance ? coupleOptions([personalizedGuest.name, personalizedGuest.partnerName], language) : [
                ["BOTH", c.both],
                ["PRIMARY", `${c.only} ${personalizedGuest.name}`],
                ["PARTNER", `${c.only} ${personalizedGuest.partnerName}`],
                ["NONE", c.neither],
              ] as Array<[CoupleAttendanceCode, string]>).map(([value, label]) => (
                <Choice
                  key={value} group={groupName("attendance")} label={label}
                  selected={attendanceChoice === value}
                  onChoose={() => chooseAttendance(value)}
                />
              ))}
            </div>
          ) : <>
            {villa && <p className="rsvp-question" id={groupName("decision")}>{text("attendance", t.attendingQuestion)} *</p>}
            <div className="rsvp-status" role={villa ? "group" : undefined} aria-labelledby={groupName("decision")}>
              <Choice group={groupName("attendance")} label={text("accept", t.accepted)} art={acceptArt}
                selected={status === "ACCEPTED"} onChoose={() => setStatus("ACCEPTED")} />
              <Choice group={groupName("attendance")} label={text("decline", t.declined)}
                selected={status === "DECLINED"} onChoose={() => { setStatus("DECLINED"); clearInvalid("companion"); }} />
            </div>
          </>}
          {status === "ACCEPTED" &&
            rsvpQuestionSettings.plusOne &&
            !personalizedGuest?.isCouple && (
            <>
              <p className="rsvp-question" id={groupName("plus")}>{text("plusOne", c.plus)}</p>
              <div className="rsvp-status" role={villa ? "group" : undefined} aria-labelledby={groupName("plus")}>
                <Choice group={groupName("party")} label={text("alone", c.alone)}
                  selected={!hasPlusOne} onChoose={() => { setHasPlusOne(false); clearInvalid("companion"); }} />
                <Choice group={groupName("party")} label={text("together", c.together)}
                  selected={hasPlusOne} onChoose={() => setHasPlusOne(true)} />
              </div>
              {hasPlusOne && savedCompanion && !editingCompanion && (
                <div className="rsvp-partner-menu">
                  <strong>{savedCompanion}</strong>
                  <button type="button" onClick={() => setEditingCompanion(true)}>{c.editCompanion}</button>
                </div>
              )}
              {hasPlusOne && (!savedCompanion || editingCompanion) && (
                <label>
                  <span>{text("companion", c.guest)}{villa && " *"}</span>
                  <input
                    value={plusOneName} maxLength={160} required
                    placeholder={t.plusOnePlaceholder}
                    {...errorProps("companion")}
                    onChange={(event) => { setPlusOneName(event.target.value); clearInvalid("companion"); }}
                    onBlur={villa ? (event) => { if (!event.target.value.trim()) setInvalidField("companion"); } : undefined}
                  />
                  {fieldError("companion", v.requiredName)}
                </label>
              )}
            </>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="rsvp-step">
          {primaryAttending && rsvpQuestionSettings.food && mealField(foodPreference, setFoodPreference)}
          {partnerAttending && (rsvpQuestionSettings.food) && (
            <div className="rsvp-partner-menu">
              <strong>{personalizedGuest?.isCouple ? personalizedGuest.partnerName : plusOneName.trim()}</strong>
              {rsvpQuestionSettings.food && mealField(partnerFoodPreference, setPartnerFoodPreference)}
            </div>
          )}
          {rsvpQuestionSettings.alcohol && (
            <fieldset className="rsvp-options">
              <legend>{text("alcohol", c.drinks)}</legend>
              {alcoholPreferenceCodes.map((value) => (
                <Choice key={value} group={groupName("drinks")} multiple
                  label={text(drinkLabelKeys[value], c[value])} selected={alcoholPreferences.includes(value)}
                  onChoose={() => toggleAlcohol(value)} />
              ))}
            </fieldset>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="rsvp-step">
          {rsvpQuestionSettings.transport && (
            <fieldset className="rsvp-options rsvp-transport">
              <legend>{text("transport", c.travel)}</legend>
              {(["TRANSFER", "OWN_CAR", "SELF"] as const).map((option) => (
                <button
                  key={option}
                  aria-pressed={transportPreference === option}
                  className={
                    transportPreference === option ? "is-selected" : ""
                  }
                  type="button"
                  onClick={() => setTransportPreference(current => current === option ? null : option)}
                >
                  <Check size={12} />
                  {text(travelLabelKeys[option], c[option])}
                </button>
              ))}
            </fieldset>
          )}
          {rsvpQuestionSettings.music && (
            <label>
              <span>{text("music", c.track)}</span>
              <input
                value={musicRequest}
                maxLength={300} placeholder={villa ? c.answer : t.trackPlaceholder}
                onChange={(event) => setMusicRequest(event.target.value)}
              />
            </label>
          )}
          {customQuestions.map((question) => (
            <label key={question.id}>
              <span>{question.title}{question.required && (villa ? " *" : <small className={s.required}> · {c.required}</small>)}</span>
              {question.type === "OPTIONS" ? displayChoice(
                question.options.includes(customAnswers[question.id]) ? customAnswers[question.id] : c.choose,
                <select id={questionPrefix + question.id} required={question.required}
                  value={question.options.includes(customAnswers[question.id]) ? customAnswers[question.id] : ""}
                  {...errorProps("custom:" + question.id)}
                  onChange={(event) => {
                    clearInvalid("custom:" + question.id);
                    setCustomAnswers((answers) => ({ ...answers, [question.id]: event.target.value }));
                  }}
                >
                  <option value="">{c.choose}</option>
                  {question.options.map((option) => (
                    <option value={option} key={option}>{option}</option>
                  ))}
                </select>,
              ) : (
                <input id={questionPrefix + question.id} required={question.required}
                  value={customAnswers[question.id] ?? ""}
                  maxLength={500} placeholder={c.answer}
                  {...errorProps("custom:" + question.id)}
                  onChange={(event) => {
                    clearInvalid("custom:" + question.id);
                    setCustomAnswers((answers) => ({ ...answers, [question.id]: event.target.value }));
                  }}
                />
              )}
              {fieldError("custom:" + question.id, compactAttendance
                ? c.missing + " " + question.title
                : question.type === "OPTIONS" ? v.requiredOption : v.requiredAnswer)}
            </label>
          ))}
        </div>
      )}

      <div className={compactAttendance ? `rsvp-navigation ${s.navigation}` : "rsvp-navigation"}>
        {currentStepIndex > 0 && (
          <button type="button" onClick={goBack}>
            <ChevronLeft size={14} /> {t.back}
          </button>
        )}
        {!isLastStep ? (
          <button
            type="button"
            disabled={isSaving || !canContinue}
            data-villa-next={villa && !isDeclined ? "" : undefined}
            onClick={() =>
              isDeclined ? void submit() : goNext()
            }
          >
            {isSaving ? t.saving : isDeclined ? t.submit : t.continue}
            {!isDeclined && <ChevronRight size={14} />}
          </button>
        ) : (
          <button type="button" disabled={isSaving || !canContinue} onClick={() => void submit()}>
            {isSaving ? t.saving : t.submit}
          </button>
        )}
      </div>
      {error && <p className="rsvp-error" ref={sendError} tabIndex={compactAttendance ? -1 : undefined} role="alert">{error}</p>}

    </div>
  );
}
