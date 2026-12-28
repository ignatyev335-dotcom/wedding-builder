"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Bell, Check, Send } from "lucide-react";
import type { telegramStatus } from "../server/telegram";
import s from "./workspace.module.css";

type Status = Awaited<ReturnType<typeof telegramStatus>>;
type Action = "notifications" | "check" | "connect" | "pause" | "resume" | "link" | "unlink" | "test" | "enableCouples" | "disableCouples";
type Notice = {text:string; error?:boolean; personal:boolean; couples?:boolean};

function delivery(result: Status["latest"]) {
  if (!result) return "Отправок ещё не было";
  return <>{result.ok ? "Принято Telegram" : "Не отправлено"}<br/>
    {new Date(result.at).toLocaleString("ru-RU",{timeZone:"Europe/Moscow"})} МСК</>;
}

export function TelegramPanel({ initial }: { initial: Status }) {
  const [state, update] = useState(initial);
  const [pending, setPending] = useState<Action>();
  const [notice, show] = useState<Notice>();
  const [link, setLink] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function refreshHistory() {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/admin/telegram", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const { state: current } = await response.json() as { state: Status };
        update(previous => ({ ...previous, samples: current.samples }));
      } catch { /* Keep the last timestamp visible while offline. */ }
    }
    const poll = setInterval(refreshHistory, 60_000);
    document.addEventListener("visibilitychange", refreshHistory);
    return () => {
      controller.abort();
      clearInterval(poll);
      document.removeEventListener("visibilitychange", refreshHistory);
    };
  }, []);

  useEffect(() => {
    if (!link) return;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/admin/telegram",{cache:"no-store",signal:controller.signal});
        if (!response.ok) return;
        const {state:current} = await response.json() as {state:Status};
        if (!controller.signal.aborted && current.adminConnected) {
          update(current);
          setLink("");
          show({text:"Чат подключён. Можно проверить доставку.",personal:true});
        }
      } catch { /* Retry after returning from Telegram. */ }
    }
    const poll = setInterval(refresh,5000);
    const expiry = setTimeout(()=>{
      setLink("");
      show({text:"Срок ссылки истёк. Обновите страницу, чтобы проверить подключение.",personal:true});
    },600000);
    window.addEventListener("focus",refresh);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{
      controller.abort();
      clearInterval(poll);
      clearTimeout(expiry);
      window.removeEventListener("focus",refresh);
      document.removeEventListener("visibilitychange",refresh);
    };
  },[link]);

  async function run(action: Action, token?:string, muted?:string[]) {
    if (pending || (action === "pause" && !confirm("Приостановить отправку для всех пар и администратора?")) ||
      (action === "unlink" && state.adminConnected && !confirm("Отключить служебный чат? Пары продолжат получать уведомления."))) return;
    const couples = action === "enableCouples" || action === "disableCouples";
    if (couples && !confirm(action === "enableCouples"
      ? "Открыть подключение для пар и возобновить доставку ранее подключённым? Telegram получит идентификатор чата и текст уведомления."
      : "Остановить уведомления для пар и отменить все незавершённые подключения?")) return;
    const personal = ["link","unlink","test","notifications"].includes(action);
    setPending(action);
    show(undefined);
    try {
      const response = await fetch("/api/admin/telegram", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ action, token, muted }),
      });
      const result = await response.json();
      if (!response.ok) return show({ text: result.error, error:true, personal, couples });
      if (action === "link") {
        setLink(result.botUrl);
        return;
      }
      if (action === "unlink" || action === "pause") setLink("");
      update(result.state);
      show({ text:result.message, personal, couples });
    } catch { show({text:"Не удалось связаться с сайтом. Обновите страницу.",error:true,personal,couples}); }
    finally { setPending(undefined); }
  }

  const feedback = notice && <p role={notice.error ? "alert" : "status"}>{notice.text}</p>;
  const active = state.configured && !state.paused;
  const last = state.samples.at(-1);
  return <section className={s.botLayout}>
    <section className={s.paper}>
      <h2><Activity size={19} aria-hidden/> Состояние бота</h2>
      <dl>
        <div><dt>Подключение</dt><dd>{!state.configured ? "Не настроено" : state.paused ? "На паузе" : "@" + state.name}</dd></div>
        <div><dt>Связь с Telegram</dt><dd>{last ? <>{last.ok ? "Есть ответ" : "Нет ответа"}<br/>
          {new Date(last.at).toLocaleString("ru-RU", {timeZone:"Europe/Moscow"})} МСК</> : "Нет замеров"}</dd></div>
        {last && <div><dt>За последние сутки</dt><dd>{state.samples.filter(item => item.ok).length} из {state.samples.length} проверок успешны</dd></div>}
      </dl>
      {last && <details className={s.botSettings}>
        <summary>За сутки · сбоев {state.samples.filter(v=>!v.ok).length}</summary>
        <div className={s.samples} aria-hidden>{state.samples.map(v=><i data-ok={v.ok} key={v.at}/>)}</div>
        <p>Синим отмечены успешные проверки, охрой — сбои. Слева более ранние замеры.</p>
        <dl>{state.samples.filter(v=>!v.ok).slice(-8).reverse().map(v=><div key={v.at}><dt>Нет ответа</dt>
          <dd>{new Date(v.at).toLocaleString("ru-RU",{timeZone:"Europe/Moscow"})} МСК</dd></div>)}</dl>
      </details>}
      <p>Сервер проверяет доступность Telegram каждые пять минут. Доставку в личный чат проверяйте тестовым сообщением.</p>
      <div className={s.screenTabs}>
        <button disabled={!!pending} onClick={()=>run("check")}>{pending === "check" ? "Проверяем…" : "Проверить связь"}</button>
        {state.configured && <button disabled={!!pending} onClick={()=>run(state.paused ? "resume" : "pause")}>
          {state.paused ? "Возобновить" : "Приостановить для всех"}
        </button>}
      </div>
      {!notice?.personal && !notice?.couples && feedback}
      <details className={s.botSettings} open={!state.configured}>
        <summary>{state.configured ? "Обновить токен" : "Подключить бота"}</summary>
        {!state.configured && <p>Проверьте связь, затем откройте <a href="https://t.me/BotFather" target="_blank" rel="noreferrer">BotFather <ArrowUpRight size={14} aria-hidden/></a>.
          Отправьте <code>/newbot</code>, задайте имя и адрес отдельного бота. Вставьте токен только здесь.</p>}
        <form className={s.loginForm} onSubmit={event => {
          event.preventDefault();
          const form = event.currentTarget;
          const token = String(new FormData(form).get("token") || "").trim();
          form.reset();
          void run("connect", token);
        }}>
          <label>{state.configured ? "Новый токен этого же бота" : "Токен от BotFather"}
            <input type="password" autoComplete="new-password" spellCheck={false} required name="token" maxLength={120} disabled={!!pending}/>
          </label>
          <button disabled={!!pending} type="submit">{pending === "connect" ? "Подключаем…" : state.configured ? "Обновить токен и включить" : "Подключить бота"}</button>
        </form>
      </details>
    </section>
    <div className={s.botColumn}>
      <section className={s.paper}>
        <h2><Bell size={19} aria-hidden/> Служебный чат</h2>
        <p>Только для вас: новые черновики, публикации, обращения в поддержку и сбои доставки. Без имён, адресов и текста обращений.</p>
        <dl>
          <div><dt>Статус</dt><dd>{state.adminConnected ? <><Check size={16} aria-hidden/> Подключён</> : link ? "Ждём запуска" : "Не подключён"}</dd></div>
          {state.adminConnected && <div><dt>Последняя отправка</dt><dd>{delivery(state.service)}</dd></div>}
        </dl>
        {!active && <p>{state.paused ? "Отправка приостановлена для всех." : "Сначала подключите бота."}</p>}
        {active && link && <p>Откройте ссылку и нажмите «Запустить». Ссылка действует 10 минут. Не пересылайте её.</p>}
        <div className={s.screenTabs}>
          {active && !state.adminConnected && (link
            ? <a className={s.botOpen} href={link} target="_blank" rel="noreferrer">Открыть Telegram <ArrowUpRight size={16} aria-hidden/></a>
            : <button disabled={!!pending} onClick={()=>run("link")}>Подключить мой чат</button>)}
          {active && state.adminConnected && <button disabled={!!pending} onClick={()=>run("test")}>{pending === "test" ? "Отправляем…" : "Тестовое сообщение"}</button>}
          {(state.adminConnected || link) && <button disabled={!!pending} onClick={()=>run("unlink")}>{link ? "Отменить" : "Отключить чат"}</button>}
        </div>
        <details className={s.botSettings}>
          <summary>О чём сообщать мне</summary>
          <form key={state.muted.join(",")} onSubmit={e=>{
            e.preventDefault();
            const fields=new FormData(e.currentTarget);
            void run("notifications",undefined,["draft","published","support","failure"].filter(name=>!fields.has(name)));
          }}>
            {Object.entries({draft:"Новые черновики",published:"Публикации",support:"Обращения в поддержку",failure:"Сбои доставки парам"}).map(([id,title])=>
              <label key={id} className={s.option}><input name={id} type="checkbox" defaultChecked={!state.muted.includes(id)}/>{title}</label>)}
            <button disabled={!!pending} className={s.editorLink}>Сохранить выбор</button>
          </form>
        </details>
        {notice?.personal && feedback}
      </section>
      <section className={s.paper}>
        <h2><Send size={19} aria-hidden/> Уведомления для пар</h2>
        <p>В разделе «Публикация» каждая пара сможет подключить свой чат. Telegram получит идентификатор чата и сообщение о новом ответе. Имена и анкеты останутся на сайте.</p>
        <dl><div><dt>Для пар</dt><dd>{!state.couplesEnabled ? "Выключено" : !active ? "На паузе" : "Включено"}</dd></div>
          {state.couplesEnabled && <>
            <div><dt>Приглашений с уведомлениями</dt><dd>{state.sites}</dd></div>
            <div><dt>Последняя отправка паре</dt><dd>{delivery(state.latest)}</dd></div>
          </>}
        </dl>
        {state.configured && <div className={s.screenTabs}>
          <button disabled={!!pending || (!active && !state.couplesEnabled)}
            onClick={()=>run(state.couplesEnabled ? "disableCouples" : "enableCouples")}>
            {state.couplesEnabled ? "Выключить для пар" : "Включить для пар"}
          </button>
        </div>}
        {notice?.couples && feedback}
      </section>
    </div>
  </section>;
}
