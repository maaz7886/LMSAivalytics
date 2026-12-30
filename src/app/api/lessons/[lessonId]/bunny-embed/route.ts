import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuthenticatedRequest } from '@/lib/auth/serverAuth';
import { getSignedBunnyEmbedUrl, isBunnyConfigured } from '@/lib/bunny';

/**
 * GET /api/lessons/[lessonId]/bunny-embed
 * Authenticated server route that generates a 3-hour SHA-256 signed Bunny Stream embed URL.
 * Keeps `BUNNY_TOKEN_AUTH_KEY` strictly on the server (never exposed to the client bundle).
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ lessonId: string }> }
) {
  const authCheck = await verifyAuthenticatedRequest(req);
  if (!authCheck.authorized || !authCheck.user) {
    return NextResponse.json(
      { success: false, error: authCheck.error },
      { status: authCheck.status, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const { lessonId } = await context.params;
  if (!lessonId || !lessonId.trim()) {
    return NextResponse.json(
      { success: false, error: 'Lesson ID is required.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId.trim() },
      select: {
        id: true,
        videoProvider: true,
        bunnyLibraryId: true,
        bunnyVideoId: true,
      },
    });

    if (!lesson) {
      return NextResponse.json(
        { success: false, error: 'Lesson not found.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (
      lesson.videoProvider !== 'bunny' ||
      !lesson.bunnyLibraryId ||
      !lesson.bunnyVideoId
    ) {
      return NextResponse.json(
        { success: false, error: 'This lesson is not configured with a Bunny Stream video.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (!isBunnyConfigured()) {
      return NextResponse.json(
        {
          success: false,
          configured: false,
          error:
            'Bunny Stream playback is not configured yet. Add BUNNY_TOKEN_AUTH_KEY to your server environment variables.',
        },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const startParam = req.nextUrl.searchParams.get('start');
    let startSeconds = 0;
    if (startParam !== null) {
      const parsedStart = Number(startParam);
      if (Number.isFinite(parsedStart) && parsedStart > 0) {
        startSeconds = parsedStart;
      }
    } else {
      const progress = await prisma.userLessonProgress.findUnique({
        where: {
          userId_lessonId: {
            userId: authCheck.user.id,
            lessonId: lesson.id,
          },
        },
        select: { lastPositionSeconds: true },
      });
      if (progress?.lastPositionSeconds && progress.lastPositionSeconds > 0) {
        startSeconds = progress.lastPositionSeconds;
      }
    }

    const signedEmbedUrl = getSignedBunnyEmbedUrl(
      lesson.bunnyLibraryId,
      lesson.bunnyVideoId,
      startSeconds
    );

    return NextResponse.json(
      {
        success: true,
        signedEmbedUrl,
        startSeconds: Math.floor(startSeconds),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to sign Bunny Stream URL.';
    console.error('GET /api/lessons/[lessonId]/bunny-embed error:', err);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
