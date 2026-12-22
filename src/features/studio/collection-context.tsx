"use client";

import {createContext, type ReactNode} from "react";
import type { DemoCover } from "@/features/onboarding/lib/demo-content";

type Covers=Record<string,DemoCover>;
export const CollectionContext=createContext<Covers>({});

export function StudioCollection({covers,children}:{covers:Covers;children:ReactNode}) {
  return <CollectionContext.Provider value={covers}>{children}</CollectionContext.Provider>;
}
