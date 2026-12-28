export const areas = {
  Postbox:"Почта", Analytics:"Аналитика", Telegram:"Telegram", User:"Клиенты", WeddingSite:"Приглашения",
  Template:"Шаблоны", Access:"Доступ", Support:"Поддержка", Failure:"Ошибки",
};
export const statuses = {new:"Новое",work:"В работе",waiting:"Ждём ответа",done:"Решено",closed:"Закрыто",spam:"Спам"};
export type TicketState=keyof typeof statuses;
export function isState(value:string):value is TicketState {return Object.hasOwn(statuses,value);}
