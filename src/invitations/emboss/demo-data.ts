import { contentBlockCodes, type WeddingBuilderData } from "@/entities/wedding/model";
import { newPhotoStudioComposer } from "@/features/constructor/lib/photo-studio-defaults";

const photo = (name:string) => "/invitations/emboss/" + name + ".webp";

export function embossDemo(base:WeddingBuilderData):WeddingBuilderData {
  return {
    ...base,slug:"beloe-tisnenie-demo",partnerOneName:"Елизавета",partnerTwoName:"Михаил",
    photoComposer:{...newPhotoStudioComposer,edition:"EMBOSS",soundtrack:true},
    coverPhoto:photo("couple"),heroImageDesktop:photo("couple"),heroImageMobile:null,
    weddingDate:"2027-06-19",ceremonyTime:"16:30",countdownTitle:"До свадьбы осталось",
    blockOrder:[...contentBlockCodes],moduleVisibility:{...base.moduleVisibility,TRANSFER:true},
    blockHeadings:{WELCOME:"Дорогие Анна и Илья!",MAP:"Место встречи",RSVP:"Вы с нами?"},
    invitationText:"В июне, когда в Петербурге почти не темнеет, мы станем мужем и женой. И очень хотим, чтобы за одним длинным столом у окна собрались вы, наши самые близкие.\n\nПриходите на нашу свадьбу!",
    galleryPhotos:["story0","story1","story2"].map(photo),
    storyText:"На первом свидании мы вышли из кафе и решили дойти пешком до следующего моста. Потом ещё до одного. А потом уже было утро, и Лиза позвонила маме прямо с набережной: «Кажется, я встретила своего человека».",
    timelineEvents:[
      {id:"welcome",time:"16:00",title:"Сбор гостей",icon:"welcome"},
      {id:"ceremony",time:"16:30",title:"Церемония в Белом зале",icon:"vows"},
      {id:"dinner",time:"17:30",title:"Праздничный ужин",icon:"dinner"},
      {id:"dance",time:"19:00",title:"Первый танец",icon:"dance"},
      {id:"cake",time:"21:30",title:"Свадебный торт",icon:"cake"},
    ],
    colorPalette:["#ece4d7","#d7aea5","#b4b1a3","#9599a0","#584e54"],
    dressMoodboard:["dress","suit"].map(photo),
    venuePhoto:photo("venue"),venueName:"Особняк на Неве",venueAddress:"Санкт-Петербург, Английская набережная, 28",
    mapLatitude:null,mapLongitude:null,transferTime:"15:20",transferMeetingPoint:"Метро «Адмиралтейская»",
    transferDescription:"У выхода из метро вас встретит Анна. Обратный автобус отправится от особняка в 23:30.",
    wishlistText:"Вместо букета принесите, пожалуйста, записку с адресом вашего любимого места. У нас будет целый год свиданий по вашим маршрутам.",
    noFlowersEnabled:false,wishlistItems:[],coordinatorName:"Анна",coordinatorPhoto:photo("anna"),coordinatorRole:"Координатор",
    coordinatorText:"Поможет с дорогой и таймингом, а ещё сохранит в секрете ваши сюрпризы.",
    faqItems:[
      {id:"q0",question:"Когда лучше приехать?",answer:"Будем встречать вас с четырёх. До церемонии останется полчаса, чтобы познакомиться и выпить по бокалу."},
      {id:"q1",question:"Где оставить машину?",answer:"Рядом с особняком городская парковка. Мы подготовили трансфер от метро и обратно, чтобы вам не пришлось искать место."},
      {id:"q2",question:"Можно ли прийти с детьми?",answer:"Да, мы приготовили для них отдельный стол. Скажите Анне, сколько будет маленьких гостей."},
    ],
  };
}
