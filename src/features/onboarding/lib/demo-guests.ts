// Fictional recipients for the public examples. Never infer real names from greetings.
const examples: Record<string, [string, string]> = {
  MINIMAL: ["Катя", "Павел"],
  SEA: ["Соня", "Дима"],
  IRIS: ["Маша", "Леонид"],
  FLASH: ["Вика", "Денис"],
  SVET: ["Юля", "Борис"],
  KADR: ["Наташа", "Сергей"],
  RECORD: ["Мила", "Андрей"],
  SWEET: ["Лиза", "Кирилл"],
  RIVIERA: ["Дарья", "Алексей"],
  VOLGA: ["Лида", "Максим"],
  HYDRANGEA: ["Антон", "Ольга"],
  LILAC: ["Настя", "Коля"],
  PARTY: ["Аня", "Лёша"],
  EMBOSS: ["Елена", "Роман"],
  SCARF: ["Анна", "Илья"],
  VOW: ["Аня", "Лёша"],
  TABLE: ["Анна", "Михаил"],
  WINDOWS: ["Даша", "Миша"],
  KISS: ["Аня", "Ваня"],
  LAKE: ["Лена", "Костя"],
  BLOOM: ["Лена", "Артём"],
  LUNA: ["Лена", "Артём"],
};

export function demoGuests(edition: string) {
  return examples[edition] ?? ["Анна", "Илья"];
}

export function demoGreeting(edition?: string, original?: string) {
  if (!edition || !Object.hasOwn(examples, edition)) return original;
  const [name,partner] = demoGuests(edition);
  return original?.includes(name) && original.includes(partner)
    ? original : "Дорогие " + name + " и " + partner + "!";
}
