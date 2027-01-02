import Link from 'next/link'
import Image,{getImageProps} from 'next/image'
import {type CSSProperties, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {CollectionCard} from '@/invitations/collection-card'
import {Names} from '@/invitations/interactive-scenes'
import type {DemoCover} from '@/features/onboarding/lib/demo-content'
import {ArrowRight,ArrowUpRight,ArrowLeft,Check,Plus,LockKeyhole,Download,Users,CalendarDays,Wallet,Utensils,Palette,Bus,Camera,ClipboardCheck,CakeSlice,GlassWater,Landmark,Receipt} from 'lucide-react'
export type Poster={name:string;slug:string;cover:Pick<DemoCover,'first'|'second'|'date'>}
const plans=[
  ['С чего начать', [['Сравнение площадок','venues',Landmark],['Бюджет свадьбы','budget',Wallet],['График платежей','payments',Receipt],['Чек-лист подготовки','checklist',ClipboardCheck]]],
  ['Банкет', [['Рассадка гостей','seating',Users],['Банкетное меню','menu',Utensils],['Напитки','drinks',GlassWater],['Свадебный торт','cake',CakeSlice]]],
  ['День свадьбы', [['Расписание','timeline',CalendarDays],['Трансфер','transfer',Bus],['Список кадров','photos',Camera],['Палитра дресс-кода','palette',Palette]]]
] as const
const questions=[
  ['Можно ли бесплатно отправить приглашения?', 'Да. Вы можете бесплатно опубликовать приглашение, разослать ссылки и собрать ответы гостей.'],
  ['Как продолжить с другого устройства?', 'Войдите в личный кабинет в том браузере, где начали делать приглашение. Затем откройте кабинет на другом устройстве под тем же аккаунтом.'],
  ['Что делать, если площадка или время изменились?', 'Обновите адрес или время в редакторе и проверьте публикацию. Ссылка останется прежней, но об изменениях лучше сообщить гостям отдельно.'],
  ['Можно закрыть приглашение от посторонних?', 'Да. По умолчанию достаточно ссылки. Для закрытой свадьбы включите PIN и сообщите его гостям отдельно. Ответы гостей на странице не публикуются.'],
  ['Как отправить приглашение тем, кто не пользуется мессенджерами?', 'Напечатайте QR-код со ссылкой на бумажной открытке. Гость наведёт камеру телефона и откроет ваш свадебный сайт.']
]
const galleryKey = "parazovet:gallery-return"

// These CSS backgrounds are shared with the full-size invitations. Only the rail
// uses thumbnail URLs; an unused custom property does not request its image.
function preview(file:string,width=320){
  const {props}=getImageProps({alt:'',src:'/invitations/'+file+'.webp',width,height:width})
  return 'url("'+props.src+'")'
}
const illustrations={
  '--sample-luna-portrait':preview('luna/portrait'),
  '--sample-bloom-bouquet':preview('bloom/bouquet'),
  '--sample-lake-left':preview('lake/left',128),
  '--sample-lake-left-wave':preview('lake/left-wave',128),
  '--sample-lake-right':preview('lake/right',128),
  '--sample-lake-right-wave':preview('lake/right-wave',128),
  '--sample-scarf-kerchief':preview('scarf/kerchief'),
  '--sample-sweet-cake':preview('sweet/cake'),
  '--sample-table-linen':preview('table/linen'),
  '--sample-table-plate':preview('table/plate'),
  '--sample-windows-evening':preview('windows/evening'),
} as CSSProperties

function Gallery({covers,onDemo}:{covers:Poster[];onDemo:(slug:string)=>void}){
  const [all,setAll]=useState(false)
  const [prints,setPrints]=useState<ReadonlySet<string>>(()=>new Set())
  const rail=useRef<HTMLDivElement>(null)
  const beforeGrid=useRef<HTMLAnchorElement | null>(null)
  const restore=useRef<HTMLAnchorElement | null>(null)

  function warm(slugs:string[]) {
    setPrints(previous=>{
      if(slugs.every(slug=>previous.has(slug))) return previous
      return new Set([...previous,...slugs])
    })
  }

  useEffect(()=>{
    const track=rail.current
    if(!track) return
    const links=Array.from(track.querySelectorAll<HTMLAnchorElement>("a[data-poster]"))
    const load=(cards:HTMLElement[])=>warm(cards.map(card=>card.dataset.poster!))
    if(typeof IntersectionObserver==="undefined") {
      const frame=requestAnimationFrame(()=>load(links))
      return ()=>cancelAnimationFrame(frame)
    }
    // Warm the next screen along the rail, or the next few rows in the grid.
    const observer=new IntersectionObserver(entries=>{
      const cards=entries.filter(entry=>entry.isIntersecting).map(entry=>entry.target as HTMLElement)
      if(!cards.length) return
      load(cards)
      for(const card of cards) observer.unobserve(card)
    },all ? {rootMargin:"640px 0px"} : {root:track,rootMargin:"0px 44%"})
    for(const card of links) observer.observe(card)
    return ()=>observer.disconnect()
  },[all,covers])

  function prepareEdge(end:boolean) {
    const track=rail.current
    if(!track || track.children.length<2) return
    const card=track.firstElementChild as HTMLElement
    const count=Math.ceil(track.clientWidth/card.offsetWidth)
    warm((end ? covers.slice(-count) : covers.slice(0,count)).map(item=>item.slug))
  }

  function remember(slug:string) {
    onDemo(slug)
    try {
      sessionStorage.setItem(galleryKey, (all ? "grid:" : "rail:") + slug)
    } catch { /* The catalogue also works with tab storage blocked. */ }
  }

  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      let saved
      try {
        saved=sessionStorage.getItem(galleryKey)
        sessionStorage.removeItem(galleryKey)
      } catch { return }
      const track=rail.current
      if (!track || !saved || (location.hash!=="#templates" && (location.hash || scrollY===0))) return
      const [view,slug]=saved.split(":")
      const card=Array.from(track.querySelectorAll("a")).find(link=>link.pathname==="/demo/"+slug)
      if(!card) return
      warm([slug])
      if (view==="grid") {
        beforeGrid.current=card
        restore.current=card
        setAll(true)
      } else {
        card.scrollIntoView({behavior:"instant",block:"nearest",inline:"nearest"})
        card.focus({preventScroll:true})
      }
    })
    return ()=>cancelAnimationFrame(frame)
  },[])

  useLayoutEffect(()=>{
    if (!restore.current) return
    const card=restore.current
    restore.current=null
    card.scrollIntoView({behavior:"instant",block:"center",inline:"nearest"})
    card.focus({preventScroll:true})
  },[all])

  function showCollection() {
    const track=rail.current
    if(!track) return
    if (!all) {
      const start=track.getBoundingClientRect().left
      beforeGrid.current=Array.from(track.querySelectorAll("a")).find(link=>{
        const box=link.getBoundingClientRect()
        return box.left+box.width/2>=start
      }) || null
    }
    setAll(!all)
    requestAnimationFrame(()=>{
      if (!track.isConnected) return
      if (all) beforeGrid.current?.scrollIntoView({block:"nearest",inline:"start",behavior:"instant"})
      track.closest("section")?.scrollIntoView({block:"start",behavior:"instant"})
      if (!all) track.querySelector("a")?.focus({preventScroll:true})
    })
  }

  function browse(event:React.KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const track=event.currentTarget
    const cards=Array.from(track.querySelectorAll("a"))
    const index=cards.findIndex(card=>card===document.activeElement)
    if(index<0) return
    let next=index
    if(event.key==="Home") next=0
    else if(event.key==="End") next=cards.length-1
    else if(event.key==="ArrowLeft") next--
    else if(event.key==="ArrowRight") next++
    else if(all && (event.key==="ArrowUp" || event.key==="ArrowDown")) {
      const columns=getComputedStyle(track).gridTemplateColumns.split(" ").length
      next+=event.key==="ArrowUp" ? -columns : columns
    } else return
    event.preventDefault()
    const card=cards[Math.min(cards.length-1,Math.max(0,next))]
    const edge=event.key==="Home" || event.key==="End"
    if(edge) prepareEdge(event.key==="End")
    card.focus({preventScroll:true})
    card.scrollIntoView({block:"nearest",inline:"nearest",behavior:edge?"instant":"auto"})
  }

  function rotate(direction:number) {
    const track=rail.current
    if(!track || track.children.length<2)return
    const [first,second]=track.children
    const step=second.getBoundingClientRect().left-first.getBoundingClientRect().left
    const end=track.scrollWidth-track.clientWidth
    const left=track.scrollLeft
    if(direction>0 && left>=end-1 || direction<0 && left<=1) {
      // Jump across the seam, not through every design between the two pages.
      prepareEdge(direction<0)
      track.scrollTo({left:direction<0 ? end : 0,behavior:"instant"})
    } else track.scrollTo({left:left+direction*step})
  }
  return <section className="collection wrap" id="templates" aria-labelledby="gallery-title" data-product-section="designs">
    <div className="heading"><h2 id="gallery-title">Выберите <em>свой стиль</em></h2>
      {!all&&<div className="arrows"><button aria-label="Предыдущие приглашения"
        onPointerEnter={()=>{ if(rail.current && rail.current.scrollLeft<=1) prepareEdge(true) }}
        onClick={()=>rotate(-1)}><ArrowLeft/></button>
      <button aria-label="Следующие приглашения" onClick={()=>rotate(1)}><ArrowRight/></button></div>}
    </div>
    <p>Откройте образец и посмотрите приглашение глазами гостя. Свои фотографии и музыку вы добавите в редакторе.</p>
    <div ref={rail} id="gallery-cards" style={illustrations} onKeyDown={browse} className={'posters '+(all?'all':'')}>
      {covers.map(({name,slug,cover},i)=>
        <Link key={slug} data-poster={slug} href={'/demo/'+slug} prefetch={false} onFocus={()=>warm([slug])} onNavigate={()=>remember(slug)}>
          <div className="poster-cover" aria-hidden="true" data-initials={[cover.first[0],cover.second[0]].filter(Boolean).join(" и ")}>
            {i<2 || prints.has(slug) ? <CollectionCard slug={slug} cover={cover}/>
              : <noscript><CollectionCard slug={slug} cover={cover}/></noscript>}
          </div>
          <span>{name}<ArrowUpRight/></span>
        </Link>)}
    </div>
    <button className="under" aria-expanded={all} aria-controls="gallery-cards" onClick={showCollection}>{all?'Свернуть коллекцию':'Вся коллекция · '+covers.length} <Plus/></button>
  </section>
}

function Inside({onDemo}:{onDemo:(slug:string)=>void}){
  const [chapter,choose]=useState(0)
  const [photo,turn]=useState(0)
  const photos=['walk','pier','hands']
  const chapters=[
    ['Наша история','С чего всё началось? Добавьте фото с первого свидания, пару строк о знакомстве и песню, которая стала вашей.'],
    ['Место встречи','По фото гости узнают вход, а по кнопке откроют адрес в Яндекс Картах. Если заказали автобус, укажите место сбора и время выезда.'],
    ['Дресс-код','«Летние оттенки» каждый представляет по-своему. Покажите палитру и пару примеров нарядов, чтобы гостям было проще выбрать свой.']
  ]
  return <section className="inside wrap">
    <div><h2>От вашей истории<br/><em>до дресс-кода</em></h2>
      <div className="categories">{chapters.map(([name],i)=><button key={name} onClick={()=>choose(i)} aria-pressed={i===chapter}>{name}</button>)}</div>
      <p>{chapters[chapter][1]}</p>
      <Link className="under" href="/demo/golubaya-gortenziya" prefetch={false} onNavigate={()=>onDemo('golubaya-gortenziya')}>Открыть приглашение <ArrowUpRight/></Link>
    </div>
    <figure aria-live="polite">
      {chapter===0?<><Image unoptimized width={720} height={720} loading="lazy" src={'/atelier/'+photos[photo]+'.webp'} alt="Прогулка пары в саду"/>
        <figcaption className="arrows"><button aria-label="Предыдущий кадр" onClick={()=>turn((photo+2)%3)}><ArrowLeft/></button>
          {photo+1} / 3 <button aria-label="Следующий кадр" onClick={()=>turn((photo+1)%3)}><ArrowRight/></button></figcaption></>:
       chapter===1?<><Image unoptimized width={720} height={720} loading="lazy" src="/atelier/villa.webp" alt="Усадьба у воды"/><figcaption>Встречаемся в саду у пруда в 16:00</figcaption></>:
       <><div className="looks"><Image unoptimized width={720} height={720} src="/atelier/gown.webp" alt="Голубое платье"/><Image unoptimized width={720} height={720} src="/atelier/suit.webp" alt="Оливковый костюм"/></div>
       <figcaption>{['#a8b7c8','#dfd1bd','#a9ac97','#747969','#414d62'].map(c=><span key={c} style={{backgroundColor:c}}/>)}</figcaption></>}
    </figure>
  </section>
}

function Replies(){
  const [step,set]=useState(0)
  const [meal,choose]=useState('Рыба')
  const [ride,change]=useState(true)
  const answered=step>=2
  const response=step===2?'Придёт':step===3?'Не придёт':'Ждём ответ'
  const detail=step===2?meal+' · '+(ride?'Нужен трансфер':'Приедет сама'):''
  return <section className="replies" id="how" data-product-section="how">
    <div className="story" id="send">
      <h2>Кто <em>придёт на свадьбу?</em></h2>
      <p>В семейный чат отправьте общую ссылку. А по личной ссылке Марина увидит своё имя, и ей не придётся вводить его в анкете.</p>
      <p>Ответьте за Марину и посмотрите, как изменится список гостей.</p>
    </div>
    <div className="letter">
      <Image unoptimized loading="lazy" width={720} height={720} src="/atelier/letter.webp" alt=""/>
      <div className="note" aria-live="polite">
        {!step?<><strong>Марина,</strong><span>будете с нами?</span>
          <button onClick={()=>set(1)}>Да, приду</button><button onClick={()=>set(3)}>Не смогу</button></>:
        step===1?<><span>Что вам подать?</span>
          <select aria-label="Блюдо" value={meal} onChange={e=>choose(e.target.value)}>{['Рыба','Мясо','Овощи'].map(f=><option key={f}>{f}</option>)}</select>
          <label><input type="checkbox" checked={ride} onChange={e=>change(e.target.checked)}/>Нужен трансфер</label>
          <button onClick={()=>set(2)}>Отправить ответ</button><button onClick={()=>set(0)}>Назад</button></>:
        <><strong>Спасибо!</strong><span>{step===2?'До встречи, Марина!':'Будем скучать!'}</span><button onClick={()=>set(0)}>Изменить ответ</button></>}
      </div>
    </div>
    <div className="result">
      <small>В вашем кабинете</small>
      <div role="status"><Users/><b>Марина</b><span>{response}{detail&&<sub>{detail}</sub>}</span>{answered&&<Check/>}</div>
      {answered?<a download="primer.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFFИмя;Ответ;Детали\r\nМарина;'+response+';'+detail)}><Download/> Скачать пример списка</a>:<span>Это пример. Ответ останется только на этой странице.</span>}
    </div>
  </section>
}

function Schedule({date}:{date:string}){
  const [crew,show]=useState(false)
  const events=crew?[['14:00','Координатор','Проверить рассадку и карточки на столах'],['15:30','Фотограф','Снять зал до приезда гостей'],['16:45','Ведущий','Проводить гостей на церемонию']]:
    [['16:00','Встреча в саду','Лимонад и фотографии с близкими'],['17:00','Церемония','У большой липы, за верандой'],['18:00','Ужин','В главном зале усадьбы']]
  return <section className="schedule wrap">
    <div><h2>Одна свадьба.<br/><em>Два расписания</em></h2>
    <p>Гостям покажите время церемонии и ужина. Фотографу, ведущему и координатору отправьте отдельную ссылку с планом работы.</p>
    <div className="plan-toggle"><button aria-pressed={!crew} onClick={()=>show(false)}>Для гостей</button><button aria-pressed={crew} onClick={()=>show(true)}><LockKeyhole/>Для команды</button></div></div>
    <div className="dayplan" aria-live="polite"><small>{crew?'Закрытый план':'В приглашении'} · {date}</small>
      {events.map(([time,name,desc])=><div key={name}><time>{time}</time><div>{name}<p>{desc}</p></div></div>)}
    </div>
  </section>
}

function Tools(){
  const [current,select]=useState(0)
  return <section className="tools wrap" id="tools">
    <div><h2>Подготовка <em>к свадьбе</em></h2>
      <p>Сравните площадки, спланируйте бюджет и рассадите гостей за столами. Сохраните расчёты в кабинете, чтобы вернуться к ним позже.</p>
      <Link className="under" href="/tools" prefetch={false}>Все инструменты <ArrowUpRight/></Link>
    </div>
    <div><div className="categories">{plans.map(([title],i)=><button key={title} aria-pressed={i===current} onClick={()=>select(i)}>{title}</button>)}</div>
      {plans[current][1].map(([label,slug,Icon])=><a key={slug} href={'/tools/'+slug}><Icon/>{label}<ArrowUpRight/></a>)}
    </div>
  </section>
}

export function Journey({ready,date,names,hasDate,onStart,covers,onDemo}:{onDemo:(slug:string)=>void;ready:boolean;date:string;names:string[]|null;hasDate:boolean;onStart:()=>void;covers:Poster[]}){
  return <div className="journey">
    <Gallery covers={covers} onDemo={onDemo}/>
    <Inside onDemo={onDemo}/>
    <Replies/>
    <Schedule date={date}/>
    <Tools/>
    <section className="album" id="after" data-product-section="after"><Image unoptimized width={720} height={720} loading="lazy" src="/atelier/album.webp" alt="Молодожёны на прогулке у озера"/>
      <div><h2>Спасибо, что<br/><em>были рядом</em></h2>
      <p>Когда фотографии будут готовы, добавьте пару тёплых слов и ссылку на альбом. Гостям достаточно снова открыть приглашение.</p>
      <Link className="under" href="/demo/in-frame/after-wedding" prefetch={false} onNavigate={()=>onDemo('in-frame')}>Посмотреть пример <ArrowUpRight/></Link></div>
    </section>
    <section className="faq wrap" id="faq" data-product-section="faq"><h2>Частые <em>вопросы</em></h2>
      <div>{questions.map(([q,a])=><details key={q}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</div>
    </section>
    <section className="last">
      {names ? <><Names s={{names:'signatures',and:'and'}} couple={[names[0],names[1]]}/>{hasDate && <time>{date}</time>}</>
        : <h2>Ваша свадьба<br/><em>начинается здесь</em></h2>}
      {names && hasDate
        ? <button form="trial" className="cta">Создать приглашение бесплатно <ArrowRight/></button>
        : <button type="button" disabled={!ready} className="cta" onClick={onStart}>{names ? 'Создать' : 'Создайте'} приглашение бесплатно <ArrowRight/></button>}
      {names && <a href="#fitting">Изменить имена и дату</a>}
    </section>
  </div>
}
