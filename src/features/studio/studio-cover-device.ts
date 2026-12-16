"use client";

import type { CoverPreviewDevice, createCoverPreviewFeed } from "@/features/constructor/lib/cover-preview-feed";
import { createContext, useContext, useState } from "react";

export type StudioCoverDevice = CoverPreviewDevice;

export const StudioCoverDeviceContext = createContext<{
  device: StudioCoverDevice;
  feed?: ReturnType<typeof createCoverPreviewFeed>;
  setDevice: (device: StudioCoverDevice) => void;
} | null>(null);

export function useStudioCoverDevice() {
  const studio = useContext(StudioCoverDeviceContext);
  const [device, setDevice] = useState<StudioCoverDevice>("mobile");
  // Some cover tools can also be used without the builder's page preview.
  return studio ?? { device, setDevice, feed: undefined };
}
