-- Published invitations keep rendering their legacy content until their first edit.
-- No data is overwritten; owner-only fields are never copied to the invitation.
ALTER TABLE "WeddingSite"
  ADD COLUMN "publishedSnapshot" JSONB,
  ADD COLUMN "crewShareKey" TEXT;

ALTER TABLE "Guest" ADD COLUMN "inviteLanguage" TEXT;
