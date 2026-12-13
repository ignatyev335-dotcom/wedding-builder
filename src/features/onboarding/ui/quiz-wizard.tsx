"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Globe2,
  KeyRound,
  Languages,
  Link2,
  Route,
  Shirt,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";

import type { DesignThemeOption, ThemeCode } from "@/entities/wedding/model";
import { cleanSeedDate, cleanSeedName, editorialSeedKey, editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { quizSchema } from "@/features/onboarding/model/quiz-schema";
import { useQuizStore } from "@/features/onboarding/model/quiz-store";
import type { ProductVisualConfig } from "@/features/platform-visual/config";
import { ProductPreviewBridge } from "@/features/platform-visual/ui/product-preview-bridge";

const TOTAL_STEPS = 4;

type Catalog = {
  designThemes: DesignThemeOption[];
};

type FeatureKey =
  | "needsTransfer"
  | "strictDressCode"
  | "privateWedding"
  | "multilingualInvitation"
  | "postWeddingAutoEnabled"
  | "personalLinks";

const featureOptions: Array<{
  key: FeatureKey;
  title: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    key: "needsTransfer",
    title: "Будет трансфер",
    description: "Добавим блок про дорогу и место сбора гостей.",
    icon: Route,
  },
  {
    key: "strictDressCode",
    title: "Есть пожелания по стилю",
    description: "Сразу подготовим блок с палитрой и рекомендациями по образам.",
    icon: Shirt,
  },
  {
    key: "privateWedding",
    title: "Закрытая свадьба",
    description: "В конструкторе предложим включить PIN-код для гостей.",
    icon: KeyRound,
  },
  {
    key: "multilingualInvitation",
    title: "Гости говорят на разных языках",
    description: "Подготовим место для русской, английской и китайской версии.",
    icon: Languages,
  },
  {
    key: "postWeddingAutoEnabled",
    title: "Нужен режим после свадьбы",
    description: "После даты свадьбы сайт сможет стать страницей благодарности и фото.",
    icon: Sparkles,
  },
  {
    key: "personalLinks",
    title: "Персональные ссылки гостям",
    description: "Каждого гостя можно будет встретить по имени.",
    icon: Link2,
  },
];

export function QuizWizard({
  visualAppearance,
  visualCopy,
  initialEditorialTheme,
}: {
  visualAppearance?: ProductVisualConfig["appearance"];
  visualCopy?: ProductVisualConfig["quiz"];
  initialEditorialTheme?: ThemeCode;
}) {
  const router = useRouter();
  const store = useQuizStore();
  const [catalog, setCatalog] = useState<Catalog>({ designThemes: [] });
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const seedApplied = useRef(false);

  useEffect(() => {
    if (seedApplied.current) return;
    seedApplied.current = true;
    const draft = useQuizStore.getState();
    if (initialEditorialTheme) {
      draft.setInvitationTemplateId("");
      draft.setTheme(initialEditorialTheme);
      draft.setDesignThemeId("");
    }
    try {
      const raw = sessionStorage.getItem(editorialSeedKey);
      sessionStorage.removeItem(editorialSeedKey);
      if (!raw) return;
      const seed: { partnerOne?: unknown; partnerTwo?: unknown; date?: unknown } = JSON.parse(raw);
      const one = cleanSeedName(seed.partnerOne);
      const two = cleanSeedName(seed.partnerTwo);
      const date = cleanSeedDate(seed.date);
      if (!one && !two && !date) return;
      if (one || two) draft.setNames(one || draft.partnerOneName, two || draft.partnerTwoName);
      if (date) draft.setWeddingDate(date);
      useQuizStore.setState({ step: 1 });
    } catch {
      // The wizard remains usable when session storage is disabled.
    }
  }, [initialEditorialTheme]);

  useEffect(() => {
    if (!store.ceremonyTime) {
      store.setCeremonyTime("17:00");
    }
  }, [store]);

  useEffect(() => {
    let active = true;

    void fetch("/api/catalog", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("catalog");
        return (await response.json()) as Catalog;
      })
      .then((data) => {
        if (!active) return;
        setCatalog({ designThemes: data.designThemes ?? [] });
      })
      .catch(() => {
        if (active) {
          setError("Каталог стилей временно недоступен. Можно продолжить и выбрать стиль позже.");
        }
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (store.step > TOTAL_STEPS) {
      store.back();
    }
  }, [store]);

  const selectedFeatures = useMemo(
    () => featureOptions.filter((feature) => Boolean(store[feature.key])),
    [store],
  );

  const validateCurrentStep = () => {
    if (store.step === 1) {
      if (
        store.partnerOneName.trim().length < 2 ||
        store.partnerTwoName.trim().length < 2
      ) {
        setError("Укажите имена жениха и невесты.");
        return false;
      }
      if (!store.weddingDate) {
        setError("Выберите дату свадьбы.");
        return false;
      }
      if (!store.ceremonyTime) {
        setError("Укажите время начала. По умолчанию можно оставить 17:00.");
        return false;
      }
    }

    setError("");
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      store.next();
    }
  };

  const handleSubmit = async () => {
    const payload = {
      partnerOneName: store.partnerOneName,
      partnerTwoName: store.partnerTwoName,
      weddingDate: store.weddingDate,
      ceremonyTime: store.ceremonyTime,
      theme: store.theme,
      templateStyle: store.templateStyle,
      designThemeId: store.designThemeId,
      musicTrackId: store.musicTrackId,
      invitationTemplateId: store.invitationTemplateId,
      audioUrl: store.audioUrl,
      modules: store.modules,
      needsTransfer: store.needsTransfer,
      strictDressCode: store.strictDressCode,
      privateWedding: store.privateWedding,
      multilingualInvitation: store.multilingualInvitation,
      postWeddingAutoEnabled: store.postWeddingAutoEnabled,
      personalLinks: store.personalLinks,
      acceptedTerms: store.acceptedTerms,
    };
    const parsed = quizSchema.safeParse(payload);

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Проверьте введенные данные.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/wedding-sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = (await response.json()) as {
        id?: string;
        slug?: string;
        error?: string;
      };

      if (!response.ok || !result.id || !result.slug) {
        throw new Error(result.error ?? "Не удалось создать сайт.");
      }

      localStorage.removeItem("wedding-builder-quiz");
      window.location.href = `/constructor?siteId=${encodeURIComponent(result.id)}`;
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Сервис временно недоступен. Попробуйте еще раз.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectTheme = (theme: DesignThemeOption) => {
    store.setTheme("MINIMAL");
    store.setDesignThemeId(theme.id);
    store.setInvitationTemplateId("");
  };

  return (
    <main
      className={`quiz-layout product-font-${visualAppearance?.fontScale ?? "normal"} product-radius-${visualAppearance?.radius ?? "rounded"}`}
      style={
        {
          "--product-bg": visualAppearance?.backgroundColor ?? "#f8f5ef",
          "--product-surface": visualAppearance?.surfaceColor ?? "#ffffff",
          "--product-text": visualAppearance?.textColor ?? "#20241f",
          "--product-accent": visualAppearance?.accentColor ?? "#354033",
        } as CSSProperties
      }
    >
      <ProductPreviewBridge screen="quiz" />
      <header className="quiz-header">
        <button
          className="icon-button"
          type="button"
          aria-label="Назад"
          onClick={() => (store.step === 1 ? router.push("/") : store.back())}
        >
          <ArrowLeft size={20} />
        </button>
        <span className="brand">vowly</span>
        <span className="step-label">
          {store.step} из {TOTAL_STEPS}
        </span>
      </header>

      <div className="progress-track">
        <div style={{ width: `${(store.step / TOTAL_STEPS) * 100}%` }} />
      </div>

      <section className="quiz-card">
        {store.step === 1 && (
          <div className="step-content animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out" data-product-section="basis">
            <span className="step-icon">
              <Sparkles size={22} />
            </span>
            <p className="eyebrow" data-product-field="quiz.badge">{visualCopy?.badge ?? "Свадебный ассистент"}</p>
            <h1 className="text-3xl leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl" data-product-field="quiz.stepOneTitle">
              {visualCopy?.stepOneTitle ?? "Начнем с основы"}
            </h1>
            <p className="step-description" data-product-field="quiz.stepOneDescription">
              {visualCopy?.stepOneDescription ??
                "Мне нужны только имена, дата и время. Остальное спокойно настроим потом."}
            </p>
            <div className="field-grid">
              <label className="field">
                <span>Имя жениха</span>
                <input
                  autoFocus
                  autoCapitalize="words"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={store.partnerOneName}
                  onChange={(event) =>
                    store.setNames(event.target.value, store.partnerTwoName)
                  }
                  placeholder="Жених"
                />
              </label>
              <label className="field">
                <span>Имя невесты</span>
                <input
                  autoCapitalize="words"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={store.partnerTwoName}
                  onChange={(event) =>
                    store.setNames(store.partnerOneName, event.target.value)
                  }
                  placeholder="Невеста"
                />
              </label>
            </div>
            <label className="field">
              <span>Дата свадьбы</span>
              <div className="input-with-icon">
                <CalendarDays size={18} />
                <input
                  type="date"
                  value={store.weddingDate}
                  onChange={(event) => store.setWeddingDate(event.target.value)}
                />
              </div>
            </label>
            <label className="field">
              <span>Время начала</span>
              <div className="input-with-icon">
                <CalendarDays size={18} />
                <input
                  type="time"
                  step={15 * 60}
                  value={store.ceremonyTime}
                  onChange={(event) => store.setCeremonyTime(event.target.value)}
                />
              </div>
            </label>
          </div>
        )}

        {store.step === 2 && (
          <div className="step-content animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out" data-product-section="style">
            <span className="step-icon">
              <Sparkles size={22} />
            </span>
            <p className="eyebrow" data-product-field="quiz.badge">{visualCopy?.badge ?? "Стиль приглашения"}</p>
            <h1 className="text-3xl leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl" data-product-field="quiz.styleTitle">
              {visualCopy?.styleTitle ?? "Какой стиль ближе?"}
            </h1>
            <p className="step-description" data-product-field="quiz.styleDescription">
              {visualCopy?.styleDescription ??
                "Выберите композицию. Имена, дата и ответы гостей не зависят от оформления."}
            </p>

            {catalogLoading && <p className="step-description">Загружаем дополнительные стили…</p>}

            <div className="theme-grid">
              {editorialThemes.map((theme) => {
                const selected = !store.designThemeId && store.theme === theme.code;
                return (
                  <button
                    key={theme.slug}
                    type="button"
                    className={`theme-card ${selected ? "is-selected" : ""}`}
                    aria-pressed={selected}
                    style={{ color: theme.color, backgroundColor: theme.background, borderColor: theme.color }}
                    onClick={() => {
                      store.setInvitationTemplateId("");
                      store.setTheme(theme.code);
                      store.setDesignThemeId("");
                    }}
                  >
                    <span className="theme-check"><Check size={15} /></span>
                    <span className="theme-monogram">{store.partnerOneName.charAt(0) || "А"} &amp; {store.partnerTwoName.charAt(0) || "Б"}</span>
                    <strong>{theme.name}</strong>
                    <small>{theme.note}</small>
                  </button>
                );
              })}
              {catalog.designThemes.map((theme) => (
                <button
                  key={theme.id}
                  className={`theme-card transition-all duration-200 ${
                    store.designThemeId === theme.id ? "is-selected" : ""
                  }`}
                  style={{
                    color: theme.textColor,
                    backgroundColor: theme.backgroundColor,
                    backgroundImage: theme.gradientCss ?? undefined,
                    borderColor: theme.primaryColor,
                    fontFamily: theme.customFont
                      ? `"${theme.customFont.family}", serif`
                      : theme.fontFamily,
                  }}
                  type="button"
                  onClick={() => selectTheme(theme)}
                >
                  <span className="theme-check">
                    <Check size={15} />
                  </span>
                  <span className="theme-monogram">A &amp; B</span>
                  <strong>{theme.name}</strong>
                  <small>{theme.customFont?.name ?? theme.fontFamily}</small>
                </button>
              ))}
            </div>
          </div>
        )}

        {store.step === 3 && (
          <div className="step-content animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out" data-product-section="features">
            <span className="step-icon">
              <Globe2 size={22} />
            </span>
            <p className="eyebrow" data-product-field="quiz.badge">{visualCopy?.badge ?? "Особенности"}</p>
            <h1 className="text-3xl leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl" data-product-field="quiz.featuresTitle">
              {visualCopy?.featuresTitle ?? "Есть что-то особенное?"}
            </h1>
            <p className="step-description" data-product-field="quiz.featuresDescription">
              {visualCopy?.featuresDescription ??
                "Отметьте только то, что действительно влияет на сценарий. Если сомневаетесь — просто идем дальше."}
            </p>
            <div className="module-list">
              {featureOptions.map((feature) => {
                const Icon = feature.icon;
                const selected = Boolean(store[feature.key]);

                return (
                  <button
                    key={feature.key}
                    className={`module-option transition-all duration-200 ${
                      selected ? "is-selected" : ""
                    }`}
                    type="button"
                    onClick={() => store.setFeature(feature.key, !selected)}
                  >
                    <span className="module-icon">
                      <Icon size={20} />
                    </span>
                    <span>
                      <strong>{feature.title}</strong>
                      <small>{feature.description}</small>
                    </span>
                    <span className="checkbox">{selected && <Check size={15} />}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {store.step === 4 && (
          <div className="step-content animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out" data-product-section="summary">
            <span className="step-icon">
              <Sparkles size={22} />
            </span>
            <p className="eyebrow" data-product-field="quiz.badge">{visualCopy?.badge ?? "Почти готово"}</p>
            <h1 className="text-3xl leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl" data-product-field="quiz.finalTitle">
              {visualCopy?.finalTitle ?? "Собираю ваш сайт"}
            </h1>
            <p className="step-description" data-product-field="quiz.finalDescription">
              {visualCopy?.finalDescription ??
                "Основа готова. В конструкторе вы сможете добавить фото, музыку, гостей, карту и тексты."}
            </p>

            <div className="module-list">
              <article className="module-option is-selected">
                <span>
                  <strong>{store.partnerOneName || "Жених"} &amp; {store.partnerTwoName || "Невеста"}</strong>
                  <small>
                    {store.weddingDate || "Дата не выбрана"} · {store.ceremonyTime || "17:00"}
                  </small>
                </span>
                <span className="checkbox"><Check size={15} /></span>
              </article>
              <article className="module-option is-selected">
                <span>
                  <strong>Стиль</strong>
                  <small>
                    {catalog.designThemes.find((theme) => theme.id === store.designThemeId)?.name ??
                      editorialThemes.find((theme) => theme.code === store.theme)?.name ?? "Выберем в конструкторе"}
                  </small>
                </span>
                <span className="checkbox"><Check size={15} /></span>
              </article>
              <article className="module-option is-selected">
                <span>
                  <strong>Особенности</strong>
                  <small>
                    {selectedFeatures.length > 0
                      ? selectedFeatures.map((feature) => feature.title).join(", ")
                      : "Без дополнительных сложностей"}
                  </small>
                </span>
                <span className="checkbox"><Check size={15} /></span>
              </article>
            </div>

            <label className="legal-consent">
              <input
                type="checkbox"
                checked={store.acceptedTerms}
                onChange={(event) =>
                  store.setAcceptedTerms(event.currentTarget.checked)
                }
              />
              <span>
                Я даю согласие на обработку персональных данных и принимаю условия
                <a href="#"> Пользовательского соглашения</a>.
              </span>
            </label>
          </div>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <footer className="quiz-footer">
          {store.step > 1 && (
            <button
              className="secondary-button flex-shrink-0 whitespace-nowrap"
              type="button"
              onClick={store.back}
            >
              Назад
            </button>
          )}
          {store.step < TOTAL_STEPS ? (
            <button
              className="primary-button flex-shrink-0 whitespace-nowrap"
              type="button"
              onClick={handleNext}
            >
              Дальше <ArrowRight size={18} />
            </button>
          ) : (
            <button
              className="primary-button flex-shrink-0 whitespace-nowrap"
              type="button"
              disabled={isSubmitting || !store.acceptedTerms}
              onClick={handleSubmit}
            >
              {isSubmitting ? "Создаем..." : "Создать сайт бесплатно ✨"}
            </button>
          )}
        </footer>
      </section>
      <p className="autosave-note">
        Не переживайте, все можно изменить позже в конструкторе.
      </p>
    </main>
  );
}
