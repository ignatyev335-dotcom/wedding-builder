"use client";

import { ArrowDown, Check, Plus, X } from "lucide-react";

import type { crewPlan, CrewPlanScope } from "./crew-plan";
import { crewStatusLabels, type CrewStatus } from "./crew-workspace-types";
import s from "./crew-workspace.module.css";

type Props = {
  plan: ReturnType<typeof crewPlan>;
  total: number;
  scope: CrewPlanScope;
  memberName?: string;
  nextAssignee?: string;
  mine: number;
  personal: boolean;
  status: "all" | CrewStatus;
  select: (scope: CrewPlanScope) => void;
  setStatus: (status: "all" | CrewStatus) => void;
  jump: () => void;
  create?: () => void;
  createDisabled: boolean;
};

export function CrewPlanTools({ plan, total, scope, memberName, nextAssignee, mine, personal, status, select, setStatus, jump, create, createDisabled }: Props) {
  const { next, count, done, needsOwner } = plan;
  const queue = scope === "unassigned";
  const complete = count > 0 && done === count;
  return <>
    <h2 className={s.srOnly} id="crew-plan-title">Рабочий тайминг</h2>
    {plan.visible.length > 0 && <div className={s.runSheet}>
      {next ? <button type="button" className={s.nextTask} data-crew-jump="" onClick={jump}>
        <strong className={s.nextTime}>{next.time || "—"}</strong>
        <span>
          <small>{queue ? "Нужен ответственный" : scope === "mine" ? "Ваша следующая задача" : "Дальше по плану"}
            {scope !== "mine" && nextAssignee && <> · {nextAssignee}</>}
          </small>
          <span>{next.description.trim() || "Задача без описания"}</span>
        </span>
        <ArrowDown size={18} aria-hidden="true" />
      </button> : <div className={s.noNext}>
        {complete && <Check size={19} aria-hidden="true" />}
        {complete ? "Все задачи выполнены" : "Показаны выполненные задачи"}
      </div>}
      {!queue && count > 0 && <div className={s.progress}>
        <div><span>{scope === "all" ? "Готово по плану" : scope === "mine" ? "Мои задачи" : "Готово у участника"}</span>
          <strong>{done} из {count}</strong>
        </div>
        <progress value={done} max={count} aria-label="Выполнено задач" />
      </div>}
    </div>}

    <div className={s.filters}>
      {total > 0 && <>
        <div className={s.scope} role="group" aria-label="Ответственные">
          <button type="button" aria-label="Все задачи" aria-pressed={scope === "all"}
            onClick={() => select("all")}>Все <span>{total}</span></button>
          {personal && <button type="button" aria-label="Мои задачи" aria-pressed={scope === "mine"}
            onClick={() => select("mine")}>Мои <span>{mine}</span></button>}
          {create && (needsOwner > 0 || queue) && <button type="button" data-crew-unassigned=""
            aria-label="Без ответственного" aria-pressed={queue} onClick={() => select(queue ? "all" : "unassigned")}>
            Без ответственного <span>{needsOwner}</span>
          </button>}
          {typeof scope === "object" && <button type="button" data-crew-person-filter="" className={s.personFilter}
            aria-label="Сбросить фильтр по участнику" aria-pressed="true" onClick={() => select("all")}>
            {memberName || "Бывший участник"} <X size={15} aria-hidden="true" />
          </button>}
        </div>
        {!queue && <label className={s.statusFilter}>
          <select value={status} aria-label="Фильтр по статусу" onChange={event => setStatus(event.currentTarget.value as typeof status)}>
            <option value="all">Все статусы</option>
            {Object.entries(crewStatusLabels).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
          </select>
        </label>}
      </>}
      {create && <button type="button" className={s.primary} data-crew-new-task="" disabled={createDisabled} onClick={create}>
        <Plus size={18} aria-hidden="true" /> Новая задача
      </button>}
    </div>
  </>;
}
