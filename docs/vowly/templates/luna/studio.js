/* Локальная студия. Единственный источник данных — объект C страницы. */
window.initStudio = function initStudio(C, refresh, download) {
  const host = document.createElement('luna-studio');
  host.id = 'studio';
  document.body.append(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      :host{position:fixed;inset:auto max(14px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) auto;z-index:2147480000;color:#142649;text-align:left;letter-spacing:normal;text-transform:none;font:14px/1.45 var(--sans,Arial),sans-serif;color-scheme:light;--text:#142649;--line:#d8d1c3;--soft:#525e70;--ivory:#fffaf0;--accent:#af7831}
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      h2,p{margin:0}
      button,summary,.upload,input,textarea{font:inherit;color:inherit}
      button,summary,.upload{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
      button,.upload{border:0;background:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:38px;min-width:36px;border-radius:12px;padding:7px 12px;font-weight:500;line-height:1.28;transition:background .16s}
      svg{flex:none}
      button:hover,summary:hover,.upload:hover{background:#e8e2d5}
      button:disabled,.upload:disabled{opacity:.34;cursor:default}
      button:focus-visible,summary:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #446ab0;outline-offset:1px}
      .main,.tabs button[aria-pressed=true]{background:var(--ink,#041333);color:var(--paper,#fff1ce)}
      .main:hover{background:#17345c}
      .launch{gap:9px;font-size:15px;box-shadow:0 10px 24px #020b2f3d;background:var(--paper,#fff1ce);padding:11px 18px;min-height:46px;border-radius:32px}
      .panel{border-radius:24px;overflow:hidden;background:var(--ivory);width:min(418px,calc(100vw - 28px));height:min(790px,calc(100vh - 32px));height:min(790px,calc(100dvh - 36px - env(safe-area-inset-bottom) - env(safe-area-inset-top)));display:flex;flex-direction:column;box-shadow:0 15px 65px #01092466,0 0 0 1px #fff3}
      header,footer,.row,.line,.tabs,.colorline,.photo{display:flex;align-items:center;gap:8px}
      header{padding:16px 14px 12px 20px}
      header>svg{color:var(--accent)}
      h2{flex:1;font:normal 26px/1.1 var(--serif,Georgia),serif}
      .tabs{margin:0 18px 4px;gap:3px;padding:4px;background:#efe9dd;border-radius:16px}
      .tabs button{flex:1;font-size:13px;font-weight:500;white-space:nowrap;min-height:36px;padding:8px}
      .inside{padding:5px 20px 20px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#c8bdae transparent;flex:1}
      footer{flex-wrap:wrap;border-top:1px solid var(--line);padding:12px 16px}
      footer .main{flex:1;min-height:46px;font-size:15px}
      .note,output{font-size:13px;color:var(--soft);display:block;margin:10px 0}
      output{width:100%;margin:1px 5px}
      output.error{color:#8f292b}
      .row{align-items:flex-start}
      .row>*{flex:1;min-width:0}
      .field{display:block;font-size:13px;font-weight:500;margin:13px 0 0}
      input,textarea{display:block;background:white;width:100%;min-width:0;margin:5px 0 0;padding:10px 11px;font-size:16px;font-weight:400;border-radius:10px;border:1px solid #d5cfc4;box-shadow:0 2px 4px #001c3d05;min-height:44px}
      textarea{line-height:1.42;resize:vertical;min-height:78px}
      input[type=color]{height:43px;padding:3px;width:48px;cursor:pointer;margin:0}
      input[type=checkbox]{width:19px;height:19px;min-height:19px;margin:0;accent-color:#132850;flex:none}
      input:invalid:not(:focus),textarea:invalid:not(:focus){border-color:#b64545}
      .sub{display:block;font:normal 22px/1.25 var(--serif,Georgia),serif;margin:20px 0 6px}
      .switch{cursor:pointer;display:flex;align-items:center;gap:10px;padding:10px 0;font-weight:500}
      .line{margin:10px 0 0;justify-content:space-between}
      .line span{flex:1}
      .icon{min-width:34px;padding:6px;min-height:36px}
      .compact{display:flex;gap:1px;align-items:center}
      details{border-bottom:1px solid var(--line)}
      summary{display:flex;align-items:center;gap:2px;list-style:none;padding:6px 0;min-height:54px;border-radius:8px}
      summary::-webkit-details-marker{display:none}
      summary>.title{flex:1;font-size:15px;line-height:1.26;font-weight:500}
      summary>svg{margin:0 5px 0 3px}
      details[open] summary>svg{transform:rotate(90deg)}
      .muted>.title,.muted>.toggle{opacity:.52}
      .section{padding:0 3px 14px}
      .hair{border-top:1px solid var(--line);margin:14px 0}
      .aside{background:#f3ecde;border-radius:14px;padding:9px 13px 13px;margin:11px 0}
      .aside .field{margin-top:7px}
      .outline,.upload{background:transparent;border:1px solid #aea89c;margin:5px 0;min-height:42px}
      .upload{width:100%;border-style:dashed}
      .danger{color:#893e28}
      .crop{width:68px;height:66px;object-fit:cover;border-radius:9px;background:#e8e1d5}
      .photo{padding:6px 0}
      .photo span{flex:1;font-size:13px}
      .colorline{flex-wrap:wrap}
      .swatch{display:flex;flex-direction:column;align-items:center}
      .swatch button{display:flex}
      .title{overflow-wrap:anywhere}
      @media(max-width:480px){
        :host([open]){inset:auto 0 0 0}
        .panel{width:100%;height:78vh;height:min(83dvh,780px);border-radius:22px 22px 0 0}
        .inside{padding-inline:16px}
        footer{padding-bottom:max(12px,env(safe-area-inset-bottom))}
        .tabs{margin-inline:14px}
        .tabs button{font-size:12px;padding-inline:5px}
        .icon{min-width:34px;min-height:40px}
        input[type=date],input[type=time]{padding-inline:4px}
      }
    </style>
    <button class="launch" type="button" aria-expanded="false" aria-controls="panel">Настроить</button>
    <section class="panel" id="panel" hidden role="dialog" aria-labelledby="name">
      <header><svg width="29" height="29" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25"><path d="M24.8 23A13 13 0 0 1 11 4a13 13 0 1 0 13.8 19Z"/><path fill="currentColor" stroke="none" d="M22 2C21 9 21 9 14 10C21 11 21 11 22 18C23 11 23 11 30 10C23 9 23 9 22 2Z"/></svg><h2 id="name">Приглашение</h2></header>
      <nav class="tabs" aria-label="Настройки"></nav>
      <div class="inside"></div>
      <footer>
        <output hidden role="status" aria-live="polite"></output>
        <button type="button" class="view">Смотреть</button>
        <button type="button" class="main">Скачать HTML</button>
      </footer>
    </section>
  `;
  const $ = sel => root.querySelector(sel);
  const area = $('.inside'), panel = $('#panel'), launch = $('.launch'), status = $('output');
  const icons = {
    edit: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
    close: 'M5 5l14 14M19 5L5 19',
    down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6',
    next: 'M9 5l7 7-7 7',
    show: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
    hide: 'M3 3l18 18M3 9l-1 3q5 8 14 6M8 6q8-3 14 6l-2 3M10 10q-2 5 4 4',
    add:'M12 5v14M5 12h14', upload:'M4 15v5h16v-5M12 16V3M7 8l5-5 5 5',
    save:'M4 15v5h16v-5M12 3v12M7 10l5 5 5-5',
    del:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7'
  };
  function icon(which, size=18) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    Object.entries({width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.6','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}).forEach(([k,v])=>svg.setAttribute(k,v));
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',icons[which]); svg.append(path);
    return svg;
  }
  function el(parent,tag,cls='',text) {
    const item = document.createElement(tag);
    if (cls) item.className=cls;
    if (text !== undefined) item.textContent=text;
    parent.append(item);
    return item;
  }
  function btn(parent,text,fn,cls='',pict) {
    const b=el(parent,'button',cls,text);
    b.type='button';
    if (pict) b.prepend(icon(pict));
    b.onclick=e=>{e.preventDefault(); e.stopPropagation(); fn();};
    return b;
  }
  function ib(parent,which,title,fn,disabled=false) {
    const b=btn(parent,'',fn,'icon '+(which==='del'?'danger':''),which);
    b.setAttribute('aria-label',title);
    b.title=title; b.disabled=disabled;
    return b;
  }
  function message(text='',error=false){
    status.hidden=!text; status.textContent=text;
    status.classList.toggle('error',error);
  }
  let pending=0, tab=0, busy=false;
  function flush() {
    clearTimeout(pending); pending=0;
    refresh();
  }
  function update(immediate=false) {
    message();
    clearTimeout(pending);
    if (immediate) flush(); else pending=setTimeout(flush,250);
  }
  function field(parent,label,key,type='text',list=C,max=260) {
    const wrap=el(parent,'label','field',label);
    const long=type==='area'||type==='story';
    const input=el(wrap,long?'textarea':'input');
    if (!long) input.type=type;
    else input.rows=type==='story'?6:3;
    input.maxLength=long?1000:max;
    input.value=list[key]??'';
    input.autocomplete='off';
    if (type==='url') input.placeholder='https://';
    if (type==='date') {input.min='1900-01-01';input.max='9999-12-31';}
    if (list===C && (key==='date'||key==='time')) input.required=true;
    input.oninput=()=>{
      if (type==='url') {
        input.setCustomValidity(!input.value || /^https?:\/\/\S+$/i.test(input.value.trim())?'':'Укажите полную ссылку с https://');
      }
      if (!input.validity.valid) {
        message('Проверьте поле «'+label+'»',true);
        return;
      }
      list[key]=input.value;
      update();
    };
    return input;
  }
  function note(parent,text){return el(parent,'p','note',text)}
  function sub(parent,text){return el(parent,'h3','sub',text)}
  function valid(){
    if (busy) return false;
    const bad=area.querySelector(':invalid');
    if (!bad) return true;
    const details=bad.closest('details');
    if (details) details.open=true;
    bad.focus(); bad.reportValidity(); return false;
  }
  function show() {
    host.setAttribute('open','');
    launch.hidden=true;
    launch.setAttribute('aria-expanded','true');
    panel.hidden=false;
    closeBtn.focus({preventScroll:true});
  }
  function close(){
    if (pending) flush();
    host.removeAttribute('open');
    panel.hidden=true;launch.hidden=false;
    launch.setAttribute('aria-expanded','false');
    launch.focus({preventScroll:true});
  }
  function preview(id){
    if (!valid()) return;
    close();
    requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}));
  }
  const closeBtn=ib($('header'),'close','Закрыть настройки',close);
  launch.prepend(icon('edit',17));
  launch.onclick=show;
  $('.view').onclick=close;
  $('.main').prepend(icon('save',17));
  $('.main').onclick=()=>{
    if (!valid()) return;
    if (!C.first.trim() && !C.second.trim()) {
      selectTab(0);area.querySelector('input').focus();message('Укажите хотя бы одно имя',true);
      return;
    }
    try {
      if (pending) flush();
      download();
      message('Скачивание запущено. В файле нет панели настроек.');
    } catch { message('Не удалось скачать файл. Попробуйте уменьшить объём фотографий.', true); }
  };
  root.addEventListener('keydown',e=>{
    if (e.key==='Escape'&&!panel.hidden) {e.preventDefault();e.stopPropagation();close();}
  });
  async function imageData(file){
    if (!/^image\/(?:jpeg|png|webp)$/i.test(file.type)) throw Error('Выберите фото в формате JPG, PNG или WebP.');
    if (file.size>25*1024*1024) throw Error('Для одного фото доступно до 25 МБ.');
    const img=new Image();
    const url=URL.createObjectURL(file);
    try {
      img.src=url; await img.decode();
      const scale=Math.min(1,1720/Math.max(img.naturalWidth,img.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const g=canvas.getContext('2d');
      g.fillStyle='#061733';g.fillRect(0,0,canvas.width,canvas.height);
      g.drawImage(img,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL('image/jpeg',.88);
      if (data.length<40) throw Error();
      return data;
    } catch { throw Error('Не удалось прочитать фотографию. Выберите другой файл.'); }
    finally {URL.revokeObjectURL(url);}
  }
  async function musicData(file){
    if (file.size>6*1024*1024 || !/\.mp3$/i.test(file.name)) throw Error('Выберите файл MP3 объёмом до 6 МБ.');
    return new Promise((resolve,reject)=>{
      const r=new FileReader();
      r.onload=()=>resolve('data:audio/mpeg;base64,'+String(r.result).split(',')[1]);
      r.onerror=()=>reject(Error('Не удалось прочитать музыку.'));
      r.readAsDataURL(file);
    });
  }
  function upload(parent,text,kind,append=false){
    const files=el(parent,'input'); files.type='file'; files.hidden=true;
    files.multiple=kind==='photos';
    files.accept=kind==='music'?'.mp3,audio/mpeg':'image/png,image/jpeg,image/webp';
    btn(parent,text,()=>{if (valid()) files.click();},'upload','upload');
    files.onchange=async()=>{
      if (!files.files?.length||busy) return;
      const selection=Array.from(files.files);
      busy=true;area.inert=true;$('.main').disabled=true;
      try{
        if (kind==='photos' && selection.length+(append?C.photos.length:0)>30) throw Error('В истории помещается до 30 фотографий.');
        const added=[];
        for (const [i,file] of selection.entries()){
          message(kind==='music'?'Добавляем музыку…':'Фото '+(i+1)+' из '+selection.length+'…');
          added.push(await (kind==='music'?musicData(file):imageData(file)));
        }
        C[kind]=kind==='photos'?(append?C.photos.concat(added):added):added[0];
        changed();
      } catch(err) {message(err.message||'Не удалось открыть файл.',true);}
      finally {files.value='';busy=false;area.inert=false;$('.main').disabled=false;}
    };
  }
  function swap(list,i,j) {
    if (!valid()||j<0||j>=list.length) return;
    [list[i],list[j]]=[list[j],list[i]];
    changed();
  }
  function controls(parent,list,i,title,min=0){
    const actions=el(parent,'div','compact');
    ib(actions,'up','Переместить выше · '+title,()=>swap(list,i,i-1),i===0);
    ib(actions,'down','Переместить ниже · '+title,()=>swap(list,i,i+1),i===list.length-1);
    ib(actions,'del','Удалить · '+title,()=>{list.splice(i,1);changed();},list.length<=min);
  }
  function imageRow(parent,src,title,i){
    const row=el(parent,'div','photo');
    const img=el(row,'img','crop'); img.alt=''; img.src=src;img.loading='lazy';
    el(row,'span','',title);
    if(i===undefined) ib(row,'del','Вернуть иллюстрацию',()=>{C.cover='';changed();});
    else controls(row,C.photos,i,title);
  }
  function general(){
    const pair=el(area,'div','row');
    field(pair,'Первое имя','first','text',C,48);
    field(pair,'Второе имя','second','text',C,48);
    const when=el(area,'div','row');
    field(when,'Дата свадьбы','date','date');
    field(when,'Начало (мск)','time','time');
    sub(area,'Обложка');
    if (C.cover) imageRow(area,C.cover,'Ваша фотография');
    upload(area,C.cover?'Заменить фотографию':'Добавить фотографию','cover');
    note(area,C.cover?'Удалите снимок, чтобы вернуть рисунок с лодкой.':'Без фотографии на обложке останется рисунок с лодкой.');
    sub(area,'Музыка');
    if (C.music) {
      const row=el(area,'div','line');el(row,'span','','Выбран ваш MP3');
      ib(row,'del','Убрать свою музыку',()=>{C.music='';changed();});
    }
    upload(area,C.music?'Заменить музыку':'Выбрать MP3 до 6 МБ','music');
    note(area,'Файлы останутся в браузере и войдут в скачанное приглашение. Используйте музыку, которой вправе делиться.');
    sub(area,'Ответы гостей');
    field(area,'Ваша почта','replyEmail','email');
    note(area,'В готовом файле гость сможет отправить ответ через свою почту. Если поле пустое, он сможет скопировать ответ для мессенджера.');
    if (typeof window.defaults==='function') {
      el(area,'div','hair');
      const reset=btn(area,'Вернуть пример',()=>{
        reset.hidden=true;
        const box=el(area,'div','aside');
        note(box,'Все изменения в студии будут заменены примером.');
        const row=el(box,'div','row');
        btn(row,'Отмена',()=>{box.remove();reset.hidden=false;});
        btn(row,'Сбросить',()=>{Object.assign(C,window.defaults());changed();area.scrollTop=0;},'danger outline');
        box.scrollIntoView({block:'nearest'});
      },'danger');
    }
  }
  function gallery(parent){
    field(parent,'Рассказ','story','story');
    sub(parent,'Фотографии');
    C.photos.forEach((url,i)=>imageRow(parent,url,'Кадр '+(i+1),i));
    if(C.photos.length){
      upload(parent,'Заменить все фото','photos');
      note(parent,'Замените кадры из примера своими или удалите их, чтобы оставить только текст.');
    }
    if (C.photos.length<30) upload(parent,'Добавить фото','photos',true);
  }
  function repeated(parent,program){
    const list=program?C.schedule:C.faq;
    const name=program?'Событие':'Вопрос';
    list.forEach((item,i)=>{
      const box=el(parent,'div','aside');
      const row=el(box,'div','line');
      const title=name+' '+(i+1);el(row,'span','',title);
      controls(row,list,i,title,1);
      if (program) {
        field(box,'Время',0,'time',item);
        field(box,'Название',1,'text',item);
        field(box,'Подробности',2,'area',item);
      } else {
        field(box,'Вопрос',0,'text',item);
        field(box,'Ответ',1,'area',item);
      }
    });
    btn(parent,program?'Добавить событие':'Добавить вопрос',()=>{
      if(!valid()) return;
      list.push(program?['18:00','','']:['','']);changed();
      const cards=area.querySelectorAll('details[data-key="'+(program?'program':'faq')+'"] .aside');
      cards[cards.length-1]?.querySelector('input[type=text]')?.focus();
    },'outline','add');
  }
  function singleImage(parent,key,title){
    sub(parent,title);
    if(C[key]){
      const row=el(parent,'div','photo');
      const img=el(row,'img','crop');img.alt='';img.src=C[key];
      el(row,'span','','Ваша фотография');
      ib(row,'del','Удалить фотографию',()=>{C[key]='';changed();});
    }
    upload(parent,C[key]?'Заменить фото':'Добавить фото',key);
  }
  function palette(parent){
    field(parent,'О нарядах','dress','area');
    sub(parent,'Цвета');
    const row=el(parent,'div','colorline');
    C.colors.forEach((color,i)=>{
      const wrap=el(row,'div','swatch');
      const inp=el(wrap,'input'); inp.type='color';inp.value=color;
      inp.setAttribute('aria-label','Оттенок '+(i+1));
      inp.oninput=()=>{C.colors[i]=inp.value;update();};
      ib(wrap,'close','Убрать оттенок '+(i+1),()=>{C.colors.splice(i,1);changed();},C.colors.length<=1);
    });
    if(C.colors.length<8)btn(parent,'Добавить оттенок',()=>{C.colors.push('#e4bd8c');changed();},'outline','add');
    singleImage(parent,'dressPhoto','Пример образа');
  }
  const sections={
    hello:['Обращение',p=>{field(p,'Заголовок','heading');field(p,'Приглашение','invite','story');}],
    calendar:['Календарь',p=>{field(p,'Дата свадьбы','date','date');}],
    story:['Наша история',gallery],
    program:['Программа',p=>repeated(p,true)],
    venue:['Место',p=>{field(p,'Название','place');field(p,'Адрес','address','area');field(p,'Ссылка на карту','map','url',C,2048);singleImage(p,'venuePhoto','Фото площадки');}],
    transfer:['Трансфер',p=>field(p,'Место сбора и время','transfer','area')],
    style:['Дресс-код',palette],
    gifts:['Пожелания',p=>{field(p,'Подарки','gifts','area');field(p,'Цветы','flowers','area');}],
    contact:['Координатор',p=>{field(p,'Имя','contactName');field(p,'Телефон','contactPhone','tel');singleImage(p,'contactPhoto','Портрет координатора');}],
    faq:['Вопросы',p=>repeated(p,false)],
    rsvp:['Анкета',p=>{field(p,'Ждём ответ до','replyBy','date');field(p,'Ваша почта','replyEmail','email');}],
    countdown:['Обратный отсчёт',p=>{field(p,'Время начала','time','time');note(p,'Расчёт ведётся до даты свадьбы на вкладке «Главное».');}]
  };
  function chapters(opened){
    note(area,C.after?'Сейчас видна страница после свадьбы. Верните обычное приглашение на последней вкладке.':'Откройте название для правки. Значок глаза скрывает раздел, стрелки меняют порядок.');
    C.order.forEach((key,i)=>{
      const section=sections[key];if (!section) return;
      const hidden=C.hidden.includes(key);
      const d=el(area,'details');d.dataset.key=key;
      const summary=el(d,'summary',hidden?'muted':'');
      summary.append(icon('next',14));
      el(summary,'span','title',section[0]);
      const value=el(d,'div','section');
      function fill() {
        if (value.childElementCount) return;
        section[1](value);
        if (!hidden&&!C.after) btn(value,'Показать раздел',()=>preview(key),'outline');
      }
      d.ontoggle=()=>{if(d.open) fill();};
      if(opened.includes(key)){d.open=true;fill();}
      ib(summary,hidden?'hide':'show',(hidden?'Показать':'Скрыть')+' · '+section[0],()=>{
        if(!valid()) return;
        if(hidden) C.hidden.splice(C.hidden.indexOf(key),1);else C.hidden.push(key);
        changed();
      }).classList.add('toggle');
      ib(summary,'up','Переместить выше · '+section[0],()=>swap(C.order,i,i-1),i===0);
      ib(summary,'down','Переместить ниже · '+section[0],()=>swap(C.order,i,i+1),i===C.order.length-1);
    });
  }
  function after(){
    const toggle=el(area,'label','switch');
    const on=el(toggle,'input');on.type='checkbox';on.checked=!!C.after;
    el(toggle,'span','','Показывать благодарность вместо приглашения');
    on.onchange=()=>{C.after=on.checked;update(true);};
    note(area,'На странице останутся обложка, слова благодарности, ссылка на альбом и созвездие. Настройки остальных разделов сохранятся.');
    field(area,'Слова благодарности','thanks','story');
    field(area,'Ссылка на фотографии','album','url',C,2048);
  }
  const tabs=['Главное','Разделы','После свадьбы'].map((name,i)=>btn($('.tabs'),name,()=>selectTab(i)));
  function selectTab(i){
    if (!valid()) return;
    if (pending) flush();
    message();tab=i;render();area.scrollTop=0;
  }
  function render(opened=[]){
    area.replaceChildren();
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
    [general,chapters,after][tab](opened);
  }
  function changed(){
    const top=area.scrollTop;
    const opened=Array.from(area.querySelectorAll('details[open]'),el=>el.dataset.key);
    update(true);
    render(opened);area.scrollTop=top;
  }
  render();
};
