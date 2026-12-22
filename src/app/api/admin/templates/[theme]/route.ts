import { editTemplate } from "@/features/admin/server/edit-template";

export async function PATCH(request:Request, {params}:{params:Promise<{theme:string}>}) {
  return editTemplate(request,(await params).theme);
}
