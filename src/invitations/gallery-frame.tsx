"use client";

import { createContext, useContext, useState, type Dispatch, type SetStateAction } from "react";
import type { GalleryFocus } from "@/entities/wedding/model";

export type GallerySelection = { index: number; focus?: GalleryFocus };
export const GalleryEditor = createContext<{
  selection: GallerySelection;
  select: Dispatch<SetStateAction<GallerySelection>>;
} | null>(null);
export const GalleryPositions = createContext<GalleryFocus[] | undefined>(undefined);

export function positionOf(focus?: GalleryFocus) {
  return focus ? `${focus.x}% ${focus.y}%` : "50% 50%";
}

// A guest pages independently. Only the active studio gallery shares a cursor.
export function useGalleryFrame(length: number) {
  const positions = useContext(GalleryPositions);
  const editor = useContext(GalleryEditor);
  const [local, setLocal] = useState(0);
  const index = Math.min(editor?.selection.index ?? local, Math.max(0, length - 1));
  const select: Dispatch<SetStateAction<number>> = next => {
    const value = typeof next === "function" ? next(index) : next;
    if (editor) editor.select({index: value});
    else setLocal(value);
  };
  function frame(i: number) {
    const live = editor?.selection.index === i ? editor.selection.focus : undefined;
    return { objectPosition: positionOf(live ?? positions?.[i]) };
  }
  return { index, select, frame, editing: !!editor };
}
