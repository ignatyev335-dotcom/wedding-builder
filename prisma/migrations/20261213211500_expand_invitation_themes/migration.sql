-- PostgreSQL 12+: append all five labels atomically. No existing site is rewritten.
BEGIN;
ALTER TYPE "ThemeCode" ADD VALUE 'SILK_RIBBON';
ALTER TYPE "ThemeCode" ADD VALUE 'PEARL';
ALTER TYPE "ThemeCode" ADD VALUE 'CITRUS';
ALTER TYPE "ThemeCode" ADD VALUE 'VELVET';
ALTER TYPE "ThemeCode" ADD VALUE 'BLOSSOM';
COMMIT;
