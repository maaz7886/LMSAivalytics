-- Migration: Live lecture creation & conversion to CourseModule Lesson pipeline
-- Safety: Additive only (IF NOT EXISTS / nullable FKs). Does not drop or rename existing columns.

-- 1. Ensure Postgres-side UUID defaults on ClassSession and AttendanceRecord id columns
ALTER TABLE public."ClassSession"
  ALTER COLUMN id SET DEFAULT (gen_random_uuid())::text;

ALTER TABLE public."AttendanceRecord"
  ALTER COLUMN id SET DEFAULT (gen_random_uuid())::text;

-- 2. Add module linkage & Lesson conversion fields to public."ClassSession"
ALTER TABLE public."ClassSession"
  ADD COLUMN IF NOT EXISTS module_id TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS notes_url TEXT,
  ADD COLUMN IF NOT EXISTS lesson_type TEXT DEFAULT 'video',
  ADD COLUMN IF NOT EXISTS converted_lesson_id TEXT;

UPDATE public."ClassSession"
SET description = ''
WHERE description IS NULL;

UPDATE public."ClassSession"
SET lesson_type = 'video'
WHERE lesson_type IS NULL;

ALTER TABLE public."ClassSession"
  ALTER COLUMN description SET DEFAULT '',
  ALTER COLUMN description SET NOT NULL,
  ALTER COLUMN lesson_type SET DEFAULT 'video',
  ALTER COLUMN lesson_type SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ClassSession_module_id_fkey'
      AND conrelid = 'public."ClassSession"'::regclass
  ) THEN
    ALTER TABLE public."ClassSession"
      ADD CONSTRAINT "ClassSession_module_id_fkey"
      FOREIGN KEY (module_id) REFERENCES public."CourseModule"(id)
      ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ClassSession_converted_lesson_id_fkey'
      AND conrelid = 'public."ClassSession"'::regclass
  ) THEN
    ALTER TABLE public."ClassSession"
      ADD CONSTRAINT "ClassSession_converted_lesson_id_fkey"
      FOREIGN KEY (converted_lesson_id) REFERENCES public."Lesson"(id)
      ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "ClassSession_module_id_idx"
  ON public."ClassSession" (module_id);

-- 3. Reload Supabase PostgREST schema cache
NOTIFY pgrst, 'reload schema';
