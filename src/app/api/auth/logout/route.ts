import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { signOut } from "@/auth";
import { adminCookieName } from "@/lib/auth/admin-session";
import { authCookieName } from "@/lib/auth/session";

export async function POST() {
  await signOut({ redirect: false });
  const jar = await cookies();
  for (const [name, sameSite] of [[authCookieName, "lax"], [adminCookieName, "strict"]] as const) {
    jar.set(name, "", {
      path: "/", httpOnly: true, sameSite, maxAge: 0,
      secure: process.env.NODE_ENV === "production",
    });
  }
  return NextResponse.json({ ok: true });
}
