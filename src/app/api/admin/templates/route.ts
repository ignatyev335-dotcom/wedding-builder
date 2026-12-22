import { z } from "zod";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { newCanvas } from "@/features/admin/server/template-layout";
import { writeAdminAuditLog } from "@/features/admin/server/audit-log";

export async function POST(request:Request) {
  const actor=await getCurrentAdmin();
  if(!actor || request.headers.get("sec-fetch-site")==="cross-site") return new Response(null,{status:403});
  if(!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null,{status:415});
  const body=z.strictObject({name:z.string().trim().min(1).max(48)}).safeParse(await request.json().catch(()=>null));
  if(!body.success) return Response.json({error:"Укажите название до 48 знаков."},{status:400});
  const slug=await newCanvas(body.data.name,actor.id);
  await writeAdminAuditLog({actor,action:"template.create",targetType:"Template",targetId:slug,description:"Новый шаблон «"+body.data.name+"»"});
  return Response.json({slug},{status:201});
}
