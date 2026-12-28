import Link from 'next/link'
import Image from 'next/image'
import {useEffect, useRef, useState} from 'react'
import dynamic from 'next/dynamic'
import type {DemoCover} from '@/features/onboarding/lib/demo-content'
import previewStyles from './cover-preview.module.css'
import {ArrowRight,ArrowUpRight,ArrowLeft,Check,Plus,LockKeyhole,Download,Users,CalendarDays,Wallet,Utensils,Palette,Bus,Camera,ClipboardCheck,CakeSlice,GlassWater,Landmark,Receipt} from 'lucide-react'
export type Poster={name:string;slug:string;cover:DemoCover}
const CollectionCard=dynamic(()=>import('@/invitations/collection-card').then(m=>m.CollectionCard))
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
function Gallery({covers}:{covers:Poster[]}){
  const gallery=useRef<HTMLDivElement>(null)
  const [visible,show]=useState(false)
  useEffect(()=>{
    const node=gallery.current
    if(!node)return
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return
      show(true)
      observer.disconnect()
    },{rootMargin:'650px'})
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  const [all,setAll]=useState(false)
  const [start,move]=useState(0)
  const rotate=(n:number)=>move(i=>(i+n+covers.length)%covers.length)
  return <section className="collection wrap" id="templates" data-product-section="designs">
    <div className="heading"><h2>Выберите <em>свой стиль</em></h2>
      {!all&&<div className="arrows"><button aria-label="Предыдущие приглашения" onClick={()=>rotate(-1)}><ArrowLeft/></button>
      <button aria-label="Следующие приглашения" onClick={()=>rotate(1)}><ArrowRight/></button></div>}
    </div>
    <p>Откройте образец и посмотрите приглашение глазами гостя. Свои фотографии и музыку вы добавите в редакторе.</p>
    <div ref={gallery} className={'posters '+(all?'all':'')} aria-live="polite">
      {[...covers.slice(start),...covers.slice(0,start)].slice(0,all?covers.length:4).map(({name,slug,cover})=>
        <a key={slug} href={'/demo/'+slug} target="_blank" rel="noopener">
          <div className={'poster-cover '+previewStyles.compact} aria-hidden="true">
            {visible ? <CollectionCard slug={slug} cover={cover}/> :
              <Image unoptimized width={672} height={896} src={cover.photos[0] || '/atelier/walk.webp'} alt="" loading="lazy"/>}
          </div>
          <span>{name}<ArrowUpRight/></span>
        </a>)}
    </div>
    <button className="under" aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Свернуть коллекцию':'Вся коллекция · '+covers.length} <Plus/></button>
  </section>
}

function Inside(){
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
      <a className="under" href={'/demo/golubaya-gortenziya'} target="_blank" rel="noopener">Открыть приглашение <ArrowUpRight/></a>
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

export function Journey({ready,date,names,hasDate,onStart,covers}:{ready:boolean;date:string;names:string[]|null;hasDate:boolean;onStart:()=>void;covers:Poster[]}){
  return <div className="journey">
    <Gallery covers={covers}/>
    <Inside/>
    <Replies/>
    <Schedule date={date}/>
    <Tools/>
    <section className="album" id="after" data-product-section="after"><Image unoptimized width={720} height={720} loading="lazy" src="/atelier/album.webp" alt="Молодожёны на прогулке у озера"/>
      <div><h2>Спасибо, что<br/><em>были рядом</em></h2>
      <p>Когда фотографии будут готовы, добавьте пару тёплых слов и ссылку на альбом. Гостям достаточно снова открыть приглашение.</p>
      <a className="under" target="_blank" rel="noopener" href={'/demo/in-frame/after-wedding'}>Посмотреть пример <ArrowUpRight/></a></div>
    </section>
    <section className="faq wrap" id="faq" data-product-section="faq"><h2>Частые <em>вопросы</em></h2>
      <div>{questions.map(([q,a])=><details key={q}><summary>{q}<Plus/></summary><p>{a}</p></details>)}</div>
    </section>
    <section className="last">
      {names ? <><div>{names[0]} <i>и</i> {names[1]}</div>{hasDate && <span>{date}</span>}</>
        : <h2>Ваша свадьба<br/><em>начинается здесь</em></h2>}
      {names && hasDate
        ? <button form="trial" className="cta">Создать приглашение бесплатно <ArrowRight/></button>
        : <button type="button" disabled={!ready} className="cta" onClick={onStart}>{names ? 'Создать' : 'Создайте'} приглашение бесплатно <ArrowRight/></button>}
      {names && <a href="#fitting">Изменить имена и дату</a>}
    </section>
    <footer><a href="#">пара зовёт</a><Link href="/articles" prefetch={false}>Статьи</Link><Link href="/tools" prefetch={false}>Инструменты</Link><Link href="/support" prefetch={false}>Поддержка</Link><Link href="/privacy" prefetch={false}>Конфиденциальность</Link><Link href="/terms" prefetch={false}>Условия использования</Link></footer>
  </div>
}
