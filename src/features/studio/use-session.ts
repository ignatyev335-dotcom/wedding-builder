"use client";

import {useEffect, useRef, useState} from "react";
import type {WeddingBuilderData} from "@/entities/wedding/model";
import {useWeddingStore} from "@/features/constructor/model/wedding-store";
import {editorHasUnsavedChanges, flushPendingEdits, watchEditorSaves, type EditorSaveStatus} from "@/features/constructor/lib/persist-site-extras";
import {draftHistory} from "./history";
import {isStudioStep} from "./visits";

export function useSession(initialData:WeddingBuilderData, visualPreview:boolean, step:string) {
  const [sync, setSync] = useState<EditorSaveStatus>({ phase: "idle", message: "Открываем…" });
  const project = useRef<WeddingBuilderData | null>(null);
  const ready = useWeddingStore((state) => state.initializedSiteId === initialData.siteId);
  const [history]=useState(draftHistory);
  const [buttons,setButtons]=useState(history.status);
  const restoring=useRef(false);
  const firstVisits = useRef(new Set<string>());
  useEffect(() => {
    const id = initialData.siteId;
    if (!ready || !id || visualPreview || !isStudioStep(step)) return;
    const key = id + ":" + step;
    const record = () => {
      if (document.visibilityState !== "visible" || firstVisits.current.has(key)) return;
      const seen = firstVisits.current;
      seen.add(key);
      void fetch("/api/wedding-sites/" + encodeURIComponent(id) + "/visit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step }), keepalive: true,
      }).then(response => { if (!response.ok) seen.delete(key); }).catch(() => seen.delete(key));
    };
    record();
    document.addEventListener("visibilitychange", record);
    window.addEventListener("online", record);
    return () => {
      document.removeEventListener("visibilitychange", record);
      window.removeEventListener("online", record);
    };
  }, [ready, visualPreview, step, initialData.siteId]);
  // A URL change (e.g. opening Cover) can refresh the server props after a
  // local edit. Never replace the active save queue with that older snapshot.
  useEffect(() => {
    if (project.current?.siteId !== initialData.siteId || !project.current || visualPreview) {
      project.current = initialData;
      useWeddingStore.getState().initialize(initialData);
    }
  }, [initialData, visualPreview]);

  const sessionKey = visualPreview ? initialData : initialData.siteId;
  useEffect(() => {
    const untrack = useWeddingStore.subscribe((next,prev)=>{
      if (restoring.current || next.siteId!==initialData.siteId) return;
      if (history.record(prev,next,performance.now())) setButtons(history.status());
    });
    const stop = watchEditorSaves(setSync);
    const visibility = () => { if (document.visibilityState === "hidden") flushPendingEdits(); };
    const leave = (event: BeforeUnloadEvent) => {
      if (!editorHasUnsavedChanges()) return;
      flushPendingEdits();
      event.preventDefault();
      event.returnValue = true;
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", flushPendingEdits);
    window.addEventListener("online", flushPendingEdits);
    window.addEventListener("beforeunload", leave);
    return () => {
      stop();
      untrack();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", flushPendingEdits);
      window.removeEventListener("online", flushPendingEdits);
      window.removeEventListener("beforeunload", leave);
    };
  }, [sessionKey,initialData.siteId,history]);

  function restore(redo:boolean) {
    const patch=history.move(redo);
    if (!patch) return;
    restoring.current=true;
    try {
      useWeddingStore.setState(patch);
      setButtons(history.status());
    } finally { restoring.current=false; }
  }
  return {ready,sync,buttons,restore,split:history.split};
}
