import { editTemplate } from "@/features/admin/server/edit-template";

export async function PATCH(request:Request) {
  return editTemplate(request,"eshche-kadr");
}
