export const defaultCoordinatorText = "Наш координатор поможет с любыми вопросами о свадьбе.";
export const coordinatorTextLimit = 500;

/** A single dialable destination for tel: and sms:. Never strip arbitrary text
 * (extensions, additional recipients or URL parameters) into a different number. */
export function coordinatorNumber(value: unknown): string {
  if (typeof value !== "string") return "";
  const number = value.trim().replace(/[ ()\u00a0\u202f.\u2010-\u2014-]/g, "");
  if (/^[78]\d{10}$/.test(number)) return "+7" + number.slice(1);
  if (/^[349]\d{9}$/.test(number)) return "+7" + number;
  if (number.startsWith("+7")) return /^\+7\d{10}$/.test(number) ? number : "";
  return /^\+[1-9]\d{7,14}$/.test(number) ? number : "";
}
