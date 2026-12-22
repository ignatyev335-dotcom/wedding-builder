import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { listCanvases, readWorkshop } from "@/features/admin/server/template-layout";
import { CoverWorkshop } from "@/features/admin/ui/cover-workshop";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ещё кадр · Редактор шаблона", robots: { index: false, follow: false } };

export default async function CoverPage() {
  if (!await getCurrentAdmin()) redirect("/admin");
  const { state } = await readWorkshop();
  return <CoverWorkshop canvases={await listCanvases()} initial={state}/>;
}
