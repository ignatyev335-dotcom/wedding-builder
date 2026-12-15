-- Professional details are independent from permission roles and link credentials.
ALTER TABLE "CrewWorkspaceMember"
  ADD COLUMN "jobTitle" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "responsibility" TEXT NOT NULL DEFAULT '';
