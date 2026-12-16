"use client";

import { createContext, useContext, useState } from "react";

export type StudioCoverDevice = "mobile" | "desktop";

export const StudioCoverDeviceContext = createContext<{
  device: StudioCoverDevice;
  setDevice: (device: StudioCoverDevice) => void;
} | null>(null);

export function useStudioCoverDevice() {
  const studio = useContext(StudioCoverDeviceContext);
  const [device, setDevice] = useState<StudioCoverDevice>("mobile");
  // Some cover tools can also be used without the builder's page preview.
  return studio ?? { device, setDevice };
}
