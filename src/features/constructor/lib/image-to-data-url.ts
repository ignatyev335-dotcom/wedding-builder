export const photoMimeTypes = "image/jpeg,image/png,image/webp";

export function checkPhotoFile(file: File) {
  if (!file.size || !photoMimeTypes.split(",").includes(file.type)) {
    throw new Error("Выберите фотографию в формате JPG, PNG или WebP.");
  }
  if (file.size > 25 * 1024 * 1024) throw new Error("Размер одного исходного снимка не должен превышать 25 МБ.");
}

// Process the original once and release its object URL promptly. On phones
// this avoids a second, base64-encoded full-resolution copy of every file.
export async function imageToDataUrl(file: File, maxSize = 1600, maxLength = 4_000_000) {
  checkPhotoFile(file);
  const url = URL.createObjectURL(file);
  const image = new Image();
  const canvas = document.createElement("canvas");
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Не удалось открыть снимок. Попробуйте JPG, PNG или WebP."));
      image.src = url;
    });
    const side = Math.max(image.naturalWidth, image.naturalHeight);
    if (!side) throw new Error("Снимок пуст или повреждён.");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Не удалось обработать изображение.");
    let scale = Math.min(1, maxSize / side);
    for (let attempt = 0; attempt < 6; attempt++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const encoded = canvas.toDataURL("image/jpeg", Math.max(0.7, 0.84 - attempt * 0.04));
      if (!encoded.startsWith("data:image/jpeg;base64,")) {
        throw new Error("Не удалось обработать фотографию. Выберите другой снимок.");
      }
      if (encoded.length <= maxLength) return encoded;
      scale *= Math.min(0.87, Math.sqrt(maxLength / encoded.length) * 0.96);
    }
    throw new Error("Снимок слишком большой. Попробуйте уменьшить его или выберите другой.");
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}
