export type StudioCopy = {
  previewButtonText?: string;
  publishButtonText?: string;
};

// Old defaults were written to existing CMS records before the main editor changed.
export function studioCopy(value: unknown): StudioCopy {
  if (!value || typeof value !== "object") return {};
  const raw = value as Record<string, unknown>;
  function deliberate(key: string, oldDefault: string) {
    const text = typeof raw[key] === "string" ? raw[key].trim().slice(0, 80) : "";
    return text && text !== oldDefault ? text : null;
  }
  const previewButtonText = deliberate("previewButtonText", "Предпросмотр");
  const publishButtonText = deliberate("publishButtonText", "Оживить сайт");
  return {
    ...(previewButtonText ? { previewButtonText } : {}),
    ...(publishButtonText ? { publishButtonText } : {}),
  };
}
