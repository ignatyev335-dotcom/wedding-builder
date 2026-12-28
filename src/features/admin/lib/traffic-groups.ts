export const groups = {
  date:"По дням", hour:"Часы посещений", lastTrafficSource:"Источники", lastSearchEngineRoot:"Поисковики",
  lastSocialNetwork:"Соцсети", lastMessenger:"Мессенджеры", externalRefererDomain:"Ссылающиеся сайты",
  startURL:"Страницы входа", endURL:"Страницы выхода", lastUTMSource:"UTM · источник",
  lastUTMMedium:"UTM · канал", lastUTMCampaign:"UTM · кампания", lastUTMContent:"UTM · объявление",
  regionCountry:"Страны", regionArea:"Регионы", regionCity:"Города", deviceCategory:"Устройства",
  browser:"Браузеры", operatingSystemRoot:"Операционные системы",
};
export type Group = keyof typeof groups;
export function isGroup(value:string):value is Group {return Object.hasOwn(groups,value);}
