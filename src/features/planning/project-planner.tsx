"use client";

import { useState, useSyncExternalStore } from "react";
import type { Source } from "./guest-plan";
import { GuestPreview } from "./guest-preview";
import { planLabel, type Saved, type Values } from "./plan";
import { PlanConflict, PlanExit, useSaveFeedback } from "./plan-exit";
import { ProjectFields } from "./planner";
import { readDraft } from "./planning-shelf";
import { openPlan, projectKey, savePlan } from "./project-draft";
import s from "./planning.module.css";
import k from "./planner-kit.module.css";

type Props = { project: string; source: Source; account?: Values; cloud?: { owner: string; plan: Saved } };
const idle = () => () => {};

export function ProjectPlanner(props: Props) {
  const ready = useSyncExternalStore(idle, () => true, () => false);
  return ready ? <Workspace {...props}/> : <p role="status">Открываем расчёт…</p>;
}

function Workspace({ project, source, account, cloud }: Props) {
  const { tool } = source;
  const key = projectKey(project, tool);
  const [device] = useState(() => {
    try { return openPlan(localStorage, key); } catch { return null; }
  });
  const [base, setBase] = useState(cloud?.plan ?? device);
  const [saving, setSaving] = useState(false);
  const [local] = useState(() => {
    try { return readDraft(tool); } catch { return {}; }
  });
  const [values, setValues] = useState<Values>(base?.values ?? {});
  const [undo, setUndo] = useState<Values | null>(null);
  const [conflict, setConflict] = useState<Saved | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState("");
  const { sheet: sheetRef, failed } = useSaveFeedback();
  const dirty = JSON.stringify(values) !== JSON.stringify(base?.values ?? {});

  function change(next: Values, message = "") {
    setValues(next);
    setNotice(message);
    setConfirm(false);
    setUndo(message ? values : null);
  }
  async function save() {
    if (!base || conflict || saving) return false;
    setConfirm(false);
    if (cloud) {
      setSaving(true);
      try {
        const response = await fetch("/api/planning", {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ owner: cloud.owner, project, tool, revision: base.revision, values }),
        });
        const result = await response.json();
        if (response.status === 409 && result.current) {
          setConflict(result.current);
          setNotice("");
        } else if (response.ok) {
          setBase({ values, revision: result.revision });
          setNotice("План сохранён в аккаунте");
          setUndo(null);
          return true;
        } else setNotice(result.error || "План не сохранён. Проверьте поля и попробуйте ещё раз.");
      } catch {
        setNotice("Не удалось сохранить план. Проверьте соединение и повторите.");
      } finally { setSaving(false); }
      return failed();
    }
    try {
      const saved = savePlan(localStorage, key, base, values);
      if (!saved) {
        setConflict(openPlan(localStorage, key));
        setNotice("");
        return failed();
      }
      setBase(saved);
      setNotice("Сохранено в этом браузере");
      setUndo(null);
      return true;
    } catch {
      setNotice("Не удалось сохранить. Проверьте доступ к памяти браузера.");
      return failed();
    }
  }

  const saveButton = <button className={s.action} disabled={!base || !dirty || !!conflict || saving} onClick={save}>
    {saving ? "Сохраняем…" : "Сохранить план"}
  </button>;
  return <div ref={sheetRef} className={s.sheet} data-tool={tool} inert={saving} aria-busy={saving}>
    <PlanExit dirty={dirty} saving={saving} conflict={!!conflict} save={base ? save : undefined}/>
    <div className={s.sync}>
      <span>{cloud ? "План сохранится в вашем аккаунте отдельно от других расчётов." : base ? "План этого приглашения сохраняется только в этом браузере." :
        "Черновик недоступен. Изменения не сохранятся, скопируйте результат."}</span>
    </div>
    {cloud && !base?.revision && !dirty && device && Object.keys(device.values).length > 0 &&
      <div className={s.prompt}>
        <p>Перед входом вы сохранили на этом устройстве план этой свадьбы.</p>
        <button onClick={() => change(device.values, "Проверьте план и сохраните его в аккаунте.")}>Открыть черновик свадьбы</button>
      </div>}
    {!Object.keys(values).length && !dirty && (account && Object.keys(account).length > 0 || Object.keys(local).length > 0) &&
      <div className={s.prompt}>
        <p>Можно взять за основу копию общего расчёта. Оригинал останется на месте.</p>
        {account && Object.keys(account).length > 0 && <button onClick={() => change(account, "Открыта копия расчёта из аккаунта.")}>
          Из аккаунта · {planLabel(tool, account)}
        </button>}
        {Object.keys(local).length > 0 && <button onClick={() => change(local, "Открыта копия черновика.")}>
          С устройства · {planLabel(tool, local)}
        </button>}
      </div>}
    <fieldset disabled={!!conflict}>
      <GuestPreview source={source} values={values} apply={next => change(next, "Ответы применены. Проверьте расчёт и сохраните план.")}/>
    </fieldset>
    {conflict && <PlanConflict tool={tool} source={source} values={values} saved={conflict.values}>
      <button onClick={() => { setBase(conflict); change(conflict.values); setConflict(null); }}>Открыть сохранённую</button>
      <button onClick={() => { setBase(conflict); setConflict(null); }}>Оставить мою и проверить</button>
    </PlanConflict>}
    <div className={s.sync}>
      <span role="status" tabIndex={-1} data-save-feedback={!conflict || undefined}>{notice || (dirty ? "Есть несохранённые изменения" : base?.revision ? "Открыт сохранённый план" : "Все поля можно изменить вручную")}</span>
      {undo && !conflict && <button className={k.control} onClick={() => change(undo)}>Отменить перенос</button>}
      {dirty && base && saveButton}
    </div>
    <fieldset disabled={!!conflict}>
      <ProjectFields source={source} values={values} update={patch => change({ ...values, ...patch })}/>
    </fieldset>
    <div className={s.storage}>
      {base && dirty && saveButton}
      {confirm ? <div>
        <button disabled={!!conflict} onClick={() => change({}, "План очищен. Для сброса сохраните изменения.")}>Очистить этот план</button>
        <button onClick={() => setConfirm(false)}>Отмена</button>
      </div> : <button disabled={!!conflict || !Object.keys(values).length} onClick={() => setConfirm(true)}>Сбросить</button>}
    </div>
  </div>;
}
