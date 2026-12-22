import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { isCanvas } from "@/invitations/registry";
import { listCanvases, readWorkshop } from "@/features/admin/server/template-layout";
import { CoverWorkshop } from "@/features/admin/ui/cover-workshop";
import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Редактор шаблона", robots: { index: false, follow: false } };

export default async function TemplatePage({params}:{params:Promise<{theme:string}>}) {
  if (!await getCurrentAdmin()) redirect("/admin");
  const {theme} = await params;
  if (!isCanvas(theme) && !selectableEditorialThemes.some(t=>t.slug===theme)) notFound();
  const {state} = await readWorkshop(theme);
  if(isCanvas(theme) && !state.name) notFound();
  return <CoverWorkshop canvases={await listCanvases()} key={theme} slug={theme} initial={state}/>;
}
