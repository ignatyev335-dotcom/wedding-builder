import type { AudioTrackOption } from "@/entities/wedding/model";

export const folkSoundtracks = {
  honey: {
    id: "vowly-folk-honey", title: "Медовый свет", artist: "Vowly Studio",
    fileUrl: "/vowly/audio/folk-honey.mp3", character: "Тёплый перебор гуслей и деревянная свирель.",
  },
  silver: {
    id: "vowly-folk-silver", title: "Серебро на снегу", artist: "Vowly Studio",
    fileUrl: "/vowly/audio/folk-silver.mp3", character: "Тихие колокольчики и плавная зимняя мелодия.",
  },
  thread: {
    id: "vowly-folk-thread", title: "Льняная нить", artist: "Vowly Studio",
    fileUrl: "/vowly/audio/folk-thread.mp3", character: "Светлый струнный наигрыш с лёгким танцевальным шагом.",
  },
} as const satisfies Record<string, AudioTrackOption & { character: string }>;

export const folkMusicSelection = [...Object.values(folkSoundtracks)];

export function folkTrackDetails(id: string) {
  return folkMusicSelection.find(track => track.id === id);
}

export function asDemoTrack(track: Pick<AudioTrackOption, "title" | "fileUrl">) {
  return { title: track.title, url: track.fileUrl };
}
