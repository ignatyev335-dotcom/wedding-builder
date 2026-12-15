"use client";

import { ExternalLink, LockKeyhole, Plus, Trash2 } from "lucide-react";
import { useId, useRef } from "react";

import { flushPendingEdits, openSavedView } from "@/features/constructor/lib/persist-site-extras";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";
import s from "./crew-editor.module.css";

const timingLimit = 60;

/** Private owner workspace. Shares the same saved timings and publisher as the crew page. */
export function CrewEditor() {
  const title = useId();
  const panel = useRef<HTMLDivElement>(null);
  const items = useWeddingStore(state => state.crewTimings);
  const siteId = useWeddingStore(state => state.siteId);
  const published = useWeddingStore(state => state.status === "PUBLISHED");
  const add = useWeddingStore(state => state.addCrewTiming);
  const update = useWeddingStore(state => state.updateCrewTiming);
  const remove = useWeddingStore(state => state.removeCrewTiming);
  const crewHref = siteId && siteId !== "quiz-draft" ? "/wedding/" + encodeURIComponent(siteId) + "/crew" : null;

  return <div ref={panel} className={s.crew} data-guest-crew-editor>
    <div className={s.intro}>
      <div>
        <p className={s.private}><LockKeyhole size={15} aria-hidden/> Только для команды</p>
        <h2 id={title}>План для команды</h2>
        <p>Рабочий тайминг для организатора и подрядчиков. Он не показывается в приглашении для гостей.</p>
      </div>
      {crewHref && <a className={s.preview} target="_blank" rel="noopener noreferrer"
        href={crewHref}
        onClick={event => {
          event.preventDefault();
          void openSavedView(event.currentTarget.href);
        }}>
        Открыть план команды <ExternalLink size={16} aria-hidden/>
      </a>}
    </div>
    <p className={s.shareNote}>{!crewHref ? "Ссылка на план появится после сохранения проекта."
      : published ? "По своей ссылке команда увидит опубликованную версию. После изменений опубликуйте проект ещё раз."
      : "Отдельная ссылка для команды появится после публикации."}</p>
    <section className={s.sheet} aria-labelledby={title}>
      {items.length > 0 ? <ol className={s.rows} role="list">
        {items.map((item, index) => <li className={s.row} key={item.id} data-crew-editor-row>
          <span className={s.index} aria-hidden>{String(index + 1).padStart(2, "0")}</span>
          <label className={s.time}><span>Время</span>
            <input type="time" value={item.time} aria-label="Время"
              onChange={event => update(item.id, "time", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <label className={s.task}><span>Задача</span>
            <input value={item.description} aria-label="Описание задачи" placeholder="Например, монтаж декора"
              maxLength={500} onChange={event => update(item.id, "description", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <label className={s.contact}><span>Ответственный или контакт</span>
            <input value={item.contactPerson} aria-label="Контактное лицо" placeholder="Имя или телефон"
              maxLength={200} onChange={event => update(item.id, "contactPerson", event.currentTarget.value)} onBlur={flushPendingEdits}/>
          </label>
          <button type="button" className={s.remove} aria-label={`Удалить пункт ${index + 1}`}
            onClick={() => remove(item.id)}><Trash2 size={17} aria-hidden/></button>
        </li>)}
      </ol> : <div className={s.empty}>
        <h3>Тайминг пока пуст</h3>
        <p>Добавьте первую задачу: например, во сколько декораторы начинают монтаж и кто их встречает.</p>
      </div>}
      <div className={s.actions}>
        <button type="button" className={s.add} disabled={items.length >= timingLimit} onClick={() => {
          add();
          requestAnimationFrame(() => panel.current?.querySelector<HTMLInputElement>(
            '[data-crew-editor-row]:last-child input[aria-label="Описание задачи"]',
          )?.focus());
        }}>
          <Plus size={18} aria-hidden/> Добавить пункт тайминга
        </button>
        {items.length >= timingLimit && <span>Не больше {timingLimit} пунктов.</span>}
      </div>
    </section>
  </div>;
}
