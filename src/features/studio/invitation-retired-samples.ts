// Old admin demo rows are still present on some installations. Match the
// unedited copy, never a title or a database id belonging to the couple.
const retiredSamples = new Set([
  "{partnerOne} и {partnerTwo} с радостью приглашают вас разделить с нами самый нежный день нашей истории. Нам очень хочется обнять вас, танцевать вместе и сохранить этот вечер в памяти навсегда.",
  "Дорогие гости! Приглашаем вас на торжество в честь свадьбы {partnerOne} и {partnerTwo}. Для нас будет большой радостью провести этот день рядом с вами.",
  "Мы решили сказать друг другу «да» и будем счастливы, если вы будете рядом. {partnerOne} и {partnerTwo} ждут вас на празднике, где будет много любви, света и красивых моментов.",
]);

export function isRetiredInvitationSample(text: string) {
  return retiredSamples.has(text.trim());
}
