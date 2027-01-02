"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Source } from "./guest-plan";
import type { Tool, Values } from "./plan";
import { planChanges } from "./plan-changes";
import s from "./planning.module.css";

type Props = {
  dirty: boolean;
  saving?: boolean;
  conflict?: boolean;
  save?: () => Promise<boolean>;
};

export function PlanExit({ dirty, saving, conflict, save }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const target = useRef<HTMLAnchorElement | null>(null);
  const leaving = useRef(false);

  useEffect(() => {
    const modal = dialog.current;
    const page = modal?.closest<HTMLElement>("." + s.page);
    if (!modal || !page || (!dirty && !saving)) return;

    function warn(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    function resume() { leaving.current = false; }

    // A client-side link can unmount the form without a beforeunload event.
    const follow = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self") ||
          link.origin !== location.origin || (link.pathname === location.pathname && link.search === location.search)) return;
      event.preventDefault();
      if (saving || modal.open) return;
      target.current = link;
      modal.showModal();
    };
    page.addEventListener("click", follow, true);
    window.addEventListener("beforeunload", warn);
    window.addEventListener("pageshow", resume);
    return () => {
      page.removeEventListener("click", follow, true);
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("pageshow", resume);
    };
  }, [dirty, saving]);

  function stay() {
    const link = target.current;
    target.current = null;
    dialog.current?.close();
    if (!link) return;
    if (link.getClientRects().length) link.focus({ preventScroll: true });
    else link.closest("header")?.querySelector<HTMLButtonElement>("button[aria-controls]")?.focus({ preventScroll: true });
  }

  async function leave(saveFirst: boolean) {
    const link = target.current;
    if (saving || leaving.current || !link) return;
    if (saveFirst && (!save || !(await save()))) {
      target.current = null;
      dialog.current?.close();
      return;
    }
    leaving.current = true;
    dialog.current?.close();
    window.location.assign(link.href);
  }

  if (!dirty && !saving) return null;
  return <dialog ref={dialog} className={s.leave} aria-labelledby="plan-exit-title" aria-describedby="plan-exit-note"
    onCancel={event => { event.preventDefault(); if (!saving) stay(); }}>
    <h2 id="plan-exit-title">Изменения не сохранены</h2>
    <p id="plan-exit-note">{conflict ? "В другом окне расчёт изменился. Вернитесь и выберите, какую версию оставить." :
      save ? "Сохранить последние правки перед выходом?" :
        "Если уйти сейчас, последние правки пропадут. Вернитесь к расчёту, чтобы скопировать результат."}</p>
    <button type="button" className={save && !conflict ? s.resume : s.action}
      disabled={saving} onClick={stay}>Вернуться к расчёту</button>
    {save && !conflict && <button type="button" className={s.action} disabled={saving}
      onClick={() => leave(true)}>{saving ? "Сохраняем…" : "Сохранить и выйти"}</button>}
    <button type="button" className={s.discard} disabled={saving}
      onClick={() => leave(false)}>Выйти без сохранения</button>
  </dialog>;
}

export function useSaveFeedback() {
  const sheet = useRef<HTMLDivElement>(null);
  const [failures, setFailures] = useState(0);
  useEffect(() => {
    if (!failures) return;
    // Wait for React to update the message, lift inert and close any exit dialog.
    const frame = requestAnimationFrame(() => {
      const issue = sheet.current?.querySelector<HTMLElement>("[data-save-feedback]");
      issue?.focus({ preventScroll: true });
      issue?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [failures]);
  function failed() {
    setFailures(n => n + 1);
    return false;
  }
  return { sheet, failed };
}

export function PlanConflict({ tool, source, values, saved, children }: {
  tool: Tool; source?: Source; values: Values; saved: Values; children: ReactNode;
}) {
  const rows = planChanges(tool, values, saved, source);
  const comparison = rows.map(({ label, mine, saved }, i) => <div key={i}>
    <strong>{label}</strong>
    <div><small>Сейчас</small>{mine}</div>
    <div><small>Сохранено</small>{saved}</div>
  </div>);
  return <div className={s.prompt} role="alert" tabIndex={-1} data-save-feedback>
    <p>План изменён на другом устройстве или в другой вкладке. Какую версию оставить?</p>
    {rows.length > 0 && <div className={s.comparison}>
      {comparison[0]}
      {rows.length > 1 && <details>
        <summary>Другие отличия: {rows.length - 1}</summary>
        {comparison.slice(1)}
      </details>}
    </div>}
    <p>Чтобы заменить сохранённую версию своей, проверьте расчёт и сохраните его ещё раз.</p>
    {children}
  </div>;
}
