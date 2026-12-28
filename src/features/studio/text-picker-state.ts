export function isDressQuestion(question: string) {
  return /дресс[\s‑–-]?код|что (?:лучше )?надеть|в ч[её]м (?:можно |лучше )?(?:прийти|приехать)|как одеться/iu.test(question);
}

export type Replacement = { before: string; after: string };

export function originalText(last: Replacement | undefined, current: string) {
  return last?.after === current ? last.before : undefined;
}

// Trying another suggestion should not turn the previous suggestion into the author's text.
export function replaceText(last: Replacement | undefined, current: string, after: string) {
  const before = originalText(last, current) ?? current;
  return before === after ? undefined : { before, after };
}
