import type { AudioTrackOption } from "@/entities/wedding/model";

export type WeddingTrack = AudioTrackOption & { mood: string };

export const weddingTracks: WeddingTrack[] = [
  ["journal-promise", "Всё начинается с нас", "Фортепиано и виолончели · 1:39", "Нежные"],
  ["journal-waltz", "Вальс у озера", "Скрипка и фортепиано · 1:28", "Камерные"],
  ["suite-dew", "Капли на стекле", "Арфа и флейта · 1:39", "Нежные"],
  ["suite-canal", "Двое на набережной", "Кларнет и контрабас · 1:26", "Светлые"],
  ["suite-valley", "Навстречу рассвету", "Фортепиано и струнные · 1:34", "Кинематографичные"],
  ["suite-ribbon", "Шёлковая лента", "Пиццикато и кларнет · 1:17", "Камерные"],
  ["suite-june", "Июнь в саду", "Арфа и пиццикато · 1:21", "Светлые"],
  ["suite-hush", "Пока спит город", "Фортепиано и кларнет · 1:58", "Нежные"],
  ["suite-lanterns", "Огни на воде", "Скрипка и арфа · 1:33", "Камерные"],
  ["suite-horizon", "Край неба", "Струнные и фортепиано · 1:55", "Кинематографичные"],
  ["suite-pears", "Грушевый цвет", "Маримба и флейта · 1:23", "Светлые"],
  ["suite-keepsake", "Маленькая тайна", "Фортепиано и колокольчики · 1:47", "Нежные"],
  ["suite-terrace", "Ужин на террасе", "Джазовое трио · 1:40", "Камерные"],
  ["suite-waves", "У самого моря", "Фортепиано и флейта · 1:35", "Кинематографичные"],
  ["suite-candle", "В свете свечей", "Виолончели и фортепиано · 1:36", "Камерные"],
  ["suite-stairs", "Босиком по лестнице", "Фортепиано и пиццикато · 1:17", "Светлые"],
  ["suite-air", "Лёгкое дыхание", "Флейта и арфа · 1:48", "Нежные"],
  ["suite-skyline", "С высоты", "Фортепиано и струнные · 1:24", "Кинематографичные"],
  ["suite-honey", "Тёплый ветер", "Арфа и контрабас · 1:14", "Светлые"],
  ["suite-snow", "Белое кружево", "Арфа, скрипка и колокольчики · 1:33", "Кинематографичные"],
].map(([key, title, artist, mood]) => ({
  id: "vowly-" + key, title, artist, mood, fileUrl: "/vowly/audio/romance/" + key + ".mp3",
}));

// The foreign key identifies a composition, not the recording a couple heard.
const recordings = new Map(weddingTracks.map(track => [track.id, track]));

export function recordingEdition(id: string | null, url: string | null) {
  return id && recordings.get(id)?.fileUrl === url ? "romance" : null;
}

export function recordingUrl(
  track: Pick<AudioTrackOption, "id" | "fileUrl"> | null, edition?: "romance" | null,
) {
  if (!track) return null;
  const recording = recordings.get(track.id);
  if (edition === "romance" && recording &&
      track.fileUrl === recording.fileUrl.replace("/romance/", "/")) return recording.fileUrl;
  return track.fileUrl;
}
