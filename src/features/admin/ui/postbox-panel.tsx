"use client";

import { KeyRound, Mail } from "lucide-react";
import { useState } from "react";
import type { postboxStatus } from "@/features/notifications/server/postbox";
import s from "./workspace.module.css";

export function PostboxPanel({ initial }: { initial: Awaited<ReturnType<typeof postboxStatus>> }) {
  const [connected, setConnected] = useState(initial.connected);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function connect(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const body = JSON.stringify(Object.fromEntries(new FormData(form)));
    form.reset();
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/postbox", {
        method: "POST", headers: { "Content-Type": "application/json" }, body,
      });
      const reply = await response.json();
      if (response.ok && reply.connected) {
        setConnected(true);
        setNotice("Подключение проверено. Вход по коду включён.");
      } else setNotice(reply.error || "Не удалось подключить почту.");
    } catch {
      setNotice("Не удалось получить ответ. Обновите страницу и проверьте статус.");
    } finally { setBusy(false); }
  }

  return <div className={s.botLayout}>
    <section className={s.paper}>
      <h2><Mail size={20} aria-hidden /> Вход по коду и поддержка</h2>
      <dl>
        <div><dt>Postbox</dt><dd>{connected ? "Подключён" : "Не настроен"}</dd></div>
        <div><dt>Отправитель</dt><dd>{initial.sender}</dd></div>
        <div><dt>Попыток отправки</dt><dd>{initial.used} из {initial.limit}</dd></div>
        <div><dt>Коды входа</dt><dd>{initial.used-initial.support}</dd></div>
        <div><dt>Поддержка</dt><dd>{initial.support} из {initial.supportLimit}</dd></div>
        <div><dt>Осталось попыток</dt><dd>{Math.max(0,initial.limit-initial.used)}</dd></div>
        <div><dt>Сегодня, МСК</dt><dd>{initial.days.filter(d=>d.date===initial.today).reduce((n,d)=>n+d.login+d.support,0)}</dd></div>
      </dl>
      <progress aria-label="Расход лимита" value={initial.used} max={initial.limit}/>
      {initial.used>=initial.limit*.7 && <p role="status">Израсходовано {Math.floor(initial.used/initial.limit*100)}% лимита. Проверьте остаток до следующей отправки.</p>}
      <details className={s.botSettings}><summary>Попытки по дням</summary>
        {initial.days.length ? <dl>{initial.days.map(d=><div key={d.date}><dt>{d.date.split("-").reverse().join(".")}</dt>
          <dd>Вход · {d.login}　Поддержка · {d.support}</dd></div>)}</dl> : <p>Писем за этот период нет.</p>}
        <p>Показаны дни с попытками отправки. Подтверждение доставки от почтового сервера не подключено.</p>
      </details>
      <p>Лимит учитывает последние 30 дней и весь текущий месяц, включая неудачные попытки. Когда он исчерпан, отправка кодов останавливается.</p>
      <p>Из общего лимита до 100 писем доступны поддержке. Обращения приходят на почту владельца. Чтобы связаться с автором, нажмите «Ответить» в почте.</p>
    </section>
    <section className={s.paper}>
      <h2><KeyRound size={20} aria-hidden /> {connected ? "Замена ключа" : "Подключение Postbox"}</h2>
      <p>Нужен ключ сервисного аккаунта с областью действия <code>yc.postbox.send</code>. Сначала проверим доступ к SMTP без отправки письма.</p>
      <form className={s.loginForm} onSubmit={connect} method="post" autoComplete="off">
        <label>Идентификатор ключа
          <input required name="keyId" autoComplete="off" spellCheck={false} maxLength={64} disabled={busy}/>
        </label>
        <label>Секретный ключ
          <input required name="secret" type="password" autoComplete="new-password" maxLength={512} disabled={busy}/>
        </label>
        <button type="submit" disabled={busy}>{busy ? "Проверяем…" : connected ? "Проверить и заменить" : "Проверить и подключить"}</button>
      </form>
      {notice && <p role="status">{notice}</p>}
    </section>
  </div>;
}
