BEGIN;
CREATE TABLE "StudioVisit" (
    "weddingSiteId" TEXT NOT NULL,
    "step" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StudioVisit_pkey" PRIMARY KEY ("weddingSiteId", "step"),
    CONSTRAINT "StudioVisit_weddingSiteId_fkey" FOREIGN KEY ("weddingSiteId")
        REFERENCES "WeddingSite"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "StudioVisit_createdAt_step_idx" ON "StudioVisit"("createdAt", "step");
COMMIT;
