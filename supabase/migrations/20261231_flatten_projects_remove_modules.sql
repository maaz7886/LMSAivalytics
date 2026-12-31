-- Migration: Flatten Projects by removing ProjectModule layer
-- Pre-migration audit verified:
--   ProjectSubpart: 0 rows, ProjectMilestone: 0 rows, ProjectMilestoneProgress: 0 rows, ProjectSubmission: 0 rows
--   ProjectModule: 3 legacy wrapper rows (mod_1, mod_2, mod_3) with no child projects
-- Safety: Idempotent DDL; keeps existing ProjectSubpart / ProjectMilestone / ProjectMilestoneProgress / ProjectSubmission tables.

-- 1. Detach ProjectSubpart from ProjectModule
ALTER TABLE public."ProjectSubpart"
  DROP CONSTRAINT IF EXISTS "ProjectSubpart_moduleId_fkey";

DROP INDEX IF EXISTS public."ProjectSubpart_moduleId_order_idx";

ALTER TABLE public."ProjectSubpart"
  DROP COLUMN IF EXISTS "moduleId";

CREATE INDEX IF NOT EXISTS "ProjectSubpart_order_idx"
  ON public."ProjectSubpart" ("order");

-- 2. Detach ProjectSubmission from ProjectModule and align default status with app enum
ALTER TABLE public."ProjectSubmission"
  DROP CONSTRAINT IF EXISTS "ProjectSubmission_moduleId_fkey";

ALTER TABLE public."ProjectSubmission"
  DROP COLUMN IF EXISTS "moduleId";

ALTER TABLE public."ProjectSubmission"
  ALTER COLUMN status SET DEFAULT 'PENDING_REVIEW';

UPDATE public."ProjectSubmission"
SET status = 'PENDING_REVIEW'
WHERE status = 'Submitted';

CREATE INDEX IF NOT EXISTS "ProjectSubmission_subpartId_idx"
  ON public."ProjectSubmission" ("subpartId");

CREATE INDEX IF NOT EXISTS "ProjectSubmission_studentId_idx"
  ON public."ProjectSubmission" ("studentId");

-- 3. Drop legacy ProjectModule table
DROP TABLE IF EXISTS public."ProjectModule";

-- 4. Reload Supabase PostgREST schema cache
NOTIFY pgrst, 'reload schema';
