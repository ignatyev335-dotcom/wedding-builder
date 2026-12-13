// The default Vercel request budget is 4.5 MB. A 3 MB file takes 4 MB
// after base64, leaving room for the rest of the draft and JSON framing.
export const musicLimitMB = 3;
const maxBytes = musicLimitMB * 1_000_000;
export const musicPrefix = "data:audio/mpeg;base64,";
export const maxMusicUrlLength = musicPrefix.length + 4 * Math.ceil(maxBytes / 3);

export function prepareMusicUpload(file: File) {
  const mp3ByName = /\.mp3$/i.test(file.name) &&
    ["", "application/octet-stream", "audio/mp3", "audio/x-mp3"].includes(file.type);
  if (file.type !== "audio/mpeg" && !mp3ByName) {
    throw new Error("Выберите файл в формате MP3.");
  }
  if (!file.size) throw new Error("Этот файл пуст. Выберите другой MP3.");
  if (file.size > maxBytes) {
    throw new Error("Выберите MP3 до " + musicLimitMB + " МБ. Можно обрезать трек или уменьшить битрейт.");
  }
  if (file.name.length > 200) throw new Error("Сократите имя файла до 200 символов.");
  // Browsers do not all agree on the MIME type for .mp3. FileReader uses
  // the Blob's type verbatim, but the save endpoint expects audio/mpeg.
  return file.slice(0, file.size, "audio/mpeg");
}

export function readMusicUpload(track: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    const failed = () => reject(new Error("Не удалось прочитать MP3. Выберите другой файл."));
    reader.onerror = reader.onabort = failed;
    reader.onload = () => {
      const url = reader.result;
      if (typeof url !== "string" || !url.startsWith(musicPrefix) ||
          url.length !== musicPrefix.length + 4 * Math.ceil(track.size / 3)) {
        failed();
        return;
      }
      resolve(url);
    };
    reader.readAsDataURL(track);
  });
}
