'use client';

import React, { useEffect, useState } from 'react';
import { Video, Edit2, Loader2, ShieldAlert } from 'lucide-react';
import { getVideoEmbedInfo } from '@/lib/videoUtils';
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import type { VideoProvider } from '@/lib/video-parser';

interface LessonVideoPlayerProps {
  lessonId: string;
  title: string;
  subpartCode?: string;
  moduleNumber?: number;
  duration?: string;
  videoProvider?: VideoProvider;
  videoUrl?: string;
  bunnyLibraryId?: string;
  bunnyVideoId?: string;
  isCompleted: boolean;
  onToggleComplete: () => void;
  onOpenCurriculumEditor: () => void;
}

export const LessonVideoPlayer: React.FC<LessonVideoPlayerProps> = ({
  lessonId,
  title,
  subpartCode,
  moduleNumber = 1,
  duration = '45m',
  videoProvider = 'youtube',
  videoUrl,
  bunnyLibraryId,
  bunnyVideoId,
  isCompleted,
  onToggleComplete,
  onOpenCurriculumEditor,
}) => {
  const isBunny = videoProvider === 'bunny';
  const bunnyRequestKey =
    isBunny && lessonId && bunnyLibraryId && bunnyVideoId
      ? `${lessonId}:${bunnyLibraryId}:${bunnyVideoId}`
      : null;

  const [bunnyState, setBunnyState] = useState<{
    key: string | null;
    signedUrl: string | null;
    error: string | null;
  }>({ key: null, signedUrl: null, error: null });

  useEffect(() => {
    if (!bunnyRequestKey) return;

    let cancelled = false;
    const loadSignedUrl = async () => {
      try {
        if (!isSupabaseConfigured) {
          throw new Error('Authentication service is not configured.');
        }

        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData?.session?.access_token;
        if (!accessToken) {
          throw new Error('Please sign in to watch this protected video lecture.');
        }

        const res = await fetch(`/api/lessons/${encodeURIComponent(lessonId)}/bunny-embed`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          cache: 'no-store',
        });

        const payload = (await res.json().catch(() => ({}))) as {
          success?: boolean;
          signedEmbedUrl?: string;
          error?: string;
        };

        if (!res.ok || !payload.success || !payload.signedEmbedUrl) {
          throw new Error(
            payload.error || `Unable to load Bunny Stream video (HTTP ${res.status}).`
          );
        }

        if (!cancelled) {
          setBunnyState({ key: bunnyRequestKey, signedUrl: payload.signedEmbedUrl, error: null });
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Failed to load Bunny Stream video.';
          setBunnyState({ key: bunnyRequestKey, signedUrl: null, error: msg });
        }
      }
    };

    loadSignedUrl();
    return () => {
      cancelled = true;
    };
  }, [bunnyRequestKey, lessonId]);

  const isLoadingBunny = Boolean(bunnyRequestKey && bunnyState.key !== bunnyRequestKey);
  const signedBunnyUrl =
    bunnyRequestKey && bunnyState.key === bunnyRequestKey ? bunnyState.signedUrl : null;
  const bunnyError =
    bunnyRequestKey && bunnyState.key === bunnyRequestKey ? bunnyState.error : null;

  if (isBunny) {
    if (isLoadingBunny) {
      return (
        <div className="bg-brand-dark rounded-[var(--radius-card)] aspect-video w-full overflow-hidden relative border border-rule text-brand-dark-ink flex flex-col items-center justify-center gap-2.5">
          <Loader2 className="w-6 h-6 text-brand-mint animate-spin" aria-hidden="true" />
          <p className="text-xs text-brand-dark-ink/80">Preparing secure Bunny Stream playback…</p>
        </div>
      );
    }

    if (signedBunnyUrl) {
      return (
        <div className="bg-brand-dark rounded-[var(--radius-card)] aspect-video w-full overflow-hidden relative border border-rule text-brand-dark-ink">
          <iframe
            key={signedBunnyUrl}
            src={signedBunnyUrl}
            title={title || 'Lesson Video'}
            loading="lazy"
            style={{ border: 0, width: '100%', aspectRatio: '16 / 9' }}
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
            allowFullScreen
            referrerPolicy="origin"
          />
        </div>
      );
    }

    return (
      <div className="bg-brand-dark rounded-[var(--radius-card)] aspect-video w-full overflow-hidden relative border border-rule text-brand-dark-ink p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-brand-dark-ink/80 gap-3">
          <span className="bg-brand-dark-soft px-3 py-1 rounded-full font-medium truncate">
            Part {subpartCode}: {title}
          </span>
          <span className="bg-brand-mint/20 text-brand-mint px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 num">
            {duration}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3 my-auto">
          <div className="w-12 h-12 rounded-[var(--radius-card)] bg-brand-dark-soft flex items-center justify-center text-brand-mint">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-brand-dark-ink">
              Bunny Stream video unavailable
            </h3>
            <p className="text-xs text-brand-dark-ink/75 leading-relaxed">
              {bunnyError ||
                'This Bunny Stream lecture requires valid library/video IDs and BUNNY_TOKEN_AUTH_KEY configured on the server.'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-brand-dark-ink/70">
          <span className="num">
            Module {moduleNumber}, {duration}
          </span>
          <button
            type="button"
            onClick={onToggleComplete}
            className={`text-xs px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
              isCompleted
                ? 'bg-brand-mint text-brand-dark font-semibold'
                : 'bg-brand-dark-soft hover:bg-brand-mint/20 text-brand-dark-ink'
            }`}
          >
            {isCompleted ? 'Completed' : 'Mark complete'}
          </button>
        </div>
      </div>
    );
  }

  // Default: YouTube (plus existing Vimeo / Loom / direct video fallback behavior unchanged)
  const videoEmbedInfo = getVideoEmbedInfo(videoUrl);

  return (
    <div className="bg-brand-dark rounded-[var(--radius-card)] aspect-video w-full overflow-hidden relative border border-rule text-brand-dark-ink flex flex-col justify-between">
      {videoEmbedInfo.isValid ? (
        videoEmbedInfo.provider === 'direct' ? (
          <video
            key={videoEmbedInfo.embedUrl}
            src={videoEmbedInfo.embedUrl}
            controls
            preload="metadata"
            className="w-full h-full object-cover"
          />
        ) : (
          <iframe
            key={videoEmbedInfo.embedUrl}
            src={`${videoEmbedInfo.embedUrl}${
              videoEmbedInfo.embedUrl.includes('?') ? '&' : '?'
            }rel=0&modestbranding=1&enablejsapi=1`}
            title={title || 'Lesson Video'}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        )
      ) : (
        <div className="p-6 h-full flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-brand-dark-ink/80 gap-3">
            <span className="bg-brand-dark-soft px-3 py-1 rounded-full font-medium truncate">
              Part {subpartCode}: {title}
            </span>
            <span className="bg-brand-mint/20 text-brand-mint px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 num">
              {duration}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3 my-auto">
            <div className="w-12 h-12 rounded-[var(--radius-card)] bg-brand-dark-soft flex items-center justify-center text-brand-mint">
              <Video className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-brand-dark-ink">
                Lecture stream in production
              </h3>
              <p className="text-xs text-brand-dark-ink/70 leading-relaxed">
                This syllabus unit does not have a video stream linked yet. Faculty can add a video URL in the curriculum manager.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCurriculumEditor}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-dark-soft hover:bg-brand-mint/20 text-brand-dark-ink border border-brand-dark-ink/20 transition-colors cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-brand-mint" />
              <span>Curriculum editor</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-brand-dark-ink/70">
            <span className="num">
              Module {moduleNumber}, {duration}
            </span>
            <button
              type="button"
              onClick={onToggleComplete}
              className={`text-xs px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
                isCompleted
                  ? 'bg-brand-mint text-brand-dark font-semibold'
                  : 'bg-brand-dark-soft hover:bg-brand-mint/20 text-brand-dark-ink'
              }`}
            >
              {isCompleted ? 'Completed' : 'Mark complete'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
