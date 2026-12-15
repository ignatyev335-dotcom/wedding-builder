-- Add private workspace data without copying guests or changing published invitations.
BEGIN;

CREATE TABLE "CrewWorkspace" (
    "weddingSiteId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "progress" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CrewWorkspace_pkey" PRIMARY KEY ("weddingSiteId"),
    CONSTRAINT "CrewWorkspace_weddingSiteId_fkey" FOREIGN KEY ("weddingSiteId") REFERENCES "WeddingSite"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "CrewWorkspaceMember" (
    "id" TEXT NOT NULL,
    "weddingSiteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CrewWorkspaceMember_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CrewWorkspaceMember_weddingSiteId_fkey" FOREIGN KEY ("weddingSiteId") REFERENCES "CrewWorkspace"("weddingSiteId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "CrewWorkspaceMember_tokenHash_key" ON "CrewWorkspaceMember"("tokenHash");
CREATE INDEX "CrewWorkspaceMember_weddingSiteId_createdAt_idx" ON "CrewWorkspaceMember"("weddingSiteId", "createdAt");

COMMIT;
