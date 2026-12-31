import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { verifyAdminRequest } from '@/lib/auth/serverAuth';
import { parseVideoUrl, toCanonicalBunnyUrl } from '@/lib/video-parser';
import { isHttpUrl, toYouTubeEmbedUrl } from '@/lib/videoUtils';

const ALLOWED_LESSON_TYPES = new Set(['video', 'interactive', 'challenge', 'reading']);

function sanitizeDuration(val: unknown, fallback = 60): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(5, Math.min(480, Math.round(num)));
}

/**
 * POST /api/admin/sessions
 * - action = 'create' (default): Atomically creates a live or scheduled ClassSession linked to a CourseModule.
 * - action = 'convert_to_lesson': Converts a ClassSession into a Lesson inside a CourseModule (supports YouTube & Bunny Stream).
 */
export async function POST(req: NextRequest) {
  try {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const action = body?.action === 'convert_to_lesson' ? 'convert_to_lesson' : 'create';

    if (action === 'convert_to_lesson') {
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
      const moduleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
      const rawRecordingUrl = typeof body.recordingUrl === 'string' ? body.recordingUrl.trim() : '';
      const rawNotesUrl = typeof body.notesUrl === 'string' ? body.notesUrl.trim() : '';
      const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
      const rawDescription = typeof body.description === 'string' ? body.description.trim() : '';
      const rawLessonType = typeof body.lessonType === 'string' ? body.lessonType.trim() : '';

      if (!sessionId || !moduleId) {
        return NextResponse.json(
          { success: false, error: 'sessionId and target moduleId are required.' },
          { status: 400 }
        );
      }

      if (rawNotesUrl && !isHttpUrl(rawNotesUrl)) {
        return NextResponse.json(
          { success: false, error: 'Google Drive notes link must start with http:// or https://.' },
          { status: 400 }
        );
      }

      if (rawRecordingUrl && !isHttpUrl(rawRecordingUrl)) {
        return NextResponse.json(
          { success: false, error: 'Recording URL must start with http:// or https://.' },
          { status: 400 }
        );
      }

      const parsedVideo = rawRecordingUrl ? parseVideoUrl(rawRecordingUrl) : null;

      const result = await prisma.$transaction(async (tx) => {
        const sourceSession = await tx.classSession.findUnique({ where: { id: sessionId } });
        if (!sourceSession) {
          throw new Error('SESSION_NOT_FOUND');
        }
        if (sourceSession.convertedLessonId) {
          throw new Error(`ALREADY_CONVERTED:${sourceSession.convertedLessonId}`);
        }

        const targetModule = await tx.courseModule.findUnique({ where: { id: moduleId } });
        if (!targetModule) {
          throw new Error('MODULE_NOT_FOUND');
        }

        const agg = await tx.lesson.aggregate({
          where: { moduleId },
          _max: { order: true },
        });
        const nextOrder = (agg._max.order ?? 0) + 1;

        const finalTitle = rawTitle || sourceSession.title;
        const finalDescription = rawDescription || sourceSession.description || '';
        const finalDurationMin = sanitizeDuration(
          body.durationMinutes ?? sourceSession.durationMinutes,
          60
        );
        const finalNotesUrl = rawNotesUrl || sourceSession.notesUrl || null;
        const candidateType = rawLessonType || sourceSession.lessonType || 'video';
        const finalType = ALLOWED_LESSON_TYPES.has(candidateType) ? candidateType : 'video';

        let videoProvider: 'youtube' | 'bunny' = 'youtube';
        let bunnyLibraryId: string | null = null;
        let bunnyVideoId: string | null = null;
        let storedVideoUrl: string | null = null;
        let sessionRecordingUrl: string | null = null;

        if (parsedVideo?.provider === 'bunny') {
          videoProvider = 'bunny';
          bunnyLibraryId = parsedVideo.libraryId;
          bunnyVideoId = parsedVideo.videoId;
          // Never store pre-signed Bunny URLs in DB
          storedVideoUrl = null;
          sessionRecordingUrl = toCanonicalBunnyUrl(parsedVideo.libraryId, parsedVideo.videoId);
        } else if (parsedVideo?.provider === 'youtube') {
          videoProvider = 'youtube';
          storedVideoUrl =
            toYouTubeEmbedUrl(rawRecordingUrl) ||
            `https://www.youtube.com/embed/${parsedVideo.videoId}`;
          sessionRecordingUrl = storedVideoUrl;
        } else if (rawRecordingUrl) {
          videoProvider = 'youtube';
          storedVideoUrl = rawRecordingUrl;
          sessionRecordingUrl = rawRecordingUrl;
        }

        const createdLesson = await tx.lesson.create({
          data: {
            moduleId,
            title: finalTitle,
            description: finalDescription,
            order: nextOrder,
            durationMin: finalDurationMin,
            videoUrl: storedVideoUrl,
            videoProvider,
            bunnyLibraryId,
            bunnyVideoId,
            notesUrl: finalNotesUrl,
            type: finalType,
          },
        });

        const updatedSession = await tx.classSession.update({
          where: { id: sessionId },
          data: {
            moduleId,
            course: `Module ${targetModule.order}: ${targetModule.title}`,
            title: finalTitle,
            description: finalDescription,
            notesUrl: finalNotesUrl,
            lessonType: finalType,
            durationMinutes: finalDurationMin,
            recordingUrl: sessionRecordingUrl,
            type: 'RECORDING',
            status: 'Closed',
            convertedLessonId: createdLesson.id,
          },
        });

        return { lesson: createdLesson, session: updatedSession };
      });

      return NextResponse.json({ success: true, ...result }, { status: 201 });
    }

    // action === 'create'
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const rawMeetingUrl = typeof body.meetingUrl === 'string' ? body.meetingUrl.trim() : '';
    const rawNotesUrl = typeof body.notesUrl === 'string' ? body.notesUrl.trim() : '';
    const rawModuleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const instructor =
      typeof body.instructor === 'string' && body.instructor.trim()
        ? body.instructor.trim()
        : 'Admin Faculty';
    const rawLessonType = typeof body.lessonType === 'string' ? body.lessonType.trim() : 'video';
    const lessonType = ALLOWED_LESSON_TYPES.has(rawLessonType) ? rawLessonType : 'video';
    const durationMinutes = sanitizeDuration(body.durationMinutes, 60);
    const isLiveNow = body.isLiveNow !== false;

    if (!title) {
      return NextResponse.json(
        { success: false, error: 'Lecture title is required.' },
        { status: 400 }
      );
    }

    if (!rawMeetingUrl || !isHttpUrl(rawMeetingUrl)) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid http:// or https:// meeting URL.' },
        { status: 400 }
      );
    }

    if (rawNotesUrl && !isHttpUrl(rawNotesUrl)) {
      return NextResponse.json(
        { success: false, error: 'Google Drive notes link must start with http:// or https://.' },
        { status: 400 }
      );
    }

    let startDate = new Date();
    if (!isLiveNow && typeof body.scheduledDate === 'string' && body.scheduledDate.trim()) {
      const parsed = new Date(body.scheduledDate.trim());
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { success: false, error: 'Invalid scheduled date & time.' },
          { status: 400 }
        );
      }
      startDate = parsed;
    }

    const expiresDate = new Date(startDate.getTime() + durationMinutes * 60000);

    let resolvedCourse =
      typeof body.course === 'string' && body.course.trim()
        ? body.course.trim()
        : 'AI-Native Project Management';
    let resolvedModuleId: string | null = null;

    if (rawModuleId) {
      const targetModule = await prisma.courseModule.findUnique({
        where: { id: rawModuleId },
        select: { id: true, order: true, title: true },
      });
      if (!targetModule) {
        return NextResponse.json(
          { success: false, error: 'Selected course module does not exist in database.' },
          { status: 404 }
        );
      }
      resolvedModuleId = targetModule.id;
      resolvedCourse = `Module ${targetModule.order}: ${targetModule.title}`;
    }

    const createdSession = await prisma.classSession.create({
      data: {
        title,
        course: resolvedCourse,
        moduleId: resolvedModuleId,
        description,
        notesUrl: rawNotesUrl || null,
        lessonType,
        instructor,
        meetingUrl: rawMeetingUrl,
        type: 'LIVE',
        status: isLiveNow ? 'In Progress' : 'Upcoming',
        durationMinutes,
        startTime: startDate,
        expiresAt: expiresDate,
      },
    });

    return NextResponse.json({ success: true, session: createdSession }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    if (message === 'SESSION_NOT_FOUND') {
      return NextResponse.json(
        { success: false, error: 'Live session not found.' },
        { status: 404 }
      );
    }
    if (message === 'MODULE_NOT_FOUND') {
      return NextResponse.json(
        { success: false, error: 'Target course module does not exist.' },
        { status: 404 }
      );
    }
    if (message.startsWith('ALREADY_CONVERTED:')) {
      return NextResponse.json(
        {
          success: false,
          error: 'This live lecture has already been converted into a course lesson.',
          lessonId: message.split(':')[1],
        },
        { status: 409 }
      );
    }
    console.error('POST /api/admin/sessions error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/sessions
 * Updates a ClassSession (status, meetingUrl, recordingUrl, description, moduleId, notesUrl, lessonType, durationMinutes).
 */
export async function PATCH(req: NextRequest) {
  try {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'sessionId is required.' },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = {};
    if (typeof body.title === 'string' && body.title.trim()) data.title = body.title.trim();
    if (typeof body.instructor === 'string' && body.instructor.trim()) {
      data.instructor = body.instructor.trim();
    }
    if (typeof body.description === 'string') data.description = body.description.trim();
    if (typeof body.status === 'string' && ['In Progress', 'Upcoming', 'Closed'].includes(body.status)) {
      data.status = body.status;
    }
    if (body.meetingUrl !== undefined) {
      const raw = typeof body.meetingUrl === 'string' ? body.meetingUrl.trim() : '';
      if (raw && !isHttpUrl(raw)) {
        return NextResponse.json(
          { success: false, error: 'Invalid meetingUrl.' },
          { status: 400 }
        );
      }
      data.meetingUrl = raw || null;
    }
    if (body.notesUrl !== undefined) {
      const raw = typeof body.notesUrl === 'string' ? body.notesUrl.trim() : '';
      if (raw && !isHttpUrl(raw)) {
        return NextResponse.json(
          { success: false, error: 'Invalid notesUrl.' },
          { status: 400 }
        );
      }
      data.notesUrl = raw || null;
    }
    if (body.recordingUrl !== undefined) {
      const raw = typeof body.recordingUrl === 'string' ? body.recordingUrl.trim() : '';
      if (raw && !isHttpUrl(raw)) {
        return NextResponse.json(
          { success: false, error: 'Invalid recordingUrl.' },
          { status: 400 }
        );
      }
      const parsed = raw ? parseVideoUrl(raw) : null;
      data.recordingUrl =
        parsed?.provider === 'bunny'
          ? toCanonicalBunnyUrl(parsed.libraryId, parsed.videoId)
          : parsed?.provider === 'youtube'
          ? toYouTubeEmbedUrl(raw) || `https://www.youtube.com/embed/${parsed.videoId}`
          : raw || null;
    }
    if (typeof body.lessonType === 'string' && ALLOWED_LESSON_TYPES.has(body.lessonType)) {
      data.lessonType = body.lessonType;
    }
    if (body.durationMinutes !== undefined) {
      data.durationMinutes = sanitizeDuration(body.durationMinutes, 60);
    }
    if (body.moduleId !== undefined) {
      const rawModId = typeof body.moduleId === 'string' ? body.moduleId.trim() : '';
      if (rawModId) {
        const mod = await prisma.courseModule.findUnique({ where: { id: rawModId } });
        if (!mod) {
          return NextResponse.json(
            { success: false, error: 'Selected course module does not exist.' },
            { status: 404 }
          );
        }
        data.moduleId = mod.id;
        data.course = `Module ${mod.order}: ${mod.title}`;
      } else {
        data.moduleId = null;
      }
    }

    const updated = await prisma.classSession.update({
      where: { id: sessionId },
      data,
    });

    return NextResponse.json({ success: true, session: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('PATCH /api/admin/sessions error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.authorized) {
      return NextResponse.json(
        { success: false, error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const { searchParams } = new URL(req.url);
    let sessionId = searchParams.get('id');

    if (!sessionId) {
      try {
        const body = await req.json();
        sessionId = body?.id;
      } catch {
        // No JSON body provided
      }
    }

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Session ID is required to delete session' },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.attendanceRecord.deleteMany({ where: { sessionId } });
      await tx.classSession.deleteMany({ where: { id: sessionId } });
    });

    if (supabaseAdmin) {
      await supabaseAdmin.from('AttendanceRecord').delete().eq('sessionId', sessionId);
      await supabaseAdmin.from('ClassSession').delete().eq('id', sessionId);
    }

    return NextResponse.json({
      success: true,
      message: 'Session successfully deleted from all platform databases and rosters.',
      deletedSessionId: sessionId,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('Delete session error:', err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
