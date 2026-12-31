-- Migration: Add Bunny Stream video provider support alongside existing YouTube links
-- Tables inspected from prisma/schema.prisma: public."Lesson" and public."UserLessonProgress"
-- Safety: Additive only. Does NOT drop or alter the existing "videoUrl" column so rollback stays safe.

-- 1. Add video provider and Bunny Stream identifiers to public."Lesson"
ALTER TABLE public."Lesson"
  ADD COLUMN IF NOT EXISTS video_provider TEXT DEFAULT 'youtube',
  ADD COLUMN IF NOT EXISTS bunny_library_id TEXT,
  ADD COLUMN IF NOT EXISTS bunny_video_id TEXT;

-- Backfill existing rows with 'youtube' if NULL
UPDATE public."Lesson"
SET video_provider = 'youtube'
WHERE video_provider IS NULL;

-- Enforce NOT NULL default and allowed provider values ('youtube' | 'bunny')
ALTER TABLE public."Lesson"
  ALTER COLUMN video_provider SET DEFAULT 'youtube',
  ALTER COLUMN video_provider SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'Lesson_video_provider_check'
      AND conrelid = 'public."Lesson"'::regclass
  ) THEN
    ALTER TABLE public."Lesson"
      ADD CONSTRAINT "Lesson_video_provider_check"
      CHECK (video_provider IN ('youtube', 'bunny'));
  END IF;
END $$;

-- 2. Track per-user playback position on public."UserLessonProgress"
-- (Inspected schema: UserLessonProgress previously only tracked completed & completedAt.)
ALTER TABLE public."UserLessonProgress"
  ADD COLUMN IF NOT EXISTS last_position_seconds INTEGER DEFAULT 0;

UPDATE public."UserLessonProgress"
SET last_position_seconds = 0
WHERE last_position_seconds IS NULL;

ALTER TABLE public."UserLessonProgress"
  ALTER COLUMN last_position_seconds SET DEFAULT 0,
  ALTER COLUMN last_position_seconds SET NOT NULL;

-- 3. Refresh Supabase PostgREST schema cache
NOTIFY pgrst, 'reload schema';
