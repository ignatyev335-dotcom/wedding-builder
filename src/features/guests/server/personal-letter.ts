import { z } from "zod";
import { personalLetterLimit } from "@/entities/wedding/model";

// Guest.message predates owner letters. An unmarked value belongs to the old
// feature, even if it happens to contain JSON or a different envelope version.
const prefix = "vowly:guest-letter:v1:";
const envelope = z.strictObject({
  text: z.string().min(1).max(personalLetterLimit),
  legacy: z.string().nullable(),
});

function decode(message: string | null) {
  if (!message?.startsWith(prefix)) return null;
  try {
    const result = envelope.safeParse(JSON.parse(message.slice(prefix.length)));
    if (result.success && message === prefix + JSON.stringify(result.data)) return result.data;
  } catch {
    // Unknown or damaged data is opaque and must survive an edit unchanged.
  }
  return null;
}

export function readPersonalLetter(message: string | null) {
  return decode(message)?.text ?? null;
}

export function savePersonalLetter(message: string | null, text: string | null) {
  const saved = decode(message);
  const legacy = saved ? saved.legacy : message;
  return text ? prefix + JSON.stringify({ text, legacy }) : legacy;
}
