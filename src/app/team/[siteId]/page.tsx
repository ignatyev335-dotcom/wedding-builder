import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CrewWorkspace } from "@/features/crew/ui/crew-workspace";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Кабинет команды · Пара зовёт",
  description: "Закрытый рабочий план свадебной команды.",
  referrer: "no-referrer",
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

export default async function TeamPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  if (!/^[\w-]{1,128}$/.test(siteId)) notFound();
  return <CrewWorkspace key={siteId} siteId={siteId} />;
}
