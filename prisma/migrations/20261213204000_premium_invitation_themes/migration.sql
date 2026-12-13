-- PostgreSQL 12+: append all three labels atomically. No existing site is rewritten.
BEGIN;
ALTER TYPE "ThemeCode" ADD VALUE 'CINEMA';
ALTER TYPE "ThemeCode" ADD VALUE 'PORCELAIN';
ALTER TYPE "ThemeCode" ADD VALUE 'ALPINE';
COMMIT;
