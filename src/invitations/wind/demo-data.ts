import type { WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";
import { desktopOrder } from "@/invitations/desktop";

const photo = (name:string) => "/invitations/wind/"+name+".webp";
export function windDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base, slug:"veter-demo", partnerOneName:"Саша", partnerTwoName:"Лера",
    photoComposer:{...newPhotoStudioComposer,edition:"WIND",soundtrack:true},
    coverPhoto:photo("pair"), heroImageDesktop:photo("pair"), heroImageMobile:photo("pair"),
    galleryPhotos:["river","concert","cafe"].map(photo),
    storyText:"Мы познакомились на летнем концерте. Саша спросил, как пройти к сцене. До сцены мы так и не дошли.",
    invitationText:"Мы женимся! Давайте проведём этот день вместе. Будем танцевать, обниматься и встречать закат у воды.",
    blockOrder:[...desktopOrder.WIND], moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    weddingDate:"2027-06-19", ceremonyTime:"16:00", countdownTitle:"До свадьбы",
    timelineEvents:[
      {id:"arrival",time:"15:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"16:00",title:"Церемония на берегу",icon:"vows"},
      {id:"dinner",time:"17:00",title:"Ужин",icon:"dinner"},
      {id:"dance",time:"20:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:00",title:"Торт",icon:"cake"},
    ],
    colorPalette:["#073aab","#6897e8","#c8e3fc","#c2c5cf","#444958"],
    dressMoodboard:[photo("women"),photo("men")],
    venuePhoto:photo("venue"),venueName:"База «Берег»",venueAddress:"Тверь, Речная улица, 8",
    transferTime:"14:15",transferMeetingPoint:"Вокзал Твери",transferDescription:"В 23:00 автобус отвезёт вас обратно.",
    wishlistText:"Вместо букета принесите пластинку, которую вы любите. Будем слушать её дома и вспоминать вас.",
    coordinatorName:"Аня",coordinatorPhoto:photo("anna"),coordinatorRole:"Координатор",
    blockHeadings:{RSVP:"Ваш ответ"},
    faqItems:[
      {id:"clothes",question:"Что взять с собой?",answer:"Вечером у воды бывает прохладно. Захватите лёгкую куртку, а для прогулки по песку — удобную обувь."},
      {id:"kids",question:"Можно с детьми?",answer:"Да! Напишите в анкете, сколько вас будет."},
      {id:"parking",question:"Где оставить машину?",answer:"На парковке у главного входа."},
    ],
  };
}
