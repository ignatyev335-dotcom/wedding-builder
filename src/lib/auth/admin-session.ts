import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";

export const adminCookieName = "vowly-admin-session";
const adminSessionLifetimeSeconds = 60 * 60 * 24 * 365;

type AdminSessionPayload = {
  userId: string;
  email: string;
  expiresAt: number;
};

function getAdminSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.AUTH_SECRET;
  if (secret) return secret;
  return process.env.NODE_ENV === "production" ? null : "vowly-admin-local-signing-only";
}

function sign(value: string) {
  const secret = getAdminSecret();
  if (!secret) throw new Error("Admin session signing is not configured.");
  return createHmac("sha256", secret)
    .update(`admin:${value}`)
    .digest("base64url");
}

function createAdminToken(userId: string, email: string) {
  const payload: AdminSessionPayload = {
    userId,
    email,
    expiresAt: Math.floor(Date.now() / 1000) + adminSessionLifetimeSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function readAdminToken(
  token?: string | null,
): AdminSessionPayload | null {
  if (!token || !getAdminSecret()) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = Buffer.from(sign(encoded));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as AdminSessionPayload;
    return payload.expiresAt > Math.floor(Date.now() / 1000) ? payload : null;
  } catch {
    return null;
  }
}

export function setAdminSessionCookie(
  response: Response,
  user: { id: string; email: string },
) {
  const token = createAdminToken(user.id, user.email);
  response.headers.append(
    "Set-Cookie",
    `${adminCookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${adminSessionLifetimeSeconds}${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
}

export function clearAdminSessionCookie(response: Response) {
  response.headers.append(
    "Set-Cookie",
    `${adminCookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
}

export async function getCurrentAdmin() {
  const cookieStore = await cookies();
  const session = readAdminToken(cookieStore.get(adminCookieName)?.value);
  if (!session) return null;

  // The signed cookie identifies the original login, not an irrevocable grant.
  // Only the configured console login can exist without a database account.
  let email = session.email;
  if (session.userId === "vowly-admin") {
    const configured = (process.env.ADMIN_EMAIL ??
      (process.env.NODE_ENV !== "production" ? "admin@vowly.ru" : "")).trim().toLowerCase();
    if (!configured || !process.env.ADMIN_PASSWORD || configured !== session.email) return null;
  } else {
    const account = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { role: true, email: true },
    });
    if (account?.role !== "ADMIN") return null;
    email = account.email ?? session.email;
  }

  return {
    id: session.userId,
    email,
    name: "Администратор",
    role: "ADMIN" as const,
  };
}
