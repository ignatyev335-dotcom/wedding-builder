(()=>{
'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const {assets:A}=window, app=$('#app');
const cut=x=>String(x??'').trim();
const e=x=>String(x??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
const safeUrl=url=>{try {const u=new URL(url);return /^https?:$/.test(u.protocol)?e(u.href):''} catch{return ''}};
const studio=!!window.initStudio;
let sample=[];
window.defaults=()=>({
 first:'Алиса',second:'Лев',cover:'',photos:sample.slice(),music:'',venuePhoto:'',dressPhoto:'',contactPhoto:'',
 heading:'Дорогие наши!',invite:'Мы закрываем глаза и видим этот день.\n\nКак вы смеётесь за длинным столом. Как кто-то первым снимает туфли и бежит танцевать. Как под утро мы сидим у воды и нам всё никак не хочется прощаться.\n\nВ этом воспоминании из будущего вы уже есть. Приходите на нашу свадьбу!',
 date:'2027-08-14',time:'16:00',
 story:'В тот вечер мы пошли к озеру смотреть на звёзды. Лёва взял с собой термос, а я взяла второй. Оба с чаем. Оба без кружек.\n\nУже у дома он спросил, далеко ли я готова с ним пойти. Я показала на луну. С тех пор так и прощаемся перед сном.\n\n«До Луны?»\n«И обратно».',
 schedule:[['16:00','На берегу','Обнимаемся, знакомимся и пьём лимонад.'],['17:00','Церемония','Встретимся у воды. Перед тем как сказать «да», обязательно поищем вас глазами.'],['18:00','Ужин в огнях','Сядем за один длинный стол в оранжерее.'],['20:30','Первый танец','Один куплет танцуем вдвоём. Потом ждём вас рядом!'],['23:00','Под звёздами','Закажем чай и наконец достанем торт.']],
 place:'Оранжерея «Берег»',address:'Подмосковье, посёлок Сосны,\nОзёрная улица, 7',map:'',
 transfer:'В 14:30 у выхода № 1 станции метро «Строгино» будет ждать автобус с нашими именами на стекле. Обратно отправляемся в 23:45. Отметьте в анкете, если поедете с нами.',
 dress:'Вспомните небо над водой сразу после заката. Будем рады увидеть в ваших нарядах любой из этих оттенков. На берегу может быть прохладно, захватите что-нибудь тёплое.',
 colors:['#B2CEEA','#637DAA','#283962','#DEB775','#EBDAC7'],
 gifts:'Если захотите сделать нам подарок, мы будем рады вкладу в путешествие вдвоём.',
 flowers:'Вместо цветов принесите одну вашу любимую фотографию с нами. На обороте напишите, что вы помните об этом дне. Мы соберём из них наш первый семейный альбом.',
 contactName:'Вера',contactPhone:'',faq:[['Можно приехать на машине?','Да, у въезда есть парковка. Скажите охране, что вы на свадьбу, и вас проводят к оранжерее.'],['А если пойдёт дождь?','Церемонию перенесём под стеклянную крышу. Оттуда тоже видно озеро.'],['Можно взять с собой детей?','Да, будем им рады. Напишите в анкете, сколько им лет, чтобы мы подготовили для них места за столом.'],['Кому рассказать о сюрпризе?','Наш координатор поможет выбрать время для вашего сюрприза и сохранить всё в секрете.']],
 replyBy:'2027-07-14',replyEmail:'',after:false,thanks:'Помните, как в конце вечера мы стояли у воды? Мы смотрели на вас и думали, как же нам повезло. Спасибо, что этот день теперь можно вспоминать вместе.',album:'',
 order:['hello','calendar','story','venue','program','style','gifts','contact','transfer','rsvp','faq','countdown'],hidden:[]
});
const sections={hello:'Приглашение',calendar:'Дата свадьбы',story:'Наша история',venue:'Место',program:'Программа',style:'Дресс-код',gifts:'Пожелания',contact:'Координатор',transfer:'Трансфер',rsvp:'Ответить',faq:'Вопросы',countdown:'До свадьбы',skyline:'Ваше созвездие',thanks:'После свадьбы'};
const saved=JSON.parse($('#data').textContent), personal=!!saved.personalized;
let C,idx=0,cleanup=()=>{},timer,observer,sound,frame;
const miniMotion=matchMedia('(prefers-reduced-motion: reduce)');
const sym=(content,box='0 0 24 24',cl='')=>`<svg aria-hidden="true" class="${cl}" viewBox="${box}" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
const star=sym('<path fill="currentColor" stroke="none" d="M12 0C13 10.1 14 11 24 12C14 13 13 14 12 24C11 14 10 13 0 12C10 11 11 10 12 0Z"/>');
const arrow=sym('<path d="M4 12h16m-7-7 7 7-7 7"/>');
const half=sym('<path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/><path d="M17 3v6m-3-3h6"/>');
const ornament=`<span class="orn" aria-hidden="true">${star}</span>`;
const compass=sym('<circle cx="23" cy="23" r="17"/><circle cx="23" cy="23" r="19.8" stroke-dasharray=".1 3.35"/><path d="M23 0v9m0 28v9M0 23h9m28 0h9M17 29l3-9 9-3-3 9-9 3Z"/><path d="m20 20 6 6M10 10l3 3m20 20 3 3M10 36l3-3m20-20 3-3"/>','0 0 46 46','compass');
const sketch=(d,w=100,h=80)=>sym(`<path d="${d}"/>`,`0 0 ${w} ${h}`,'sketch');
const boat=sketch("M9 49Q47 56 91 47L79 59Q49 64 22 60ZM46 51V9L21 45Q32 43 46 45M51 13L75 43 51 46ZM7 69Q18 65 29 69T51 69T73 69T95 69M77 12v13m-6-6h12M15 22q6-3 9 2 3-5 9-5");
const flat=x=>`<p>${e(x)}</p>`;
const links=(url,label)=>safeUrl(url)?`<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer" class="line-link">${label}${arrow}</a>`:'';
const names=()=>[C.first,C.second].filter(cut).map(e).join(' и ');
const space=(i,body,cl='')=>`<section class="chapter ${cl}" id="${i}" aria-label="${sections[i]}"><div class="inner reveal">${body}</div></section>`;
const custom=(src,label)=>`<figure class="inserted"><img src="${e(src)}" alt="${e(label)}"></figure>`;
const scene=(pos,label)=>`<figure class="painting s${pos}" role="img" aria-label="${label}"></figure>`;
const heading=(t)=>`<h2>${t}</h2>`;
const when=()=> new Date(C.date+'T'+(C.time||'16:00')+':00+03:00');
const parseDay=s=>new Date((s||'2027-08-14')+'T12:00:00Z');
const ru=(s,params)=>parseDay(s).toLocaleDateString('ru-RU',{...params,timeZone:'UTC'});
const pad=n=>String(n).padStart(2,'0');
function calendar(){
 let day=parseDay(C.date),y=day.getUTCFullYear(),m=day.getUTCMonth(), cells=(new Date(Date.UTC(y,m,1)).getUTCDay()+6)%7,total=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 let grid='пн вт ср чт пт сб вс'.split(' ').map(a=>`<small>${a}</small>`).join('')+'<i></i>'.repeat(cells);
 for(let i=1;i<=total;i++)grid+=`<span class="${i===day.getUTCDate()?'chosen':''}">${i}</span>`;
 return space('calendar',`<div class="phase" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="kicker">Наша дата</div>
 <h2>${ru(C.date,{month:'long'})} ${y}</h2>
 <div class="dates" aria-label="${ru(C.date,{day:'numeric',month:'long',year:'numeric'})}">${grid}</div>
 <p class="when">${ru(C.date,{weekday:'long'})} · ${e(C.time)} мск</p><button class="line-link" id="ics">Добавить в календарь ${sym('<path d="M12 4v16M4 12h16"/>')}</button>`);
}
function gallery(){
 const pictures=C.photos.length?`<div class="album"><div class="print"><img alt="Из нашей истории" id="picture" draggable="false" src="${e(C.photos[0])}"></div>${C.photos.length>1?`<div class="arrows"><button aria-label="Предыдущий кадр" id="prev">${arrow}</button><span id="current" aria-live="polite">01 / ${pad(C.photos.length)}</span><button aria-label="Следующий кадр" id="next">${arrow}</button></div>`:''}</div>`:'';
 return pictures||cut(C.story)?space('story',`<div class="words">${heading("Наша история")}${flat(C.story).replace('«До Луны?»\n«И обратно».','<span class="whisper">«До Луны?»\n«И обратно».</span>')}</div>${pictures}`,pictures&&cut(C.story)?'two':''):'';
}
function form(){
 return space('rsvp',`${ornament}${heading('Вы с нами?')}${C.replyBy?flat('Пожалуйста, ответьте до '+ru(C.replyBy,{day:'numeric',month:'long'})+'.'):''}
 <form id="answer"><label class="tag" for="guestName">Ваше имя и фамилия</label><input id="guestName" name="guest" autocomplete="name" maxlength="95" required pattern=".*\\S.*" placeholder="Например, Анна Орлова">
 <fieldset><legend>Получится прийти?</legend><div class="choices"><label><input type="radio" name="visit" value="Да" required>Буду</label><label><input type="radio" name="visit" value="Вдвоём">Будем вдвоём</label><label><input type="radio" name="visit" value="Нет">Не смогу</label></div></fieldset>
 <div id="plus" hidden><label class="tag" for="partner">Ваш спутник или спутница</label><input id="partner" name="partner" maxlength="90" placeholder="Имя и фамилия" pattern=".*\\S.*"></div>
 <div id="details" hidden>${C.order.includes('transfer')&&!C.hidden.includes('transfer')&&cut(C.transfer)?'<label class="check"><input type="checkbox" name="bus"> Нужен трансфер</label>':''}</div>
 <label class="tag" for="note">Что нам важно знать?</label><textarea rows="2" name="note" id="note" maxlength="480" placeholder="Пожелания по меню или пара слов для нас"></textarea>
 <button class="action" type="submit">${personal&&C.replyEmail?'Подготовить письмо':'Подтвердить ответ'} ${arrow}</button>
 <small class="note">${personal?(C.replyEmail?'Откроется почтовое приложение. Отправьте письмо в нём.':'Вы сможете скопировать ответ и отправить его паре.'):'Это демо. Ответ никуда не отправится.'}</small></form>
 <div hidden id="confirm" tabindex="-1"><h3 id="thanksMsg"></h3><p id="result"></p><div id="send"></div><button id="correct" class="line-link">Изменить ответ</button></div>`)
}
function chapters(id){
 switch(id){
 case 'hello':return space(id,`${scene(0,'Вдвоём у озера на закате')}<div class="words">${heading(e(C.heading))}${flat(C.invite)}<div class="autograph">${names()}</div></div>`,'two');
 case 'calendar':return calendar();
 case 'story':return gallery();
 case 'venue':return space(id,`${C.venuePhoto?custom(C.venuePhoto,C.place):scene(1,'Вечерние огни у воды')}<div class="words">${compass}<div class="kicker">Место встречи</div>${heading(e(C.place))}${flat(C.address)}${links(C.map,'Открыть карту')}</div>`,'two');
 case 'program':return space(id,`${heading('В этот день')}<ol class="timeline">${C.schedule.map(([time,name,desc],i)=>`<li style="--step:${i}"><time>${e(time)}</time><i>${star}</i><div><h3>${e(name)}</h3>${flat(desc)}</div></li>`).join('')}</ol>`);
 case 'style':return space(id,`<div class="words">${heading('Дресс-код')}<div class="palette">${C.colors.filter(x=>/^#[0-9a-f]{6}$/i.test(x)).map(x=>`<i style="--color:${x}" aria-label="${x}"></i>`).join('')}</div>${flat(C.dress)}</div>${C.dressPhoto?custom(C.dressPhoto,'Пример образа'):scene(2,'Гости в оттенках вечернего неба')}`,'two');
 case 'gifts':return space(id,`${scene(3,'Кольца на шёлковой ленте')}<div class="words">${heading('О подарках')}${flat(C.gifts)}${flat(C.flowers)}</div>`,'two');
 case 'transfer':return space(id,`${boat}${heading('Как добраться')}${flat(C.transfer)}`);
 case 'contact':return space(id,`${C.contactPhoto?custom(C.contactPhoto,C.contactName):ornament}<div class="kicker">Координатор</div>${heading(e(C.contactName))}${flat('Если готовите сюрприз или хотите уточнить детали, вам поможет наш координатор.')}${C.contactPhone?(personal?`<a class="line-link" href="tel:${String(C.contactPhone).replace(/[^+\d]/g,'')}">${e(C.contactPhone)} ${arrow}</a>`:flat(C.contactPhone)):''}`);
 case 'rsvp':return form();
 case 'faq':return space(id,`${half}${heading('Частые вопросы')}<div class="faqs">${C.faq.map(([q,a])=>`<details><summary>${e(q)}<i></i></summary>${flat(a)}</details>`).join('')}</div>`);
 case 'countdown':return space(id,`<h2>До свадьбы осталось</h2><div class="clock">${Array.from({length:4},()=>'<div><span>00</span><small></small></div>').join('')}</div>`);
 case 'thanks':return space(id,`${ornament}${heading('Спасибо, что были рядом')}${flat(C.thanks)}${links(C.album,'Открыть альбом')}`);
 case 'skyline':return space(id,`<div class="kicker">До Луны и обратно</div>${heading('Ваше созвездие')}${flat('У каждого из вас есть своя история с нами. Вспомните один такой момент и нарисуйте его на небе.')}<div id="skyDraw"></div>`);
 }
 return '';
}

function cover(order){
 const menu=order.map(k=>`<a href="#${k}">${sections[k]}</a>`).join('');
 const audioLabel=C.music?'Музыка':'Шум моря';
 return `<header class="hero ${C.cover?'withPhoto':''}" id="home">
 <picture class="vista"><source media="(max-aspect-ratio: 11/10)" srcset="${A.portrait}"><img fetchpriority="high" src="${A.moon}" alt="Жених и невеста в лодке под луной"></picture>
 ${C.cover?`<div class="medal"><img src="${e(C.cover)}" alt="${names()}"><i>${star}</i></div>`:''}
 <div class="twinkles" aria-hidden="true"></div>
 <div class="topbar"><button id="navBtn" aria-label="Открыть меню" aria-haspopup="dialog">${sym('<path d="M2 7h20M2 12h16M2 17h20"/>')}</button>
 <button id="sound" aria-label="${audioLabel}" aria-pressed="false"><span>${audioLabel}</span><b class="bars"><i></i><i></i><i></i><i></i><i></i></b></button></div>
 <div class="title">
 <div class="label">${C.after?'Мы поженились':'Свадебное приглашение'}</div>
 <h1 aria-label="${names()}">${[C.first,C.second].filter(cut).map(x=>`<span class="person">${e(x)}</span>`).join(`<span class="join"><i></i>и<i></i></span>`)}</h1>
 <a href="#${order[0]}" class="open"><span>${C.after?'Наш день':'Открыть приглашение'}</span><b>${arrow}</b></a></div>
 </header>
 <dialog id="nav" aria-label="Навигация по приглашению"><div class="navhead"><span>${names()}</span><button aria-label="Закрыть" id="closeNav">${sym('<path d="m5 5 14 14m0-14L5 19"/>')}</button></div>
 <nav>${menu}</nav></dialog>`
}
function fitNames(){
 const h=$('h1'); if(!h)return;h.style.setProperty('--scale',1);
 const scale=Math.min(1,...$$('.person').map(x=>.94*h.clientWidth/(x.getBoundingClientRect().width||1)));
 h.style.setProperty('--scale',scale);
}
function glitter(el,N){
 let state=312;const rand=()=>((state=state*16807%2147483647)/2147483647);
 el.innerHTML=Array.from({length:N},(_,i)=>{
 const surface=i%5===1,z=surface?2+rand()*4:i%7?rand()*3+1:6+rand()*11;
 return `<i style="left:${surface?48+rand()*46:rand()*100}%;top:${surface?84+rand()*14:rand()*94}%;--z:${z}px;--delay:-${rand()*9}s;--rate:${surface?.7+rand()*1.7:2+rand()*6}s">${z>6?star:''}</i>`;
 }).join('')+'<b class="comet"></b>';
}
let galaxy;
function makeStars(){
 if(galaxy)return;galaxy=true;
 const c=document.createElement('canvas');c.width=840;c.height=1000;let ctx=c.getContext('2d');
 for(let i=0;i<18000;i++){
  ctx.fillStyle=i%2?'#ffdeaa':'#dae5ff';ctx.globalAlpha=(i%19?0.035:0.33)*Math.random();
  ctx.beginPath();ctx.arc(Math.random()*840,Math.random()*1e3,.2+Math.random()*.95,0,Math.PI*2);ctx.fill()
 }
 $('#sky').style.backgroundImage='url('+c.toDataURL()+')';
}

function drift(){
 const over=$('.hero'),sky=$('#skyDraw'),last=$('footer'),timeline=$('.timeline');
 let lastTime=0,flight=0;
 function mote(x,y){
  const speck=document.createElement('span');
  speck.className='mote';speck.innerHTML=star;
  const r=6+Math.random()*12;
  speck.style.cssText='left:'+x+'px;top:'+y+'px;width:'+r+'px;';
  over.append(speck);
  const driftX=34*Math.random()-17;
  const ani=speck.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1)',opacity:.95,offset:.12},{transform:'translate('+driftX+'px,-43px) rotate(60deg) scale(0)',opacity:0}],{duration:860+Math.random()*580,easing:'ease-out'});
  ani.onfinish=()=>speck.remove();
 }
 over.addEventListener('pointermove',ev=>{
  if(miniMotion.matches||ev.timeStamp-lastTime<52)return;
  lastTime=ev.timeStamp;let rect=over.getBoundingClientRect();mote(ev.clientX-rect.left-5,ev.clientY-rect.top-6);
 });
 over.addEventListener('pointerdown',ev=>{
  if(miniMotion.matches)return;
  const rect=over.getBoundingClientRect();
  for(let i=0;i<14;i++){
   const t=Math.PI*2*i/14,r=Math.random()*48;
   mote(ev.clientX-rect.left-6+r*Math.cos(t),ev.clientY-rect.top+r*Math.sin(t))
  }
 });
 const lanterns=document.createElement('div');lanterns.className='air';last.append(lanterns);
 const light=(scene,burst=false)=>{
  if(miniMotion.matches||scene.childElementCount>22)return;
  const lamp=document.createElement('i');
  const side=Math.random()<.5?1:-1,z=.38+Math.random()*.92,driftX=side*(15+Math.random()*70);
  lamp.style.cssText='left:'+(50+side*(20+Math.random()*26))+'%;top:'+(burst?90:78)+'%;--size:'+Math.round(z*21)+'px';
  scene.append(lamp);
  const dist=scene.offsetHeight*.87;
  let motion=lamp.animate([{opacity:0,transform:'translate(0,0) scale(.45)'},{opacity:.96,offset:.2},{opacity:.9,transform:'translate('+(-driftX*.4)+'px,'+(-dist*.54)+'px) rotate('+(8*side)+'deg) scale(1)',offset:.58},{opacity:0,transform:'translate('+driftX*.2+'px,'+(-dist)+'px) rotate('+(-6*side)+'deg) scale(.6)'}],{duration:burst?5200+Math.random()*2400:8400+Math.random()*6100,easing:'ease-in-out',delay:burst?Math.random()*1200:0});
  motion.onfinish=()=>lamp.remove();
 };
 const rise=document.createElement('div');rise.className='air';sky.appendChild(rise);
 let flash=0;
 function release(){
  if(!sky.querySelector('.ls-save')?.disabled&&performance.now()-flash>1300){
   flash=performance.now();
   for(let i=0;i<10;i++)light(rise,true);
   last.classList.add('remembered');
   const who=cut($('#guestName')?.value).split(/\s+/)[0];
   if(!C.after&&who&&who.length<30)last.querySelector('.farewell p').textContent='До встречи, '+who+'!';
  }
 }
 sky.querySelector('.ls-example')?.addEventListener('click',()=>setTimeout(release,520));
 sky.querySelector('.ls-map')?.addEventListener('pointerup',()=>setTimeout(release,60));
 sky.querySelector('.ls-reset')?.addEventListener('click',()=>{rise.replaceChildren();if(!C.after)last.querySelector('.farewell p').textContent='До встречи под звёздами'});
 let inFrame=new IntersectionObserver(([x])=>{
   clearInterval(flight);
   if(x.isIntersecting&&!miniMotion.matches){
    for(let i=0;i<4;i++)light(lanterns);
    flight=setInterval(()=>{if(!document.hidden)light(lanterns)},960);
   }
 });
 inFrame.observe(last);
 let obs=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting){e.target.classList.add('lit');obs.unobserve(e.target)}
 },{rootMargin:'0px 0px -15% 0px'});
 if(timeline)timeline.querySelectorAll('li').forEach(li=>obs.observe(li));
 return ()=>{clearInterval(flight);inFrame.disconnect();obs.disconnect()};
}

function render(){
 cleanup();observer?.disconnect();clearInterval(timer);idx=0;
 if(sound){sound.close();sound=null}
 let order=(C.after?['thanks']:C.order.filter(k=>Object.hasOwn(sections,k)&&!C.hidden.includes(k))).concat('skyline');
 const content=order.map(k=>[k,chapters(k)]).filter(x=>x[1]);
 document.title=[C.first,C.second].filter(cut).join(' и ')+' · До Луны и обратно';
 app.innerHTML=cover(content.map(x=>x[0]))+'<main>'+content.map(x=>x[1]).join('')+'</main>'+`<footer><div class="farewell"><p>${C.after?'С любовью':'До встречи под звёздами'}</p><div>${names()}</div></div><img loading="lazy" src="${A.lanterns}" alt="Вдвоём на причале под небом, полным огней"><a href="#home" aria-label="Вернуться наверх">${arrow}</a></footer>`;
 document.body.classList.toggle('editing',studio);
 makeStars();glitter($('.twinkles'),132);
 const on=(sel,fn,type='click')=>$(sel)?.addEventListener(type,fn);
 const dlg=$('#nav');on('#navBtn',()=>dlg.showModal());on('#closeNav',()=>dlg.close());on('#nav',ev=>{if(ev.target===dlg||ev.target.closest('a'))dlg.close()});
 on('#sound',toggleSound);on('#ics',saveDate);on('#prev',()=>flip(-1));on('#next',()=>flip(1));
 let x=0;on('.print',ev=>x=ev.touches[0].clientX,'touchstart');on('.print',ev=>{let dx=ev.changedTouches[0].clientX-x;if(Math.abs(dx)>37)flip(dx<0?1:-1)},'touchend');
 on('#answer',ev=>{if(ev.target.name==='visit'){let v=ev.target.value;$('#plus').hidden=v!=='Вдвоём';$('#partner').required=v==='Вдвоём';$('#partner').disabled=v!=='Вдвоём';$('#details').hidden=v==='Нет'}},'change');
 on('#answer',answer,'submit');on('#correct',()=>{$('#answer').hidden=false;$('#confirm').hidden=true;$('#guestName').focus()});
 const clearDraw=window.mountSky?.($('#skyDraw'),C)||(()=>{}),stopDrift=drift();cleanup=()=>{clearDraw();stopDrift()};
 if($('#countdown')){tick();timer=setInterval(tick,1000)}
 if(!miniMotion.matches&&'IntersectionObserver'in window){
  observer=new IntersectionObserver(entries=>entries.forEach(t=>{
   if(t.isIntersecting){t.target.classList.add('appear');observer.unobserve(t.target)}
  }),{rootMargin:'0px 0px 70px'});
  $$('.reveal').forEach(el=>{el.classList.add('waiting');observer.observe(el)});
 }
 document.fonts.ready.then(fitNames);
}
function flip(delta){
 idx=(idx+C.photos.length+delta)%C.photos.length;
 const im=$('#picture');im.src=C.photos[idx];im.alt='Фотография '+(idx+1)+' из '+C.photos.length;
 if(!miniMotion.matches)im.animate([{opacity:.42,transform:'scale(1.035)'},{opacity:1,transform:'scale(1)'}],{duration:480,easing:'ease-out'});
 if($('#current'))$('#current').textContent=pad(idx+1)+' / '+pad(C.photos.length)
}
function tick(){
 let s=Math.max(0,Math.floor((when()-Date.now())/1000))||0,ns=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];
 const words=[['день','дня','дней'],['час','часа','часов'],['минута','минуты','минут'],['секунда','секунды','секунд']];
 $$('.clock div').forEach((el,i)=>{
 const n=ns[i],k=(n%100>=11&&n%100<=14)?2:n%10===1?0:n%10>=2&&n%10<=4?1:2;
 el.firstElementChild.textContent=pad(n);
 el.lastElementChild.textContent=words[i][k];el.classList.toggle('wide',n>999);
 })
}
function answer(ev){
 ev.preventDefault();let data=new FormData(ev.target),who=cut(data.get('guest')),visit=data.get('visit');
 const summary=[who,visit==='Вдвоём'?'Будем вдвоём, со мной '+cut(data.get('partner')):visit==='Да'?'Буду на свадьбе':'Не смогу прийти',visit!=='Нет'&&data.has('bus')?'Нужен трансфер':'',cut(data.get('note'))].filter(Boolean).join('\n');
 $('#answer').hidden=true;$('#confirm').hidden=false;$('#thanksMsg').textContent=personal?'Ваш ответ готов':'Так будет выглядеть ответ';
 $('#result').textContent=summary;const deliver=$('#send');
 if(!personal)deliver.innerHTML='<small class="note">Это демо. Ответ никуда не отправлен.</small>';
 else{
 deliver.innerHTML='<button class="action" id="copy">Скопировать ответ</button><small class="note">Осталось отправить ответ паре.</small>';
 const email=cut(C.replyEmail);
 if(/^[^\s@?&]+@[a-z\d.-]+\.[a-z]+$/i.test(email)){
 let a=document.createElement('a');a.textContent='Открыть письмо';a.className='line-link';
 a.href='mailto:'+encodeURIComponent(email).replace('%40','@')+'?subject='+encodeURIComponent('Ответ на приглашение — '+who)+'&body='+encodeURIComponent(summary);
 deliver.prepend(a);a.click();
 }
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(summary);$('#copy').textContent='Ответ скопирован'}catch{let range=new Range();range.selectNodeContents($('#result'));let sel=getSelection();sel.removeAllRanges();sel.addRange(range);$('#copy').textContent='Скопируйте выделенный текст'}};
 }
 $('#confirm').focus();
}
function saveFile(filename,body,type){
 const url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function calendarLine(line){
 let count=0,s='';
 for(const c of line){let bytes=new TextEncoder().encode(c).length;if(count+bytes>74){s+='\r\n ';count=1}s+=c;count+=bytes}
 return s;
}
function saveDate(){
 const fmt=d=>d.toISOString().replaceAll(/[-:]/g,'').split('.')[0]+'Z',clean=x=>x.replace(/([\\,;])/g,'\\$1').replace(/\r?\n/g,'\\n');
 const evt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Luna//Wedding//RU','BEGIN:VEVENT','UID:'+fmt(when())+'-'+encodeURIComponent(C.first+C.second)+'@luna.local','DTSTAMP:'+fmt(new Date()),'DTSTART:'+fmt(when()),'DURATION:PT7H','SUMMARY:'+clean('Свадьба · '+[C.first,C.second].filter(cut).join(' и ')),...(!C.hidden.includes('venue')?['LOCATION:'+clean([C.place,C.address].filter(cut).join(', '))]:[]),'END:VEVENT','END:VCALENDAR',''];
 saveFile('Svadba.ics',evt.map(calendarLine).join('\r\n'),'text/calendar;charset=utf-8');
}
function surf(){
 const ac=new (window.AudioContext||window.webkitAudioContext)(),volume=ac.createGain();
 volume.gain.value=0;volume.connect(ac.destination);
 // Two decorrelated bands of wind and surf, with independent wave envelopes.
 for(let i=0;i<2;i++){
  const n=ac.sampleRate*(i?13:17),buf=ac.createBuffer(2,n,ac.sampleRate);
  for(let ch=0;ch<2;ch++){
   let x=buf.getChannelData(ch); for(let j=0;j<n;j++){
    const t=j/ac.sampleRate,f=Math.sin(t*Math.PI*4/(i?13:17)+i*2.7+.05*ch)*.5+.5;
    x[j]=(Math.random()*2-1)*(.18+.82*f*f);
   }
  }
  let src=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=i?1300:360;filter.Q.value=-3;src.buffer=buf;src.loop=true;
  const gain=ac.createGain();gain.gain.value=i?.26:1;src.connect(filter).connect(gain).connect(volume);src.start()
 }
 return {play:async()=>{await ac.resume();volume.gain.setTargetAtTime(.42,ac.currentTime,.45)},pause:()=>{volume.gain.setTargetAtTime(0,ac.currentTime,.12)},close:()=>ac.close()}
}
async function toggleSound(){
 const btn=$('#sound'),play=btn.getAttribute('aria-pressed')!=='true';
 try{
 if(!sound){
  if(C.music){let a=new Audio(C.music);a.loop=true;a.volume=.55;sound={play:()=>a.play(),pause:()=>a.pause(),close:()=>a.pause()}}
  else sound=surf()
 }
 if(play)await sound.play();else sound.pause();
 btn.setAttribute('aria-pressed',String(play));
 }catch{btn.querySelector('span').textContent='Звук недоступен'}
}
function exportPage(){
 let doc=document.documentElement.cloneNode(true);
 doc.querySelectorAll('#studio,#studio-code,luna-studio').forEach(el=>el.remove());
 doc.querySelector('#app').replaceChildren();doc.querySelector('#sky').removeAttribute('style');
 doc.querySelector('body').removeAttribute('class');
 const clean={...C,personalized:true};
 const visible=k=>!C.after&&C.order.includes(k)&&!C.hidden.includes(k);
 const fields={hello:['heading','invite'],story:['story','photos'],venue:['venuePhoto','address','map','place'],transfer:['transfer'],contact:['contactName','contactPhone','contactPhoto'],style:['colors','dressPhoto','dress'],gifts:['gifts','flowers'],faq:['faq'],program:['schedule'],rsvp:['replyBy','replyEmail']};
 for(const [section,keys] of Object.entries(fields))if(!visible(section))for(const k of keys)clean[k]=Array.isArray(C[k])?[]:'';
 if(!C.after){clean.album='';clean.thanks=''}
 if(!visible('countdown')&&!visible('calendar')){clean.date='';clean.time=''}
 
 doc.querySelector('#data').textContent=JSON.stringify(clean).replaceAll('<','\\u003c');
 const {photos,...other}=A;doc.querySelector('#media').textContent='window.assets='+JSON.stringify(other)+';';
 saveFile('Priglashenie.html','<!DOCTYPE html>\n'+doc.outerHTML,'text/html;charset=utf-8')
}
async function start(){
 if(A.photos&&!personal){
  const ph=new Image();ph.src=A.photos;await ph.decode();
  for(let j of [1,2,0,3]){
   const c=document.createElement('canvas');let w=c.width=Math.floor(ph.width/2)-6,h=c.height=Math.floor(ph.height/2)-6;
   c.getContext('2d').drawImage(ph,3+(j%2)*(w+6),3+Math.floor(j/2)*(h+6),w,h,0,0,w,h);
   sample.push(c.toDataURL('image/webp',.94))
  }
 }
 C=Object.assign(window.defaults(),saved);
 if(!personal&&location.hash==='#photo')C.cover=sample[2]||'';
 if(!personal&&location.hash==='#after')C.after=true;
 if(studio)try{const d=JSON.parse(localStorage.getItem('luna-studio:'+location.pathname)); if(d&&d.order)Object.assign(C,d)}catch{}
 render();
 window.addEventListener('resize',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(fitNames)});
 if(studio)window.initStudio(C,()=>{render();try{localStorage.setItem('luna-studio:'+location.pathname,JSON.stringify(C))}catch{try{localStorage.removeItem('luna-studio:'+location.pathname)}catch{}}},exportPage);
 if(sections[location.hash.slice(1)])requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'}));
}
start();
})();

