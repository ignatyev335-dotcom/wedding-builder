import { notFound } from "next/navigation";
import { getEditorialTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { DemoInvitation } from "../demo-invitation";

export const metadata = { robots: { index: false, follow: false } };

export default async function StudioSample({ params }: { params: Promise<{ theme: string }> }) {
  const theme = getEditorialTheme((await params).theme);
  if (!theme || !selectableEditorialThemes.includes(theme)) notFound();
  return <DemoInvitation theme={theme}/>;
}
