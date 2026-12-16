-- Add the new author edition without changing existing invitation records.
BEGIN;
ALTER TYPE "ThemeCode" ADD VALUE 'VILLA_TOSCANA';
COMMIT;
