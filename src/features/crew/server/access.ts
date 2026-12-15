import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";

import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const crewMemberRoles = ["ORGANIZER", "MEMBER"] as const;
export type CrewMemberRole = (typeof crewMemberRoles)[number];
export type CrewActor =
  | { role: "OWNER"; memberId: null; name: string; ownerId: string }
  | { role: CrewMemberRole; memberId: string; name: string };

const bodyLimit = 32 * 1024;
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;
const tokenLifetime = 30 * 24 * 60 * 60 * 1000;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function newCrewInvitation(siteId: string) {
  const token = randomBytes(32).toString("base64url");
  return {
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + tokenLifetime),
    invitationPath: "/team/" + encodeURIComponent(siteId) + "#invite=" + token,
  };
}

export function isCrewRequest(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site" || fetchSite === "same-site") return false;
  const target = new URL(request.url);
  if (origin === null || origin === target.origin) return true;

  // Next can normalize the internal URL to localhost while the request's
  // wire Host and browser Origin still name the same tab (e.g. 127.0.0.1).
  // Only accept that bridge when Fetch Metadata confirms *same-origin*.
  const host = request.headers.get("host");
  if (fetchSite !== "same-origin" || !host || !/^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::\d{1,5})?$/i.test(host)) return false;
  const scheme = request.headers.get("x-forwarded-proto") === "https" ? "https:" : target.protocol;
  return origin === scheme + "//" + host;
}

export function isCrewMutation(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  return isCrewRequest(request) && contentType === "application/json" &&
    Number(request.headers.get("content-length")) <= bodyLimit;
}

export async function readCrewJson(request: Request): Promise<unknown> {
  if (!isCrewMutation(request) || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode()) as unknown;
      bytes += value.byteLength;
      if (bytes > bodyLimit) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function crewJson(payload: unknown, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "Vary": "Cookie, X-Crew-Token",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

type CrewDb = Pick<Prisma.TransactionClient, "weddingSite" | "crewWorkspaceMember">;
type Credential = { tokenHash: string } | { user: { id: string; name: string | null } };

async function getCredential(siteId: string, request: Request): Promise<Credential | null> {
  if (!siteId || siteId.length > 128 || !isCrewRequest(request)) return null;
  const token = request.headers.get("X-Crew-Token");
  // An explicit role link is a separate identity, even in the owner's browser.
  if (token !== null) return tokenFormat.test(token) ? { tokenHash: hashToken(token) } : null;
  const user = await getCurrentUser();
  return user ? { user } : null;
}

async function findCrewActor(siteId: string, credential: Credential, db: CrewDb): Promise<CrewActor | null> {
  if ("tokenHash" in credential) {
    const member = await db.crewWorkspaceMember.findUnique({
      where: { tokenHash: credential.tokenHash, weddingSiteId: siteId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, name: true, role: true },
    });
    if (!member || (member.role !== "ORGANIZER" && member.role !== "MEMBER")) return null;
    return { role: member.role, memberId: member.id, name: member.name };
  }
  const { user } = credential;
  if (await db.weddingSite.findFirst({
    where: { id: siteId, userId: user.id }, select: { id: true },
  })) return { role: "OWNER", memberId: null, name: user.name?.trim() || "Владелец", ownerId: user.id };
  return null;
}

export async function getCrewActor(siteId: string, request: Request, db: CrewDb = prisma): Promise<CrewActor | null> {
  const credential = await getCredential(siteId, request);
  return credential ? findCrewActor(siteId, credential, db) : null;
}

export async function readAsCrewActor<T>(
  siteId: string, request: Request, read: (actor: CrewActor, tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T | null> {
  // Resolve the session outside the transaction to avoid pinning an extra connection
  // in a small pool. Site ownership or token membership is verified inside the snapshot.
  const credential = await getCredential(siteId, request);
  if (!credential) return null;
  return prisma.$transaction(async tx => {
    const actor = await findCrewActor(siteId, credential, tx);
    return actor ? read(actor, tx) : null;
  }, { isolationLevel: "RepeatableRead" });
}

// Write paths lock the workspace first. A committed revocation cannot race a later
// board write or invitation issued under that membership.
export async function lockCrewActor(siteId: string, actor: CrewActor, tx: Prisma.TransactionClient) {
  if (actor.role === "OWNER") {
    // A project made without an account may be attached to a different owner.
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "WeddingSite"
      WHERE "id" = ${siteId} AND "userId" = ${actor.ownerId}
      FOR NO KEY UPDATE
    `;
    return rows.length === 1;
  }
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "CrewWorkspaceMember"
    WHERE "id" = ${actor.memberId} AND "weddingSiteId" = ${siteId} AND "role" = ${actor.role}
      AND "revokedAt" IS NULL AND "expiresAt" > clock_timestamp()
    FOR UPDATE
  `;
  return rows.length === 1;
}
