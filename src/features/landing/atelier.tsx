"use client";

import {useRef, useState, useSyncExternalStore} from 'react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {Journey, type Poster} from './journey'
import {blankDraft,saveHandoff} from '@/app/create/draft'
import {creationSeed,displayDate} from './try-on'
import type {ProductVisualConfig} from '@/features/platform-visual/config'
import './atelier.css'
import {ArrowLeft, ArrowRight, CalendarDays, Menu, X, UserRound} from 'lucide-react'

const subscribe = () => () => {}
const designs = ['Москва', 'Оливковая ветвь', 'На берегу']

function Paper({index, names, date}:{index:number;names:string[];date:string}) {
  const size = Math.min(20, 127 / Math.max(...names.map(n=>n.length),1))
  return <div className={'paper style'+index}>
    <div className="ink">
      <div className="names" style={{fontSize:size+'cqw'}}>
        <div>{names[0]}</div>
        <div><i>и </i>{names[1]}</div>
      </div>
      <div className="date">{date}</div>
    </div>
  </div>
}

export function Atelier({covers,copy}:{covers:Poster[];copy:Partial<Omit<ProductVisualConfig["landing"],"sections">>}) {
  const ready=useSyncExternalStore(subscribe,()=>true,()=>false)
  const router=useRouter()
  const [values,setValues]=useState(['',''])
  const [day,setDay]=useState('')
  const [index,select]=useState(0)
  const [open,toggle]=useState(false)
  const [blocked,setBlocked]=useState(false)
  const form=useRef<HTMLFormElement>(null)
  const swipe=useRef(0)
  const step=(n:number)=>select(i=>(i+n+designs.length)%designs.length)
  const date=displayDate(day,"14 августа 2027")
  const examples=['Алиса','Даниил']
  const names=values.map((v,i)=>v.trim() || examples[i])
  const missing=values.findIndex(v=>!v.trim())
  function proceed(event:React.FormEvent) {
    event.preventDefault()
    const seed=creationSeed(values[0],values[1],day)
    const theme=['in-frame','oranzhereya','more-na-dvoih'][index]
    const url='/create?theme='+theme
    if(!seed.partnerOne && !seed.partnerTwo && !day) return router.push(url)
    try {
      saveHandoff(window.sessionStorage,{
        ...blankDraft(theme),partnerOneName:seed.partnerOne,partnerTwoName:seed.partnerTwo,weddingDate:day,
      },false)
    } catch {
      setBlocked(true)
      form.current?.scrollIntoView({block:'center'})
      return
    }
    router.push(url+'&resume=1')
  }
  return <div id="top" className="atelier">
    <header>
      <a href="#" className="atelier-brand"><svg viewBox="0 0 47 40" fill="none" stroke="currentColor" strokeWidth="2.9" strokeLinecap="round" aria-hidden>
      <ellipse cx="16" cy="21" rx="10" ry="15" transform="rotate(-39 16 21)"/>
      <ellipse cx="31" cy="21" rx="10" ry="15" transform="rotate(39 31 21)"/>
      <path d="M24 7V2"/>
    </svg>пара зовёт</a>
      <nav className={open?'open':''} onClick={()=>toggle(false)}>
        <a href="#templates">Приглашения</a><Link href="/articles" prefetch={false}>Статьи</Link><a href="#tools">Инструменты</a>
      </nav>
      <a className="account" href={'/dashboard'} aria-label="Личный кабинет"><UserRound/><span>Личный кабинет</span></a>
      <button className="menu" aria-label="Меню" aria-expanded={open} onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}</button>
    </header>
    <main id="fitting" data-product-section="hero">
      <h1 data-product-field="landing.title">{copy.title || <>Свадебное<br/>приглашение<em>с вашими именами</em></>}</h1>
      <p data-product-field="landing.subtitle">{copy.subtitle || "Введите имена и дату, чтобы примерить обложку."}</p>
      <div className="stage" onTouchStart={e=>swipe.current=e.touches[0].clientX} onTouchEnd={e=>{
        const dx=e.changedTouches[0].clientX-swipe.current
        if(Math.abs(dx)>55) step(dx<0?1:-1)
      }}>
        <div className="scene"><Paper index={index} names={names} date={date}/></div>
      </div>
      <section id="designs" aria-label="Сменить дизайн">
        <button className="arrow" aria-label="Предыдущий дизайн" onClick={()=>step(-1)}><ArrowLeft/></button>
        {designs.map((title,i)=><button className="thumb" key={title} aria-label={title} aria-pressed={i===index} onClick={()=>select(i)}>
          <Paper index={i} names={names} date={date}/>
        </button>)}
        <button className="arrow" aria-label="Следующий дизайн" onClick={()=>step(1)}><ArrowRight/></button>
        <button className="next" onClick={()=>step(1)}>Сменить дизайн</button>
      </section>
      <form id="trial" ref={form} onSubmit={proceed}>
        {values.map((v,i)=><label key={i}>{i?'Второе имя':'Первое имя'}
          <input placeholder={examples[i]} maxLength={26} autoComplete="off" value={v} onFocus={e=>e.target.select()}
            onChange={e=>setValues(values.map((old,j)=>j===i?e.target.value:old))}/>
        </label>)}
        <label className="day"><CalendarDays/>{date}
          <input aria-label="Дата свадьбы" type="date" value={day} onChange={e=>setDay(e.target.value)}
            onClick={e=>{if(e.currentTarget.showPicker) e.currentTarget.showPicker()}}/>
        </label>
        <div className="actions"><button className="cta" disabled={!ready}><span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать бесплатно"}</span> <ArrowRight/></button>{blocked ? <span role="alert">Не удалось перенести данные. <Link href="/create" prefetch={false}>Открыть форму без заполнения</Link></span> : "Без регистрации"}</div>
      </form>
    </main>
    <Journey ready={ready} date={date} names={missing<0 ? names : null} covers={covers} hasDate={!!day}
      onStart={()=>form.current?.querySelectorAll('input')[missing<0 ? 2 : missing].focus()}/>
  </div>
}
