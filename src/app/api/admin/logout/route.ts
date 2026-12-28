import { writeAdminAuditLog } from "@/features/admin/server/audit-log";
import { NextResponse } from "next/server";

import { clearAdminSessionCookie, getCurrentAdmin } from "@/lib/auth/admin-session";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  const actor=await getCurrentAdmin().catch(()=>null);
  if(actor) await writeAdminAuditLog({actor,action:"access.logout",targetType:"Access",description:"Выход из панели"});
  clearAdminSessionCookie(response);
  return response;
}
