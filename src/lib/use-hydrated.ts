"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// Keep JS-only forms inactive until onSubmit can prevent a native submission.
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
