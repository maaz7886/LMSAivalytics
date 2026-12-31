import { extractYouTubeVideoId } from '@/lib/videoUtils';

export type VideoProvider = 'youtube' | 'bunny';

export type ParsedVideoUrl =
  | {
      provider: 'bunny';
      libraryId: string;
      videoId: string;
    }
  | {
      provider: 'youtube';
      videoId: string;
    };

const BUNNY_URL_REGEX =
  /^https?:\/\/player\.mediadelivery\.net\/(?:embed|play)\/(\d+)\/([a-zA-Z0-9-]+)(?:[/?#]|$)/i;

/**
 * Parses either a YouTube URL (watch?v=, youtu.be/, embed/, shorts/, live/, or iframe HTML)
 * or a Bunny Stream URL (https://player.mediadelivery.net/embed/{libraryId}/{videoId}
 * or /play/{libraryId}/{videoId}, stripping any pre-signed query params).
 *
 * Returns null if the URL is not a recognized valid YouTube or Bunny Stream link.
 */
export function parseVideoUrl(url: string): ParsedVideoUrl | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Support pasted <iframe src="..."> snippets
  const iframeMatch = trimmed.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  const candidate = iframeMatch ? iframeMatch[1].trim() : trimmed;

  // 1. Check Bunny Stream URL (ignores query strings so pre-signed URLs are never persisted)
  const bunnyMatch = candidate.match(BUNNY_URL_REGEX);
  if (bunnyMatch && bunnyMatch[1] && bunnyMatch[2]) {
    return {
      provider: 'bunny',
      libraryId: bunnyMatch[1],
      videoId: bunnyMatch[2],
    };
  }

  // 2. Check YouTube URL
  const youtubeId = extractYouTubeVideoId(candidate);
  if (youtubeId) {
    return {
      provider: 'youtube',
      videoId: youtubeId,
    };
  }

  return null;
}

/**
 * Returns the unsigned canonical Bunny Stream embed URL strictly for admin display
 * (never contains auth tokens or expiration signatures).
 */
export function toCanonicalBunnyUrl(libraryId: string, videoId: string): string {
  return `https://player.mediadelivery.net/embed/${libraryId}/${videoId}`;
}
