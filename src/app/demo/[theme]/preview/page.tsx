import { notFound } from "next/navigation";
import { visibleTheme } from "@/features/admin/server/template-layout";
import { DemoInvitation } from "../demo-invitation";

export const metadata = { robots: { index: false, follow: false } };

export default async function StudioSample({ params }: { params: Promise<{ theme: string }> }) {
  const theme = await visibleTheme((await params).theme);
  if (!theme) notFound();
  return <DemoInvitation theme={theme}/>;
}
