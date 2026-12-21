import type { AudioTrackOption } from "@/entities/wedding/model";

export type WeddingTrack = AudioTrackOption & { mood: string };

export const weddingTracks: WeddingTrack[] = [
  ["journal-promise", "Всё начинается с нас", "Фортепиано и виолончели · 1:17", "Нежные"],
  ["journal-waltz", "Вальс у озера", "Скрипка и фортепиано · 0:57", "Камерные"],
  ["suite-dew", "Капли на стекле", "Гитара и флейта · 1:03", "Нежные"],
  ["suite-canal", "Двое на набережной", "Кларнет и контрабас · 0:58", "Светлые"],
  ["suite-valley", "Навстречу рассвету", "Фортепиано и струнные · 1:12", "Кинематографичные"],
  ["suite-ribbon", "Шёлковая лента", "Пиццикато и кларнет · 0:52", "Камерные"],
  ["suite-june", "Июнь в саду", "Гитара и фортепиано · 1:00", "Светлые"],
  ["suite-hush", "Пока спит город", "Электропиано и кларнет · 1:18", "Нежные"],
  ["suite-lanterns", "Огни на воде", "Скрипка и арфа · 1:05", "Камерные"],
  ["suite-horizon", "Край неба", "Струнные и фортепиано · 1:17", "Кинематографичные"],
  ["suite-pears", "Грушевый цвет", "Флейта, гитара и кларнет · 0:51", "Светлые"],
  ["suite-keepsake", "Маленькая тайна", "Фортепиано и арфа · 1:15", "Нежные"],
  ["suite-terrace", "Ужин на террасе", "Кларнет и джазовое фортепиано · 1:01", "Камерные"],
  ["suite-waves", "У самого моря", "Фортепиано и флейта · 1:09", "Кинематографичные"],
  ["suite-candle", "В свете свечей", "Виолончели и фортепиано · 1:14", "Камерные"],
  ["suite-stairs", "Босиком по лестнице", "Фортепиано и пиццикато · 1:02", "Светлые"],
  ["suite-air", "Лёгкое дыхание", "Флейта и арфа · 1:12", "Нежные"],
  ["suite-skyline", "С высоты", "Фортепиано и струнные · 1:09", "Кинематографичные"],
  ["suite-honey", "Тёплый ветер", "Гитара и кларнет · 1:05", "Светлые"],
  ["suite-snow", "Белое кружево", "Арфа и струнные · 1:14", "Кинематографичные"],
].map(([key, title, artist, mood]) => ({
  id: "vowly-" + key, title, artist, mood, fileUrl: "/vowly/audio/encore/" + key + ".mp3",
}));

// The foreign key identifies a composition, not the recording a couple heard.
const recordings = new Map(weddingTracks.map(track => [track.id, track]));

export function recordingEdition(id: string | null, url: string | null) {
  const current = id && recordings.get(id)?.fileUrl;
  if (!current) return null;
  return (["encore", "sunrise", "romance"] as const).find(
    edition => current.replace("/encore/", "/" + edition + "/") === url,
  ) ?? null;
}

export function recordingUrl(
  track: Pick<AudioTrackOption, "id" | "fileUrl"> | null, edition?: ReturnType<typeof recordingEdition>,
) {
  if (!track) return null;
  const recording = recordings.get(track.id);
  if (edition && recording &&
      track.fileUrl === recording.fileUrl.replace("/encore/", "/")) {
    return recording.fileUrl.replace("/encore/", "/" + edition + "/");
  }
  return track.fileUrl;
}
