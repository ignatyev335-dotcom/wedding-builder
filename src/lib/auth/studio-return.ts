export function studioReturnTo(value: unknown) {
  if (typeof value !== "string" || !value || value.length > 200 || !value.startsWith("/") || /^\/[\\/]/.test(value)) return null;
  try {
    const target = new URL(value, "https://studio.invalid");
    if (target.origin !== "https://studio.invalid") return null;
    if (target.pathname !== "/create" && target.pathname !== "/dashboard" &&
      !/^\/builder\/[a-z\d_-]+$/i.test(target.pathname)) return null;
    return target.pathname + target.search;
  } catch {
    return null;
  }
}
