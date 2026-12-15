import type { CustomQuestion } from "@/entities/wedding/model";

export type AnswerSnapshot = { id: string; title: string | null; value: string };
type AnswerHistory = { current: AnswerSnapshot[]; archived: AnswerSnapshot[] };

function isAnswer(value: unknown): value is AnswerSnapshot {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<AnswerSnapshot>;
  return typeof item.id === "string" && typeof item.value === "string" &&
    (item.title === null || typeof item.title === "string");
}

// The existing TEXT column used to contain only { [questionId]: answer }.
// A live draft or even the latest publication cannot prove what a legacy guest saw.
export function readAnswerHistory(raw?: string): AnswerHistory {
  const empty: AnswerHistory = { current: [], archived: [] };
  if (!raw) return empty;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return empty;
    if ("version" in data && data.version === 1) {
      const { current, archived } = data as Partial<AnswerHistory>;
      return {
        current: Array.isArray(current) ? current.filter(isAnswer) : [],
        archived: Array.isArray(archived) ? archived.filter(isAnswer) : [],
      };
    }
    return {
      current: Object.entries(data).flatMap(([id, value]) =>
        typeof value === "string" ? [{ id, title: null, value }] : []),
      archived: [],
    };
  } catch {
    return empty;
  }
}

function matchesQuestion(answer: AnswerSnapshot, questions: readonly CustomQuestion[]) {
  return questions.some(q => q.id === answer.id && q.title === answer.title &&
    (q.type === "TEXT" || q.options.includes(answer.value)));
}

export function personalCustomAnswers(raw: string, questions: readonly CustomQuestion[]) {
  // Do not prefill a reused ID with someone’s reply to a different question.
  return Object.fromEntries(readAnswerHistory(raw).current
    .filter(answer => matchesQuestion(answer, questions))
    .map(answer => [answer.id, answer.value]));
}

export function saveAnswerHistory(
  previous: string | undefined, questions: readonly CustomQuestion[], current: AnswerSnapshot[],
) {
  const old = readAnswerHistory(previous);
  // One latest reply per wording, not a log of edits. Guests can clear or
  // correct any still-visible answer; they cannot see or erase retired ones.
  const archived = [...old.archived, ...old.current.filter(item => !matchesQuestion(item, questions))]
    .filter(item => !current.some(answer => item.id === answer.id && item.title === answer.title));
  if (!current.length && !archived.length) return "{}";
  return JSON.stringify({ version: 1, current, archived });
}
