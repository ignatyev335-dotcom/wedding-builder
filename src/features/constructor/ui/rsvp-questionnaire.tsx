"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  alcoholPreferenceCodes,
  type AlcoholPreferenceCode,
  type CoupleAttendanceCode,
  type GuestResponse,
  type GuestStatus,
  type PersonalizedGuest,
  type TransportPreferenceCode,
} from "@/entities/wedding/model";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import { weddingCopy } from "@/features/wedding/lib/wedding-copy";

const labels = {
  RU: {
    WINE: "Вино", CHAMPAGNE: "Шампанское", STRONG: "Крепкий алкоголь", NONE: "Я не пью",
    TRANSFER: "Нужен трансфер", OWN_CAR: "На своей машине", SELF: "Доберусь самостоятельно",
    guest: "Имя спутника или спутницы", plus: "Вы будете со спутником?", alone: "Буду один", together: "Буду с парой",
    couple: "Кто сможет быть с нами?", both: "Придём оба", only: "Только", neither: "Не сможем прийти",
    food: "Предпочтение в еде", meat: "Мясо", fish: "Рыба", vegan: "Веган",
    allergies: "Аллергии и ограничения", drinks: "Какие напитки вы предпочитаете?",
    travel: "Как вы планируете добраться?", track: "Под какой трек вы точно пойдёте танцевать?",
    other: "Дополнительный вопрос", choose: "Выберите вариант", answer: "Ваш ответ", and: "и",
    loading: "Загружаем анкету…", reload: "Повторить", step: "Шаг", of: "из",
    loadError: "Не удалось открыть анкету. Проверьте соединение и ссылку.",
    error: "Не удалось подтвердить сохранение. Попробуйте ещё раз.", edit: "Вернуться к анкете",
    demo: "Это предпросмотр. Ответ не отправлен.", conflict: "Анкета изменилась. Обновите страницу.",
  },
  EN: {
    WINE: "Wine", CHAMPAGNE: "Champagne", STRONG: "Spirits", NONE: "No alcohol",
    TRANSFER: "Shuttle", OWN_CAR: "By car", SELF: "I’ll make my own way",
    guest: "Your guest’s name", plus: "Are you bringing a guest?", alone: "Just me", together: "With a guest",
    couple: "Who will join us?", both: "Both of us", only: "Only", neither: "Neither of us",
    food: "Meal preference", meat: "Meat", fish: "Fish", vegan: "Vegan",
    allergies: "Allergies and dietary needs", drinks: "What would you like to drink?",
    travel: "How will you get there?", track: "What song will get you dancing?",
    other: "Additional question", choose: "Choose an option", answer: "Your answer", and: "and",
    loading: "Loading your RSVP…", reload: "Retry", step: "Step", of: "of",
    loadError: "Couldn’t open this RSVP. Check your connection and invitation link.",
    error: "Couldn’t confirm your RSVP. Please try again.", edit: "Back to the RSVP",
    demo: "Preview only. No response was sent.", conflict: "The RSVP has changed. Please refresh the page.",
  },
  ZH: {
    WINE: "葡萄酒", CHAMPAGNE: "香槟", STRONG: "烈酒", NONE: "不饮酒",
    TRANSFER: "需要接送", OWN_CAR: "自驾", SELF: "自行前往",
    guest: "同行者姓名", plus: "您会携伴出席吗？", alone: "独自出席", together: "携伴出席",
    couple: "哪位可以出席？", both: "两位都出席", only: "仅", neither: "都无法出席",
    food: "餐饮偏好", meat: "肉类", fish: "鱼类", vegan: "纯素",
    allergies: "过敏和饮食限制", drinks: "喜欢哪些饮品？", travel: "您打算如何前往？", track: "您想听哪首歌？",
    other: "其他问题", choose: "请选择", answer: "您的回答", and: "和",
    loading: "正在加载问卷…", reload: "重试", step: "步骤", of: "/",
    loadError: "无法打开问卷。请检查网络连接和邀请链接。",
    error: "无法确认是否已保存。请重试。", edit: "返回问卷",
    demo: "仅供预览，未发送回复。", conflict: "问卷已更新，请刷新页面。",
  },
} as const;

type Props = {
  personalizedGuest: PersonalizedGuest | null;
  fallbackErrorText: string;
  isPublic?: boolean;
  onComplete: (guest: PersonalizedGuest) => void;
};

type SavedAnswers = Partial<Pick<GuestResponse,
  "status" | "hasPlusOne" | "plusOneName" | "foodPreference" | "partnerFoodPreference" |
  "allergies" | "partnerAllergies" | "attendanceChoice" | "customAnswers" |
  "alcoholPreferences" | "transportPreference" | "musicRequest"
>> & { revision?: string };

function guestPath(token: string) {
  return "/api/guests/" + encodeURIComponent(token);
}

export function RsvpQuestionnaire(props: Props) {
  const language = useWeddingStore((state) => state.language);
  const c = labels[language];
  const draft = useWeddingStore((state) => state.siteId === "quiz-draft");
  const isPublic = Boolean(props.isPublic && !draft);
  const token = isPublic ? props.personalizedGuest?.magicToken : undefined;
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ token: string; answers: SavedAnswers | null; attempt: number } | null>(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    async function readAnswers(key: string) {
      try {
        const response = await fetch(guestPath(key), { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const result = await response.json() as { answers?: SavedAnswers };
        if (!result.answers?.revision) throw new Error();
        if (!controller.signal.aborted) setLoaded({ token: key, answers: result.answers, attempt });
      } catch {
        if (!controller.signal.aborted) setLoaded({ token: key, answers: null, attempt });
      }
    }
    void readAnswers(token);
    return () => controller.abort();
  }, [token, attempt]);

  if (token && (loaded?.token !== token || loaded.attempt !== attempt)) {
    return <p role="status">{c.loading}</p>;
  }
  if (token && !loaded?.answers) {
    return <div className="rsvp-form">
      <p className="rsvp-error" role="alert">{c.loadError}</p>
      <button type="button" onClick={() => setAttempt((value) => value + 1)}>{c.reload}</button>
    </div>;
  }
  return <QuestionnaireForm key={token ?? "common"} {...props} isPublic={isPublic} saved={token ? loaded?.answers ?? {} : {}} />;
}

function QuestionnaireForm({ personalizedGuest, fallbackErrorText, isPublic, onComplete, saved }: Props & { saved: SavedAnswers }) {
  const language = useWeddingStore((state) => state.language);
  const folk = useWeddingStore((state) => state.currentTheme === "FOLK");
  const slug = useWeddingStore((state) => state.slug);
  const customQuestions = useWeddingStore((state) => state.customQuestions);
  const rsvpQuestionSettings = useWeddingStore((state) => state.rsvpQuestionSettings);
  const t = weddingCopy[language];
  const c = labels[language];
  const [step, setStep] = useState(1);
  const [guestName, setGuestName] = useState(personalizedGuest?.name ?? "");
  const [status, setStatus] = useState<GuestStatus>(saved.status === "DECLINED" ? "DECLINED" : "ACCEPTED");
  const [hasPlusOne, setHasPlusOne] = useState(saved.hasPlusOne ?? false);
  const [plusOneName, setPlusOneName] = useState(saved.plusOneName ?? "");
  const [foodPreference, setFoodPreference] = useState(saved.foodPreference || "Мясо");
  const [partnerFoodPreference, setPartnerFoodPreference] = useState(saved.partnerFoodPreference || "Мясо");
  const [allergies, setAllergies] = useState(saved.allergies ?? "");
  const [partnerAllergies, setPartnerAllergies] = useState(saved.partnerAllergies ?? "");
  const [attendanceChoice, setAttendanceChoice] =
    useState<CoupleAttendanceCode>(saved.attendanceChoice ?? (saved.status === "DECLINED" ? "NONE" : "BOTH"));
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(customQuestions.flatMap((question) => {
      const value = saved.customAnswers?.[question.id];
      return typeof value === "string" && (question.type !== "OPTIONS" || question.options.includes(value))
        ? [[question.id, value]] : [];
    })),
  );
  const [alcoholPreferences, setAlcoholPreferences] = useState<AlcoholPreferenceCode[]>(saved.alcoholPreferences ?? []);
  const [transportPreference, setTransportPreference] = useState<TransportPreferenceCode>(saved.transportPreference ?? "SELF");
  const [musicRequest, setMusicRequest] = useState(saved.musicRequest ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [previewDone, setPreviewDone] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const requestId = useRef<string | null>(null);
  const stepHeading = useRef<HTMLDivElement>(null);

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

  const hasMenuStep = rsvpQuestionSettings.food || rsvpQuestionSettings.alcohol;
  const hasDetailsStep =
    rsvpQuestionSettings.transport ||
    rsvpQuestionSettings.music ||
    customQuestions.length > 0;
  const visibleSteps = [
    1,
    ...(hasMenuStep ? [2] : []),
    ...(hasDetailsStep ? [3] : []),
  ];
  const currentStepIndex = Math.max(0, visibleSteps.indexOf(step));
  const isLastStep = currentStepIndex === visibleSteps.length - 1;
  const moveTo = (newIndex: number) => {
    setStep(visibleSteps[newIndex]);
    if (folk) requestAnimationFrame(() => {
      const node = stepHeading.current;
      if (!node) return;
      node.focus({ preventScroll: true });
      // The next group can be much taller than the last. Keep its header
      // visible when a guest advances from a button at the bottom of the sheet.
      const bounds = node.getBoundingClientRect();
      if (bounds.top < 56 || bounds.bottom > window.innerHeight - 24) {
        node.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
  };
  const goNext = () => moveTo(Math.min(currentStepIndex + 1, visibleSteps.length - 1));
  const goBack = () => moveTo(Math.max(currentStepIndex - 1, 0));

  const isDeclined = status === "DECLINED";
  const progressSteps = folk && isDeclined ? [1] : visibleSteps;
  const stepLabel = `${c.step} ${currentStepIndex + 1} ${c.of} ${progressSteps.length}`;
  const showPartnerMenu = !isDeclined && rsvpQuestionSettings.food && (personalizedGuest?.isCouple
    ? attendanceChoice === "BOTH" || attendanceChoice === "PARTNER"
    : rsvpQuestionSettings.plusOne && hasPlusOne);
  const canContinue = Boolean(personalizedGuest || guestName.trim()) &&
    (isDeclined || !rsvpQuestionSettings.plusOne || !hasPlusOne || Boolean(plusOneName.trim()));

  const submit = async () => {
    if (!canContinue || busy.current) return;
    if (!isPublic || new URLSearchParams(window.location.search).has("editorPreview")) {
      setPreviewDone(true);
      return;
    }

    busy.current = true;
    setIsSaving(true);
    setError("");
    try {
      if (!personalizedGuest && !slug) throw new Error(c.loadError);
      if (!personalizedGuest && !requestId.current) requestId.current = crypto.randomUUID();
      const url = personalizedGuest
        ? guestPath(personalizedGuest.magicToken)
        : "/api/wedding/" + encodeURIComponent(slug ?? "") + "/rsvp";
      const response = await fetch(url, {
        method: personalizedGuest ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          ...(personalizedGuest ? { revision: saved.revision } : { name: guestName.trim(), requestId: requestId.current, language }),
          status, attendanceChoice: personalizedGuest?.isCouple ? attendanceChoice : null,
          ...(!isDeclined && {
            ...(rsvpQuestionSettings.plusOne && !personalizedGuest?.isCouple && {
              hasPlusOne, plusOneName: hasPlusOne ? plusOneName.trim() : null,
            }),
            ...(rsvpQuestionSettings.food && {
              foodPreference, allergies: allergies.trim(),
              ...(showPartnerMenu && { partnerFoodPreference, partnerAllergies: partnerAllergies.trim() }),
            }),
            ...(rsvpQuestionSettings.alcohol && { alcoholPreferences }),
            ...(rsvpQuestionSettings.transport && { transportPreference }),
            ...(rsvpQuestionSettings.music && { musicRequest: musicRequest.trim() }),
            customAnswers,
          }),
        }),
      });
      const result = await response.json().catch(() => null) as { guest?: PersonalizedGuest; error?: string } | null;
      if (!response.ok || !result?.guest?.magicToken) {
        setError(language === "RU" ? result?.error || fallbackErrorText || c.error : response.status === 409 ? c.conflict : c.error);
        return;
      }
      onComplete(result.guest);
    } catch {
      setError(c.error);
    } finally {
      busy.current = false;
      setIsSaving(false);
    }
  };

  if (previewDone) {
    return <div className="rsvp-form" onClick={(event) => event.stopPropagation()}>
      <p role="status">{c.demo}</p>
      <button type="button" onClick={() => setPreviewDone(false)}>{c.edit}</button>
    </div>;
  }

  const progress = (
    <div className="rsvp-progress" role="progressbar"
      aria-valuemin={1} aria-valuemax={progressSteps.length} aria-valuenow={currentStepIndex + 1}
      aria-label={stepLabel}>
      {progressSteps.map((item, index) => (
        <i key={item} className={index <= currentStepIndex ? "is-active" : ""} />
      ))}
    </div>
  );

  return (
    <div className="rsvp-form rsvp-questionnaire" aria-busy={isSaving} inert={isSaving} onClick={(event) => event.stopPropagation()}>
      {folk ? (
        <div data-rsvp-step-heading="" ref={stepHeading} tabIndex={-1} role="group" aria-label={stepLabel}>
          <span data-rsvp-step-label="" aria-hidden="true">{stepLabel}</span>
          {progress}
        </div>
      ) : progress}

      {personalizedGuest && (
        <p className="personal-rsvp-copy">
          {personalizedGuest.isCouple
            ? `${personalizedGuest.name} ${c.and} ${personalizedGuest.partnerName}`
            : personalizedGuest.name}
        </p>
      )}

      {step === 1 && (
        <div className="rsvp-step">
          {!personalizedGuest && (
            <label>
              <span>{t.yourName}</span>
              <input
                required maxLength={120} autoComplete="name"
                value={guestName}
                placeholder={t.namePlaceholder}
                onChange={(event) => setGuestName(event.target.value)}
              />
            </label>
          )}
          {personalizedGuest?.isCouple ? (
            <div className="rsvp-couple-attendance">
              <p className="rsvp-question">{c.couple}</p>
              {([
                ["BOTH", c.both],
                ["PRIMARY", `${c.only} ${personalizedGuest.name}`],
                ["PARTNER", `${c.only} ${personalizedGuest.partnerName}`],
                ["NONE", c.neither],
              ] as Array<[CoupleAttendanceCode, string]>).map(([value, label]) => (
                <button
                  aria-pressed={attendanceChoice === value} className={attendanceChoice === value ? "is-selected" : ""}
                  type="button"
                  key={value}
                  onClick={() => {
                    setAttendanceChoice(value);
                    setStatus(value === "NONE" ? "DECLINED" : "ACCEPTED");
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : <div className="rsvp-status">
            <button
              aria-pressed={status === "ACCEPTED"} className={status === "ACCEPTED" ? "is-selected" : ""}
              type="button"
              onClick={() => setStatus("ACCEPTED")}
            >
              {t.accepted}
            </button>
            <button
              aria-pressed={status === "DECLINED"} className={status === "DECLINED" ? "is-selected" : ""}
              type="button"
              onClick={() => setStatus("DECLINED")}
            >
              {t.declined}
            </button>
          </div>}
          {status === "ACCEPTED" &&
            rsvpQuestionSettings.plusOne &&
            !personalizedGuest?.isCouple && (
            <>
              <p className="rsvp-question">{c.plus}</p>
              <div className="rsvp-status">
                <button
                  aria-pressed={!hasPlusOne} className={!hasPlusOne ? "is-selected" : ""}
                  type="button"
                  onClick={() => setHasPlusOne(false)}
                >
                  {c.alone}
                </button>
                <button
                  aria-pressed={hasPlusOne} className={hasPlusOne ? "is-selected" : ""}
                  type="button"
                  onClick={() => setHasPlusOne(true)}
                >
                  {c.together}
                </button>
              </div>
              {hasPlusOne && (
                <label>
                  <span>{c.guest}</span>
                  <input
                    value={plusOneName} maxLength={160} required
                    placeholder={t.plusOnePlaceholder}
                    onChange={(event) => setPlusOneName(event.target.value)}
                  />
                </label>
              )}
            </>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="rsvp-step">
          {rsvpQuestionSettings.food && (!personalizedGuest?.isCouple ||
            attendanceChoice === "BOTH" ||
            attendanceChoice === "PRIMARY") && <label>
            <span>{c.food}</span>
            <select
              value={foodPreference}
              onChange={(event) => setFoodPreference(event.target.value)}
            >
              <option value="Мясо">{c.meat}</option>
              <option value="Рыба">{c.fish}</option>
              <option value="Веган">{c.vegan}</option>
            </select>
          </label>}
          {rsvpQuestionSettings.food && (!personalizedGuest?.isCouple ||
            attendanceChoice === "BOTH" ||
            attendanceChoice === "PRIMARY") && <label>
            <span>{c.allergies}</span>
            <input
              value={allergies}
              maxLength={500} placeholder={t.allergiesPlaceholder}
              onChange={(event) => setAllergies(event.target.value)}
            />
          </label>}
          {showPartnerMenu && (
              <div className="rsvp-partner-menu">
                <strong>{personalizedGuest?.isCouple ? personalizedGuest.partnerName : plusOneName.trim()}</strong>
                <label>
                  <span>{c.food}</span>
                  <select
                    value={partnerFoodPreference}
                    onChange={(event) =>
                      setPartnerFoodPreference(event.target.value)
                    }
                  >
                    <option value="Мясо">{c.meat}</option>
                    <option value="Рыба">{c.fish}</option>
                    <option value="Веган">{c.vegan}</option>
                  </select>
                </label>
                <label>
                  <span>{c.allergies}</span>
                  <input
                    value={partnerAllergies}
                    maxLength={500} placeholder={t.allergiesPlaceholder}
                    onChange={(event) =>
                      setPartnerAllergies(event.target.value)
                    }
                  />
                </label>
              </div>
            )}
          {rsvpQuestionSettings.alcohol && (
            <fieldset className="rsvp-options">
              <legend>{c.drinks}</legend>
              {alcoholPreferenceCodes.map((value) => (
                <button
                  key={value}
                  aria-pressed={alcoholPreferences.includes(value)} className={alcoholPreferences.includes(value) ? "is-selected" : ""}
                  type="button"
                  onClick={() => toggleAlcohol(value)}
                >
                  <Check size={12} />
                  {c[value]}
                </button>
              ))}
            </fieldset>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="rsvp-step">
          {rsvpQuestionSettings.transport && (
            <fieldset className="rsvp-options rsvp-transport">
              <legend>{c.travel}</legend>
              {(["TRANSFER", "OWN_CAR", "SELF"] as const).map((option) => (
                <button
                  key={option}
                  aria-pressed={transportPreference === option}
                  className={
                    transportPreference === option ? "is-selected" : ""
                  }
                  type="button"
                  onClick={() => setTransportPreference(option)}
                >
                  <Check size={12} />
                  {c[option]}
                </button>
              ))}
            </fieldset>
          )}
          {rsvpQuestionSettings.music && (
            <label>
              <span>{c.track}</span>
              <input
                value={musicRequest}
                maxLength={300} placeholder={t.trackPlaceholder}
                onChange={(event) => setMusicRequest(event.target.value)}
              />
            </label>
          )}
          {customQuestions.map((question) => (
            <label key={question.id}>
              <span>{question.title || c.other}</span>
              {question.type === "OPTIONS" ? (
                <select
                  value={customAnswers[question.id] ?? ""}
                  onChange={(event) =>
                    setCustomAnswers((answers) => ({
                      ...answers,
                      [question.id]: event.target.value,
                    }))
                  }
                >
                  <option value="">{c.choose}</option>
                  {question.options.map((option) => (
                    <option value={option} key={option}>{option}</option>
                  ))}
                </select>
              ) : (
                <input
                  value={customAnswers[question.id] ?? ""}
                  maxLength={500} placeholder={c.answer}
                  onChange={(event) =>
                    setCustomAnswers((answers) => ({
                      ...answers,
                      [question.id]: event.target.value,
                    }))
                  }
                />
              )}
            </label>
          ))}
        </div>
      )}

      <div className="rsvp-navigation">
        {currentStepIndex > 0 && (
          <button type="button" onClick={goBack}>
            <ChevronLeft size={14} /> {t.back}
          </button>
        )}
        {!isLastStep ? (
          <button
            type="button"
            disabled={isSaving || !canContinue}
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
      {error && <p className="rsvp-error" role="alert">{error}</p>}
    </div>
  );
}
