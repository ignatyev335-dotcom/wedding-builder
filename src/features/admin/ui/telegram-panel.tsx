"use client";

import { useState } from "react";
import { Activity, ArrowUpRight, Send } from "lucide-react";
import type { telegramStatus } from "../server/telegram";
import s from "./workspace.module.css";

type Status = Awaited<ReturnType<typeof telegramStatus>>;
type Action = "check" | "connect" | "pause" | "resume";
export function TelegramPanel({ initial }: { initial: Status }) {
  const [state, update] = useState(initial);
  const [pending, setPending] = useState<Action>();
  const [notice, show] = useState<{text:string; error?:boolean}>();
  async function run(action: Action, token?:string) {
    if (pending || (action === "pause" && !confirm("Приостановить уведомления о новых ответах для всех пар?"))) return;
    setPending(action);
    show(undefined);
    try {
      const response = await fetch("/api/admin/telegram", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ action, token }),
      });
      const result = await response.json();
      if (!response.ok) return show({ text: result.error, error:true });
      update(result.state);
      show({ text:result.message });
    } catch { show({text:"Не удалось связаться с сайтом. Обновите страницу.",error:true}); }
    finally { setPending(undefined); }
  }
  return <section className={s.botLayout}>
    <div className={s.paper}>
      <h2><Activity size={19} aria-hidden/> Состояние бота</h2>
      <dl>
        <div><dt>Настройка</dt><dd>{!state.configured ? "Не подключён" : state.paused ? "На паузе" : "@" + state.name}</dd></div>
        <div><dt>Приглашений с уведомлениями</dt><dd>{state.sites}</dd></div>
        <div><dt>Последняя отправка</dt><dd>{state.latest ? <>
          {state.latest.ok ? "Принято Telegram" : "Не отправлено"}<br/>
          {new Date(state.latest.at).toLocaleString("ru-RU",{timeZone:"Europe/Moscow"})} МСК</> : "Отправок ещё не было"}</dd></div>
      </dl>
      <div className={s.screenTabs}>
        {state.configured && <button disabled={!!pending} onClick={()=>run("check")}>{pending === "check" ? "Проверяем…" : "Проверить связь"}</button>}
        {state.configured && <button disabled={!!pending} onClick={()=>run(state.paused ? "resume" : "pause")}>
          {state.paused ? "Возобновить" : "Приостановить"}
        </button>}
      </div>
      {notice && <p role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    </div>
    <div className={s.paper}>
      <h2><Send size={19} aria-hidden/> {state.configured ? "Настройки подключения" : "Подключить бота"}</h2>
      {!state.configured && <p>Откройте <a href="https://t.me/BotFather" target="_blank" rel="noreferrer">BotFather <ArrowUpRight size={14} aria-hidden/></a>,
        отправьте <code>/newbot</code> и задайте имя и адрес отдельного бота. Вставьте полученный токен ниже.</p>}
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
        <button disabled={!!pending} type="submit">{pending === "connect" ? "Подключаем…" : state.configured ? "Обновить токен и включить" : "Подключить"}</button>
      </form>
      <p>После подключения пара открывает «Публикация → Уведомления» и нажимает «Запустить» в Telegram. Бот сообщает только о факте ответа. Имена и анкеты остаются на сайте.</p>
    </div>
  </section>;
}
