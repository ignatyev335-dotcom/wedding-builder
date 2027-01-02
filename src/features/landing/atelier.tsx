"use client";

import {useEffect, useRef, useState, useSyncExternalStore} from 'react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {CookieBanner} from '@/features/legal/ui/cookie-banner'
import {reportInvitationStart} from '@/features/analytics/public-counter'
import {Journey, type Poster} from './journey'
import {SiteHeader,Wordmark} from './site-header'
import {Names} from '@/invitations/interactive-scenes'
import {blankDraft,saveFitting,saveHandoff,takeFitting} from '@/app/create/draft'
import {creationSeed,displayDate} from './try-on'
import type {ProductVisualConfig} from '@/features/platform-visual/config'
import './atelier.css'
import {ArrowRight, CalendarDays} from 'lucide-react'

const subscribe = () => () => {}

function Paper({names, date}:{names:string[];date:string}) {
  return <div className="paper">
    <div className="ink">
      <Names s={{names:'signatures',and:'and'}} couple={[names[0],names[1]]}/>
      <div className="date">{date}</div>
    </div>
  </div>
}

export function Atelier({covers,copy}:{covers:Poster[];copy:Partial<Omit<ProductVisualConfig["landing"],"sections">>}) {
  const ready=useSyncExternalStore(subscribe,()=>true,()=>false)
  const router=useRouter()
  const [values,setValues]=useState(['',''])
  const [day,setDay]=useState('')
  const [blocked,setBlocked]=useState(false)
  const form=useRef<HTMLFormElement>(null)
  const date=displayDate(day,"14 августа 2027")
  const examples=['Даниил','Алиса']
  const names=values.map((v,i)=>v.trim() || examples[i])
  const missing=values.findIndex(v=>!v.trim())
  useEffect(()=>{
    if (window.location.hash && window.location.hash !== '#templates') return
    const frame = requestAnimationFrame(()=>{
      try {
        const saved=takeFitting(window.sessionStorage)
        if (!saved) return
        setValues([saved.partnerOneName,saved.partnerTwoName])
        setDay(saved.weddingDate)
      } catch { /* The fitting also works without storage. */ }
    })
    return ()=>cancelAnimationFrame(frame)
  },[])
  function rememberDemo(slug:string) {
    try {
      saveFitting(window.sessionStorage,slug,values[0],values[1],day)
    } catch { /* A sample is always available, even with storage disabled. */ }
  }
  function proceed(event:React.FormEvent) {
    event.preventDefault()
    const seed=creationSeed(values[0],values[1],day)
    const theme='in-frame'
    const url='/create?theme='+theme
    if(!seed.partnerOne && !seed.partnerTwo && !day) {
      reportInvitationStart()
      return router.push(url)
    }
    try {
      saveHandoff(window.sessionStorage,{
        ...blankDraft(theme),partnerOneName:seed.partnerOne,partnerTwoName:seed.partnerTwo,weddingDate:day,
      },false)
    } catch {
      setBlocked(true)
      form.current?.scrollIntoView({block:'center'})
      return
    }
    reportInvitationStart()
    router.push(url+'&resume=1')
  }
  return <div id="top" className="atelier">
    <div className="topline"><SiteHeader compact start={{href:'#trial'}}/></div>
    <main>
      <section id="fitting" data-product-section="hero">
        <h1 data-product-field="landing.title">{copy.title || <>Свадебное<br/>приглашение<em>с вашими именами</em></>}</h1>
        <p data-product-field="landing.subtitle">{copy.subtitle || "Введите имена и дату, чтобы примерить обложку."}</p>
        <div className="stage">
          <div className="scene"><Paper names={names} date={date}/></div>
        </div>
        <form id="trial" ref={form} data-long={values.some(name=>name.trim().length>12)} aria-busy={!ready} onSubmit={proceed}>
          {values.map((v,i)=><label key={i} className="name-field">{i?'Имя невесты':'Имя жениха'}
            <input disabled={!ready} placeholder={examples[i]} maxLength={26} autoComplete="off" value={v} onFocus={e=>e.target.select()}
              onChange={e=>setValues(values.map((old,j)=>j===i?e.target.value:old))}/>
          </label>)}
          <label className="day" data-empty={!day}><CalendarDays aria-hidden/>{day ? date : "Выберите дату"}
            <input disabled={!ready} aria-label="Дата свадьбы" type="date" max="9999-12-31" value={day} onChange={e=>setDay(e.target.value)}
              onClick={e=>{
                if (!e.nativeEvent.isTrusted) return
                try { e.currentTarget.showPicker?.() } catch { /* Native fallback in embedded previews. */ }
              }}/>
          </label>
          <div className="actions"><button className="cta" disabled={!ready}><span data-product-field="landing.primaryCta">{copy.primaryCta || "Создать бесплатно"}</span> <ArrowRight/></button>{blocked ? <span role="alert">Не удалось перенести данные. <Link href="/create" prefetch={false}>Открыть форму без заполнения</Link></span> : null}</div>
        </form>
      </section>
      <CookieBanner landing />
      <Journey onDemo={rememberDemo} ready={ready} date={date} names={missing<0 ? names : null} covers={covers} hasDate={!!day}
        onStart={()=>form.current?.querySelectorAll('input')[missing<0 ? 2 : missing].focus()}/>
    </main>
    <footer>
      <a href="#top" aria-label="Пара зовёт, в начало"><Wordmark/></a>
      <nav aria-label="Разделы в подвале">
        <Link href="/articles" prefetch={false}>Статьи</Link>
        <Link href="/tools" prefetch={false}>Инструменты</Link>
        <Link href="/support" prefetch={false}>Поддержка</Link>
      </nav>
      <div>
        <Link href="/privacy" prefetch={false}>Конфиденциальность</Link>
        <Link href="/terms" prefetch={false}>Условия использования</Link>
      </div>
    </footer>
  </div>
}
