import type { WeddingBuilderData } from "@/entities/wedding/model";
import type { Layout } from "@/invitations/kadr/layout";
import { demoGreeting } from "@/features/onboarding/lib/demo-guests";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { isCanvas } from "@/invitations/registry";
import { editorialThemes,themesFor,type EditorialTheme } from "@/features/onboarding/lib/editorial-themes";

export type DemoContent = {
  first?: string; second?: string; date?: string; time?: string; message?: string; greeting?: string;
  brideLine?: string; groomLine?: string;
  photo?: string; desktop?: string; frames?: string[]; count?: number; gallery?: string[]; story?: string;
  venue?: string; name?: string; address?: string; from?: string; transfer?: string; details?: string;
  looks?: string[]; wishes?: string; coordinator?: string; portrait?: string; wedding?: string; thanks?: string;
  events?: {time:string; title:string}[]; faq?: {question:string; answer:string}[];
};
export type Catalogue = Record<string,{name?:string;layout?:Layout; demo?:DemoContent}>;
export type DemoCover = {name?:string;first:string;second:string;date:string;photos:string[];layout?:Layout};

const afterPhotos:Record<string,string> = {
  "do-vstrechi":"/invitations/vow/after-1.webp",
  "vashe-mesto":"/invitations/table/after-1.webp",
  "do-luny-i-obratno":"/invitations/luna/after.webp",
  "v-tsvetu":"/invitations/bloom/after.webp",
  "dva-lebedya":"/invitations/lake/after.webp",
  gorko:"/invitations/kiss/after.webp",
  "okna-naprotiv":"/invitations/windows/veil.webp",
  "golubaya-gortenziya":"/invitations/hydrangea/evening.webp",
  "reznoy-terem":"/invitations/terem/after.webp",
  "alyy-platok":"/invitations/scarf/after.webp",
  "beloe-tisnenie":"/invitations/emboss/after.webp",
  "svadebnaya-vecherinka":"/invitations/party/night.webp",
  "mayskaya-siren":"/invitations/lilac/evening.webp",
  "siniy-chas":"/invitations/blue/partyPhoto.webp",
  "barhatny-sezon":"/invitations/riviera/dance-floor.webp",
  "na-povtore":"/invitations/vinyl/party.webp",
  sladko:"/invitations/sweet/dance.webp",
  "eshche-kadr":"/invitations/kadr/wedding.webp", svet:"/invitations/svet/wedding.webp",
  "in-frame":"/vowly/landing/cover-2027.webp", vspyshka:"/invitations/flash/kiss.webp",
  oranzhereya:"/invitations/orangerie/walk.webp", "more-na-dvoih":"/invitations/sea/kiss.webp",
  "limoni-amalfi":"/invitations/amalfi/lake.webp",
};
const afterText:Record<string,string> = {
  "do-luny-i-obratno":"Когда мы отплыли от берега, вы всё ещё стояли на причале и махали нам фонариками. С воды казалось, что звёзды спустились к самому озеру. Спасибо за этот вечер!",
  "v-tsvetu":"Наутро нашли в кармане пиджака ромашку. Засушили её между страницами нашей книги пожеланий. Спасибо за объятия, танцы и за все слова, которые мы теперь перечитываем!",
  "dva-lebedya":"Когда мы вышли танцевать, вы встали вокруг нас и тихонько запели. Теперь будем слышать ваши голоса каждый раз, когда зазвучит эта песня. Спасибо, что были рядом!",
  gorko:"Утром нашли в кармане пиджака горсть конфетти. Снова услышали ваше дружное «Горько!» и поцеловались. Спасибо за этот день!",
  "okna-naprotiv":"Кажется, мы так и не доели свой кусочек торта. Каждый раз, когда садились за стол, кто-то из вас звал нас танцевать. Спасибо за этот вечер!",
  "vashe-mesto":"Мы до сих пор вспоминаем, как все придвинули стулья поближе и за одним столом познакомились наши семьи. Спасибо, что остались до последних свечей!",
  "do-vstrechi":"Утром мы прочитали все ваши открытки за завтраком. Теперь точно знаем, что у нашей истории столько же версий, сколько гостей. Спасибо, что вы рядом!",
  "more-na-dvoih":"Помните, как мы все разом побежали босиком к воде? На снимках закат почти такой же, как в тот вечер.",
  oranzhereya:"Пока мы танцевали под стеклянной крышей, за окном начался дождь. А заметили мы его только сейчас, на фотографиях.",
  vspyshka:"Попросили фотографа оставить и те кадры, где мы смеёмся с закрытыми глазами. Они и оказались любимыми.",
  "in-frame":"Вчера за длинным столом сидели все, кого мы любим. Сегодня мы листаем фотографии и снова слышим ваши голоса.",
  "golubaya-gortenziya":"Спасибо за тёплые слова и танцы до темноты. Мы собрали фотографии и хотим снова разделить этот день с вами.",
  "reznoy-terem":"Спасибо, что приехали к нам на Волгу! До сих пор слышим, как вы пели хором на веранде, когда уже погасли все фонарики.",
  "alyy-platok":"Как же хорошо, что в этот день вы были с нами.",
  "beloe-tisnenie":"Мы думали, что запомним наш первый танец. А вспоминаем, как под последнюю песню за руки взялся весь зал. Спасибо, что были рядом!",
  "svadebnaya-vecherinka":"Так и не выяснили, кто первым вышел на танцпол. Зато помним, как последнюю песню пели все вместе. Спасибо вам за этот вечер!",
  "mayskaya-siren":"Сирень уже отцвела, а мы всё ещё танцуем на кухне под песни с нашей свадьбы. Спасибо, что были рядом!",
  "siniy-chas":"Мы до сих пор слышим, как вы пели на причале.",
  "barhatny-sezon":"Весь обратный путь мы читали ваши открытки. Теперь у нас есть планы на десять лет вперёд.",
  sladko:"Утром мы съели последний кусочек торта прямо из коробки и до обеда пересматривали фотографии. Спасибо, что разделили с нами этот день!",
  "na-povtore":"Утром мы нашли в кармане список песен, которые вы заказывали за ужином. Включили первую и снова танцуем. Спасибо, что были с нами!",
  "eshche-kadr":"Мы до сих пор вспоминаем, как вы пели хором. Обнимаем каждого!",
  svet:"Всё ещё слышим, как вы поёте хором. Спасибо за этот вечер и за ваши объятия!",
};

// This series belongs only to the public example and its editor in the workshop.
export function demoGallery(edition:string|undefined, gallery:string[], after:boolean) {
  if (!after) return gallery;
  if (edition === "KISS" || edition === "LAKE" || edition === "BLOOM" || edition === "LUNA") return [1,2,3,4].map(n=>"/invitations/"+edition.toLowerCase()+"/day-"+n+".webp");
  if (edition === "WINDOWS") return ["day-1","day-2","after-3","day-4"].map(name=>"/invitations/windows/"+name+".webp");
  if (edition === "VOW" || edition === "TABLE") return [2,3,4].map(n=>"/invitations/"+edition.toLowerCase()+"/after-"+n+".webp");
  return gallery;
}

// A sample can only change display content. Never merge arbitrary fields into a real invitation.
export function showcase(theme:EditorialTheme, demo:DemoContent = {}, after=false):WeddingBuilderData {
  const d = makeEditorialDemo(isCanvas(theme.slug)?editorialThemes[1]:theme);
  if(isCanvas(theme.slug) && d.photoComposer) d.photoComposer={...d.photoComposer,edition:theme.slug};
  if(d.photoComposer?.edition==="VOW") {
    const [bride,groom] = d.photoComposer.vowLines ?? ["",""];
    d.photoComposer={...d.photoComposer,vowLines:[demo.brideLine ?? bride,demo.groomLine ?? groom]};
  }
  const photo = demo.photo ?? d.coverPhoto ?? d.heroImageMobile ?? d.heroImageDesktop ?? null;
  const greeting = demo.greeting ?? demoGreeting(d.photoComposer?.edition, d.blockHeadings?.WELCOME);
  const hasPhoto = demo.count!==0;
  const frames = demo.frames ?? d.stripPhotos;
  return {
    ...d, postWeddingMode:after, postWeddingAutoEnabled:false,
    partnerOneName:demo.first ?? d.partnerOneName,partnerTwoName:demo.second ?? d.partnerTwoName,
    weddingDate:demo.date || d.weddingDate, ceremonyTime:demo.time || d.ceremonyTime,
    invitationText:demo.message ?? d.invitationText,
    blockHeadings:greeting ? {...d.blockHeadings,WELCOME:greeting} : d.blockHeadings,
    coverPhoto:hasPhoto ? photo : null,
    heroImageDesktop:hasPhoto ? demo.desktop ?? demo.photo ?? d.heroImageDesktop : null,
    heroImageMobile:hasPhoto ? demo.photo ?? d.heroImageMobile ?? photo : null,
    stripPhotos:frames?.slice(0,Math.max(0,(demo.count ?? 3)-1)),
    galleryPhotos:demoGallery(d.photoComposer?.edition, demo.gallery ?? d.galleryPhotos, after),
    storyText:demo.story ?? (theme.slug==="in-frame" && !d.storyText ? "Однажды мы свернули не на ту улицу и нашли маленькое кафе. Теперь каждый год возвращаемся туда в день знакомства." : d.storyText),
    venuePhoto:demo.venue ?? d.venuePhoto, venueName:demo.name ?? d.venueName,venueAddress:demo.address ?? d.venueAddress,
    ...(demo.address!==undefined && {mapLatitude:null,mapLongitude:null}),
    transferMeetingPoint:demo.from ?? d.transferMeetingPoint, transferTime:demo.transfer ?? d.transferTime,
    transferDescription:demo.details ?? d.transferDescription, dressMoodboard:demo.looks ?? d.dressMoodboard,
    wishlistText:demo.wishes ?? d.wishlistText,coordinatorName:demo.coordinator ?? d.coordinatorName,
    coordinatorPhoto:demo.portrait ?? d.coordinatorPhoto,
    timelineEvents:demo.events?.map((row,i)=>({...row,id:"sample-"+i,icon:d.timelineEvents[i]?.icon})) ?? d.timelineEvents,
    faqItems:demo.faq?.map((row,i)=>({...row,id:"sample-"+i})) ?? d.faqItems,
    postWeddingHeroImage:demo.wedding ?? afterPhotos[theme.slug] ?? d.coverPhoto,
    postWeddingThankYouText:demo.thanks ?? afterText[theme.slug] ??
      "Спасибо, что были рядом: за ваши объятия, танцы и истории за большим столом. Оставили здесь кадры, к которым хочется возвращаться.",
  };
}

export function collectionCovers(catalogue:Catalogue):Record<string,DemoCover> {
  return Object.fromEntries(themesFor(catalogue).map(theme=>{
    const entry=catalogue[theme.slug];
    return [theme.slug,{...demoCover(showcase(theme,entry?.demo),entry?.layout),name:theme.name}];
  }));
}

export function demoCover(data:WeddingBuilderData,layout?:Layout):DemoCover {
  return {first:data.partnerOneName,second:data.partnerTwoName,date:data.weddingDate,layout,
    photos:[data.coverPhoto,...data.stripPhotos ?? []].filter((url):url is string=>!!url)};
}
