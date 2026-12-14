"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const prefix = "vowly-admin-demo:v1:";
const changeEvent = "vowly-admin-demo-change";
const volatile = new Map<string, string>();
let resetRevision = 0;

function subscribe(listener: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === null || event.key.startsWith(prefix)) listener();
  }
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", storage);
  };
}

function read(key: string) {
  if (typeof window === "undefined") return null;
  if (volatile.has(key)) return volatile.get(key) ?? null;
  try { return window.localStorage.getItem(prefix + key); }
  catch { return null; }
}

function parse<T>(value: string | null, initial: T): T {
  if (value === null) return initial;
  try { return JSON.parse(value) as T; }
  catch { return initial; }
}

function write<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(value);
  try {
    window.localStorage.setItem(prefix + key, serialized);
    volatile.delete(key);
  } catch {
    // When storage is unavailable or full, keep this page usable in memory.
    volatile.set(key, serialized);
  }
  window.dispatchEvent(new Event(changeEvent));
}

const serverSnapshot = () => null;

export function useDemoState<T>(key: string, initial: T): [T, (next: T | ((previous: T) => T)) => void] {
  const snapshot = useSyncExternalStore(subscribe, () => read(key), serverSnapshot);
  const value = useMemo(() => parse(snapshot, initial), [snapshot, initial]);
  const update = useCallback((next: T | ((previous: T) => T)) => {
    const current = parse(read(key), initial);
    write(key, typeof next === "function" ? (next as (previous: T) => T)(current) : next);
  }, [key, initial]);
  return [value, update];
}

export function useDemoResetRevision() {
  return useSyncExternalStore(subscribe, () => resetRevision, () => 0);
}

export type DemoAction = { id: string; at: string; description: string };
export const emptyActions: DemoAction[] = [];

export function recordDemoAction(description: string) {
  if (typeof window === "undefined") return;
  const actions = parse(read("actions"), emptyActions);
  write("actions", [
    { id: crypto.randomUUID(), at: new Date().toISOString(), description },
    ...actions.slice(0, 49),
  ]);
}

export function resetDemoState() {
  if (typeof window === "undefined") return;
  resetRevision++;
  volatile.clear();
  try {
    const keys = Object.keys(window.localStorage).filter(key => key.startsWith(prefix));
    for (const key of keys) window.localStorage.removeItem(key);
  } catch { /* No persistent storage is available. */ }
  window.dispatchEvent(new Event(changeEvent));
}
