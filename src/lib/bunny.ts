import crypto from 'crypto';

const BUNNY_EMBED_TTL_SECONDS = 10800; // 3 hours (covers 1.5-hour lectures comfortably)

/**
 * Checks whether BUNNY_TOKEN_AUTH_KEY is configured in the server environment
 * without ever exposing its value.
 */
export function isBunnyConfigured(): boolean {
  return Boolean(process.env.BUNNY_TOKEN_AUTH_KEY && process.env.BUNNY_TOKEN_AUTH_KEY.trim());
}

/**
 * Server-only helper that generates a time-limited, SHA-256 signed Bunny Stream embed URL.
 * Requires `process.env.BUNNY_TOKEN_AUTH_KEY` (never expose this key with `NEXT_PUBLIC_`).
 *
 * Signature formula:
 *   token = SHA256(tokenKey + videoId + expires) [hex]
 */
export function getSignedBunnyEmbedUrl(
  libraryId: string,
  videoId: string,
  startSeconds = 0
): string {
  const tokenKey = process.env.BUNNY_TOKEN_AUTH_KEY?.trim();
  if (!tokenKey) {
    throw new Error(
      'Missing BUNNY_TOKEN_AUTH_KEY environment variable. Set BUNNY_TOKEN_AUTH_KEY on the server (never NEXT_PUBLIC_).'
    );
  }

  const cleanLibraryId = libraryId.trim();
  const cleanVideoId = videoId.trim();

  if (!/^\d+$/.test(cleanLibraryId)) {
    throw new Error('Invalid Bunny Stream libraryId.');
  }

  if (!/^[a-zA-Z0-9-]+$/.test(cleanVideoId)) {
    throw new Error('Invalid Bunny Stream videoId.');
  }

  const expires = Math.floor(Date.now() / 1000) + BUNNY_EMBED_TTL_SECONDS;
  const token = crypto
    .createHash('sha256')
    .update(`${tokenKey}${cleanVideoId}${expires}`)
    .digest('hex');

  const params = new URLSearchParams({
    token,
    expires: String(expires),
    preload: 'true',
  });

  if (Number.isFinite(startSeconds) && startSeconds > 0) {
    params.set('start', String(Math.floor(startSeconds)));
  }

  return `https://player.mediadelivery.net/embed/${cleanLibraryId}/${cleanVideoId}?${params.toString()}`;
}
