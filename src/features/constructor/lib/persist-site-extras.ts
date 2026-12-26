import { cleanHeadings, type WeddingBuilderData } from "@/entities/wedding/model";
import { sanitizeRsvpLabels } from "@/entities/wedding/questionnaire";
import { recordingEdition } from "@/features/constructor/lib/wedding-tracks";
import { mergeCrewTimings, sameEditorValue, type CrewSyncResult, type FocusedTiming } from "@/features/constructor/lib/crew-sync";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";

export type EditorSaveStatus = {
  phase: "idle" | "local" | "dirty" | "saving" | "saved" | "error" | "conflict";
  message: string;
};

// The save watcher compares field references, including on server acknowledgements.
const emptyHeadings = Object.freeze({});

// Only editable fields belong in content. Guests, billing, server permissions,
// publication status and "preview after the wedding" use separate lifecycles.
export function editorContent(state: WeddingBuilderData) {
  return {
    partnerOneName: state.partnerOneName,
    partnerTwoName: state.partnerTwoName,
    weddingDate: state.weddingDate,
    currentTheme: state.currentTheme,
    designPolicy: state.designPolicy,
    russianEdition: state.russianEdition ?? null,
    minimalEdition: state.minimalEdition ?? null,
    timelineEvents: state.timelineEvents,
    moduleVisibility: state.moduleVisibility,
    hiddenBlocks: state.hiddenBlocks,
    coverPhoto: state.coverPhoto,
    heroImageDesktop: state.heroImageDesktop,
    heroImageMobile: state.heroImageMobile,
    stripPhotos: state.stripPhotos,
    galleryPhotos: state.galleryPhotos,
    galleryFocus: state.galleryFocus,
    storyText: state.storyText ?? "",
    venuePhoto: state.venuePhoto,
    footerPhoto: state.footerPhoto,
    dressMoodboard: state.dressMoodboard,
    faqItems: state.faqItems,
    giftPaymentLink: state.giftPaymentLink,
    giftQrCode: state.giftQrCode,
    coordinatorName: state.coordinatorName,
    coordinatorRole: state.coordinatorRole,
    coordinatorText: state.coordinatorText ?? "",
    coordinatorPhoto: state.coordinatorPhoto,
    coordinatorTelegram: state.coordinatorTelegram,
    coordinatorWhatsapp: state.coordinatorWhatsapp,
    coordinatorPhone: state.coordinatorPhone,
    coordinatorMapLink: state.coordinatorMapLink,
    photoMask: state.photoMask,
    cardStyle: state.cardStyle,
    isPrivate: state.isPrivate,
    pinCode: state.pinCode,
    language: state.language,
    crewTimings: state.crewTimings,
    invitationText: state.invitationText,
    wishlistText: state.wishlistText,
    wishlistItems: state.wishlistItems,
    noFlowersEnabled: state.noFlowersEnabled,
    noFlowersText: state.noFlowersText,
    transferDescription: state.transferDescription,
    transferTime: state.transferTime,
    transferMeetingPoint: state.transferMeetingPoint,
    postWeddingAutoEnabled: state.postWeddingAutoEnabled,
    postWeddingHeroImage: state.postWeddingHeroImage,
    postWeddingPhotoUrl: state.postWeddingPhotoUrl,
    postWeddingThankYouText: state.postWeddingThankYouText,
    rsvpQuestionSettings: state.rsvpQuestionSettings,
    customQuestions: state.customQuestions,
    fontCode: state.fontCode,
    coverFont: state.coverFont ?? null,
    coverLayout: state.coverLayout,
    photoComposer: state.photoComposer ?? null,
    casketCrop: state.casketCrop ?? null,
    casketMobileCrop: state.casketMobileCrop ?? null,
    coverFocusDesktop: state.coverFocusDesktop ?? null,
    coverFocusMobile: state.coverFocusMobile ?? null,
    calendarStyle: state.calendarStyle,
    timerStyle: state.timerStyle,
    customFont: state.customFont,
    blockOrder: state.blockOrder,
    blockHeadings: state.blockHeadings ?? emptyHeadings,
    ceremonyTime: state.ceremonyTime,
    venueName: state.venueName,
    venueAddress: state.venueAddress,
    mapLatitude: state.mapLatitude,
    mapLongitude: state.mapLongitude,
    customMusicDataUrl: state.customMusicDataUrl,
    customMusicName: state.customMusicName,
    musicTrack: state.musicTrack,
    musicEdition: recordingEdition(state.musicTrack, state.musicTrackUrl),
    designThemeId: state.designTheme?.id ?? null,
    decorativeAssetId: state.decorativeAsset?.id ?? null,
    countdownTitle: state.countdownTitle.trim() || "До свадьбы осталось",
    countdownStyle: state.countdownStyle,
    colorPalette: state.colorPalette,
  };
}

type Content = ReturnType<typeof editorContent>;

// The save response returns a revision, not the normalized content. Compare
// the server's forms of fields it trims or reads back in a canonical order;
// never trim free-form text or modify the couple's live inputs.
function comparableDraft(content: Content) {
  const settings = content.rsvpQuestionSettings;
  const draft = {
    ...content,
    crewTimings: undefined,
    blockHeadings: cleanHeadings(content.blockHeadings),
    hiddenBlocks: [...(content.hiddenBlocks ?? [])].sort(),
    customQuestions: content.customQuestions.map(q => ({
      ...q, title: q.title.trim(), options: q.options.map(option => option.trim()), required: !!q.required,
    })),
    rsvpQuestionSettings: {
      ...settings, labels: sanitizeRsvpLabels(settings.labels),
      mealOptions: settings.mealOptions?.map(option => option.trim()),
    },
  };
  for (const key of [
    "partnerOneName", "partnerTwoName", "venueName", "venueAddress", "countdownTitle",
    "giftPaymentLink", "coordinatorName", "coordinatorRole", "coordinatorTelegram", "coordinatorWhatsapp",
    "coordinatorPhone", "coordinatorMapLink", "postWeddingPhotoUrl", "postWeddingThankYouText",
  ] as const) draft[key] = draft[key].trim();
  return draft;
}

const bulkyFields = [
  "coverPhoto", "heroImageDesktop", "heroImageMobile", "stripPhotos", "galleryPhotos",
  "dressMoodboard", "giftQrCode", "coordinatorPhoto", "venuePhoto", "footerPhoto", "postWeddingHeroImage",
  "customMusicDataUrl", "crewTimings",
] as const satisfies readonly (keyof Content)[];

type EditorSession = {
  siteId: string;
  flush: () => Promise<string | undefined>;
  hasUnsavedChanges: () => boolean;
  enqueueMedia: (task: () => Promise<void>) => Promise<void>;
  syncTimings: (revision: string, signal?: AbortSignal, focused?: () => FocusedTiming | undefined) => Promise<CrewSyncResult>;
};

let active: EditorSession | undefined;

class SaveConflict extends Error {}

async function patchContent(
  siteId: string,
  draftVersion: string | undefined,
  content: Content,
  previous?: Content,
) {
  const payload: Partial<Content> = { ...content };
  // Never resend an unchanged gallery or MP3 on a text edit. The server
  // merges omitted fields only after checking this draft's exact revision.
  if (previous && draftVersion) {
    // Unknown/future cover settings are intentionally left in place until edited.
    if (previous.photoComposer === content.photoComposer) delete payload.photoComposer;
    for (const key of bulkyFields) {
      const keptLegacyCover = (key === "heroImageDesktop" || key === "heroImageMobile")
        && Boolean(previous.coverPhoto) && previous.coverPhoto !== content.coverPhoto
        && previous[key] === previous.coverPhoto;
      if (!keptLegacyCover && previous[key] === content[key]) delete payload[key];
    }
  }

  const body = JSON.stringify({ ...payload, draftVersion });
  const response = await fetch("/api/wedding-sites/" + encodeURIComponent(siteId) + "/content", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: body.length < 60_000 && new Blob([body]).size < 60_000,
    signal: AbortSignal.timeout(30_000),
  });
  const result = await response.json().catch(() => null);
  if (response.status === 412) {
    throw new SaveConflict("В другой вкладке есть более свежие правки. Скопируйте свои изменения перед перезагрузкой.");
  }
  if (response.status === 413) throw new Error("Слишком большой файл. Уменьшите фото или музыку и повторите.");
  if (!response.ok || result?.id !== siteId || typeof result?.draftVersion !== "string") {
    throw new Error(result?.error || "Изменения не сохранены. Повторите попытку.");
  }
  return result.draftVersion as string;
}

// Exactly one writer per mounted owner editor. Explicit saves (media,
// publish, preview) and debounced writes share the same in-flight promise.
export function watchEditorSaves(report: (status: EditorSaveStatus) => void) {
  const initial = useWeddingStore.getState();
  const siteId = initial.siteId;
  if (!siteId || siteId === "quiz-draft") {
    report({ phase: "local", message: "Демо без сохранения" });
    return () => {};
  }
  let version = initial.draftVersion;
  let previous = editorContent(initial);
  let latest = previous;
  let revision = 0;
  let saved = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<string | undefined> | undefined;
  type MediaFailure = { error: unknown };
  let media: Promise<MediaFailure | undefined> | undefined;
  let disposed = false;
  let conflict = false;

  function update(status: EditorSaveStatus) {
    if (!disposed) report(status);
  }

  // A board revision also changes for comments and assignment. Only a new
  // *draft* version warrants fetching the owner's full snapshot. This is the
  // same protected endpoint used by the editor; no crew token is accepted.
  async function reconcile(
    expected?: string, signal?: AbortSignal, focused?: () => FocusedTiming | undefined,
  ): Promise<CrewSyncResult> {
    const observed = version;
    const ready = () => !disposed && active === editor && !signal?.aborted &&
      useWeddingStore.getState().siteId === siteId && version === observed;
    if (!ready() || !observed) return "deferred";
    if (conflict) return "blocked";
    if (expected && expected === observed) return "synced";
    if (expected && (expected < observed || running || media)) return "deferred";
    const response = await fetch("/api/wedding-sites/" + encodeURIComponent(siteId as string), {
      cache: "no-store", credentials: "same-origin", redirect: "error", referrerPolicy: "no-referrer",
      signal: signal ?? AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error("Не удалось сверить изменения команды. Проверьте соединение.");
    const fresh = await response.json() as WeddingBuilderData;
    if (!ready() || (expected && (running || media))) return "deferred";
    if (fresh.siteId !== siteId || !fresh.draftVersion || fresh.draftVersion <= observed ||
      !Array.isArray(fresh.crewTimings)) return "blocked";
    if (expected && fresh.draftVersion !== expected) return "deferred";

    const incoming = editorContent(fresh);
    // A newer timestamp by itself is not evidence that only the team edited
    // this draft. Never acknowledge another tab's unrelated unpublished edits.
    if (!sameEditorValue(comparableDraft(previous), comparableDraft(incoming))) return "blocked";
    const merged = mergeCrewTimings(previous.crewTimings, latest.crewTimings, incoming.crewTimings);
    if (!merged) return "blocked";
    const focus = focused?.();
    if (focus && merged.find(row => row.id === focus.id)?.[focus.field] !==
      latest.crewTimings.find(row => row.id === focus.id)?.[focus.field]) return "deferred";

    // Update both baselines before publishing the new store value: a remote
    // refresh isn't a local edit and must never trigger a PATCH feedback loop.
    version = fresh.draftVersion;
    previous = { ...previous, crewTimings: incoming.crewTimings };
    latest = { ...latest, crewTimings: merged };
    useWeddingStore.setState({ draftVersion: version, crewTimings: merged });
    return "synced";
  }

  async function drain() {
    let retried = false;
    try {
      while (saved < revision) {
        const target = revision;
        const snapshot = latest;
        update({ phase: "saving", message: "Сохраняем…" });
        try {
          version = await patchContent(siteId as string, version, snapshot, previous);
        } catch (error) {
          // A teammate may have saved in the narrow gap between polling and
          // this PATCH. Rebase safely once, including edits made during the GET.
          if (!(error instanceof SaveConflict) || retried || disposed) throw error;
          retried = true;
          if (await reconcile() !== "synced") throw error;
          continue;
        }
        retried = false;
        previous = snapshot;
        saved = target;
        if (!disposed && useWeddingStore.getState().siteId === siteId) {
          useWeddingStore.setState({ draftVersion: version });
        }
      }
      update({ phase: "saved", message: "Сохранено" });
      return version;
    } catch (error) {
      conflict = error instanceof SaveConflict;
      const message = error instanceof Error && error.name === "Error"
        ? error.message
        : "Нет подтверждения от сервера. Проверьте соединение и повторите.";
      update({ phase: conflict ? "conflict" : "error", message });
      throw new Error(message);
    } finally {
      running = undefined;
    }
  }

  function flush() {
    clearTimeout(timer);
    if (running) return running;
    if (saved === revision) return Promise.resolve(version);
    if (conflict) return Promise.reject(new Error("Сначала разрешите конфликт версий."));
    running = drain();
    return running;
  }

  // Decoding happens before the new file exists in the store. A publish/preview
  // during that window must wait. Save each changed asset before applying the
  // next one so an MP3 and a gallery aren't sent together in a single request.
  function enqueueMedia(task: () => Promise<void>) {
    // A conversion failure belongs to this file, not to the next upload.
    // Keep it on the publication barrier; a failed PATCH still stops the queue.
    let failed: MediaFailure | undefined;
    const queued = (media ?? Promise.resolve(undefined)).then(async (earlier) => {
      if (disposed || conflict) throw new Error("Сначала обновите редактор.");
      update({ phase: "saving", message: "Обрабатываем файл…" });
      try {
        await task();
      } catch (error) {
        if (saved === revision) update({ phase: "idle", message: "Файл не загружен" });
        failed = { error };
        return earlier ?? failed;
      }
      if (saved === revision) update({ phase: "saved", message: "Сохранено" });
      await flush();
      return earlier;
    });
    media = queued;
    return queued.then(() => {
      if (failed) throw failed.error;
    }).finally(() => {
      if (media === queued) media = undefined;
    });
  }

  const autoFlush = () => { void flush().catch(() => { /* surfaced by report() */ }); };
  const editor: EditorSession = {
    siteId, enqueueMedia, syncTimings: reconcile,
    hasUnsavedChanges: () => Boolean(media) || saved !== revision,
    async flush() {
      while (media) {
        const failure = await media;
        if (failure) throw failure.error;
      }
      return flush();
    },
  };
  active = editor;
  const keys = Object.keys(previous) as (keyof Content)[];
  const unsubscribe = useWeddingStore.subscribe((state) => {
    if (state.siteId !== siteId) return;
    const content = editorContent(state);
    if (!keys.some((key) => latest[key] !== content[key])) return;
    latest = content;
    revision++;
    if (running || conflict) return;
    clearTimeout(timer);
    update({ phase: "dirty", message: "Есть изменения" });
    timer = setTimeout(autoFlush, 650);
  });
  update({ phase: "idle", message: "Проект открыт" });

  return () => {
    disposed = true;
    unsubscribe();
    if (active === editor) active = undefined;
    if (timer && !running && !conflict && saved !== revision) autoFlush();
    clearTimeout(timer);
  };
}

export async function syncCrewTimings(
  siteId: string, draftVersion: string, signal?: AbortSignal, focused?: () => FocusedTiming | undefined,
): Promise<CrewSyncResult> {
  if (!draftVersion || !active || active.siteId !== siteId) return "deferred";
  return active.syncTimings(draftVersion, signal, focused);
}

export function editorHasUnsavedChanges() {
  return active?.hasUnsavedChanges() ?? false;
}

export async function registerEditorMedia<T>(
  siteId: string | undefined,
  prepare: () => Promise<T>,
  apply: (result: T) => void,
) {
  const session = active;
  const commit = async () => {
    const value = await prepare();
    if (session !== active || useWeddingStore.getState().siteId !== siteId) {
      throw new Error("Проект изменился. Выберите файл заново.");
    }
    apply(value);
  };
  if (!siteId || siteId === "quiz-draft") return commit();
  if (session?.siteId !== siteId) throw new Error("Откройте проект заново.");
  return session.enqueueMedia(commit);
}

export async function persistSiteExtras(): Promise<string | undefined> {
  const state = useWeddingStore.getState();
  if (!state.siteId || state.siteId === "quiz-draft") return;
  if (active?.siteId === state.siteId) return active.flush();
  return patchContent(state.siteId, state.draftVersion, editorContent(state));
}

export function flushPendingEdits() {
  if (editorHasUnsavedChanges()) {
    void persistSiteExtras().catch(() => { /* displayed in the editor header */ });
  }
}

// Open the tab during the user gesture (Safari) but load the server preview
// only after its content is acknowledged. Never open a stale or failed draft.
export async function openSavedView(url: string) {
  const tab = window.open("about:blank", "_blank");
  if (tab) tab.opener = null;
  try {
    await persistSiteExtras();
    if (tab) {
      if (!tab.closed) tab.location.replace(url);
    } else {
      window.location.assign(url);
    }
  } catch {
    tab?.close();
  }
}
