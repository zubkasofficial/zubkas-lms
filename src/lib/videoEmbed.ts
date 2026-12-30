/**
 * Helpers for turning admin-pasted video URLs (or Bunny embed snippets)
 * into embeddable player URLs per source.
 */

export type VideoSourceKey = 'bunny' | 'vimeo' | 'youtube';

export interface VideoEntry {
  key: VideoSourceKey;
  label: string;
  /** Embed URL safe for an <iframe src>. */
  embedUrl: string;
  /** Watch URL for "Open in new tab" (null for Bunny). */
  watchUrl: string | null;
}

/** Extract a clean src URL from a pasted <iframe> snippet; pass through otherwise. */
export function extractUrl(raw: string): string {
  const value = raw.trim();
  if (!value) return '';
  const match = value.match(/<iframe[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
  if (match) return match[1].trim();
  // Strip surrounding quotes if the value was pasted wrapped in them.
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1).trim();
  }
  return value;
}

function youtubeEmbed(url: string): string | null {
  const id =
    url.match(/youtu\.be\/([\w-]{6,})/i)?.[1] ??
    url.match(/youtube\.com\/watch\?(?:.*&)?v=([\w-]{6,})/i)?.[1] ??
    url.match(/youtube\.com\/embed\/([\w-]{6,})/i)?.[1] ??
    url.match(/youtube\.com\/shorts\/([\w-]{6,})/i)?.[1] ??
    url.match(/youtube\.com\/live\/([\w-]{6,})/i)?.[1];
  return id ? `https://www.youtube.com/embed/${id}` : null;
}

function vimeoEmbed(url: string): string | null {
  const id = url.match(/player\.vimeo\.com\/video\/(\d+)/i)?.[1] ??
    url.match(/vimeo\.com\/(?:video\/)?(\d+)/i)?.[1];
  return id ? `https://player.vimeo.com/video/${id}` : null;
}

function bunnyEmbed(url: string): string | null {
  // Accept both iframe.mediadelivery.net and player.mediadelivery.net embed URLs.
  if (/(?:iframe|player)\.mediadelivery\.net\/embed\//i.test(url)) return url;
  // Direct Bunny playback URL (e.g. .../play/<libraryId>/<videoId>) → embed form.
  const m = url.match(/mediadelivery\.net\/(?:play|embed)\/([\w-]+)\/([\w-]+)/i);
  return m ? `https://iframe.mediadelivery.net/embed/${m[1]}/${m[2]}` : null;
}

/** Classify a raw URL by source; 'generic' means a usable but unrecognized URL. */
export function classifyVideoUrl(
  url: string,
): VideoSourceKey | 'generic' | null {
  if (!url) return null;
  if (bunnyEmbed(url)) return 'bunny';
  if (vimeoEmbed(url)) return 'vimeo';
  if (youtubeEmbed(url)) return 'youtube';
  return /^https?:\/\//i.test(url) ? 'generic' : null;
}

/**
 * Build the list of videos available on a topic, in display order.
 * Falls back to the legacy generic `video_url` when set, classifying it by
 * hostname (Bunny / Vimeo / YouTube / Generic).
 */
export function getTopicVideos(topic: {
  bunny_url: string | null;
  vimeo_url: string | null;
  youtube_url: string | null;
  video_url: string | null;
}): VideoEntry[] {
  const entries: VideoEntry[] = [];

  const bunnyRaw = extractUrl(topic.bunny_url ?? '');
  if (bunnyRaw) {
    const embed = bunnyEmbed(bunnyRaw);
    if (embed) {
      entries.push({ key: 'bunny', label: 'Bunny Stream', embedUrl: embed, watchUrl: null });
    } else if (/^https?:\/\//i.test(bunnyRaw)) {
      // Unknown Bunny URL shape — still let it play rather than hiding the video.
      entries.push({ key: 'bunny', label: 'Bunny Stream', embedUrl: bunnyRaw, watchUrl: null });
    }
  }

  const vimeoRaw = extractUrl(topic.vimeo_url ?? '');
  if (vimeoRaw) {
    const embed = vimeoEmbed(vimeoRaw) ?? vimeoRaw;
    entries.push({ key: 'vimeo', label: 'Vimeo', embedUrl: embed, watchUrl: vimeoRaw });
  }

  const youtubeRaw = extractUrl(topic.youtube_url ?? '');
  if (youtubeRaw) {
    const embed = youtubeEmbed(youtubeRaw);
    if (embed) {
      entries.push({ key: 'youtube', label: 'YouTube', embedUrl: embed, watchUrl: youtubeRaw });
    }
  }

  // Legacy fallback: classify the generic video URL if no matching source was set.
  const legacy = extractUrl(topic.video_url ?? '');
  if (legacy && !entries.some((e) => e.embedUrl === legacy)) {
    if (!topic.bunny_url && bunnyEmbed(legacy)) {
      entries.unshift({ key: 'bunny', label: 'Bunny Stream', embedUrl: bunnyEmbed(legacy)!, watchUrl: null });
    } else if (!topic.vimeo_url && vimeoEmbed(legacy)) {
      entries.unshift({ key: 'vimeo', label: 'Vimeo', embedUrl: vimeoEmbed(legacy) ?? legacy, watchUrl: legacy });
    } else if (!topic.youtube_url && youtubeEmbed(legacy)) {
      entries.push({ key: 'youtube', label: 'YouTube', embedUrl: youtubeEmbed(legacy)!, watchUrl: legacy });
    } else if (entries.length === 0) {
      entries.push({ key: 'vimeo', label: 'Video', embedUrl: legacy, watchUrl: legacy });
    }
  }

  return entries;
}

/** True when the string looks like a playable iframe-able video URL. */
export function hasPlayableVideo(
  topic: Parameters<typeof getTopicVideos>[0],
): boolean {
  return getTopicVideos(topic).length > 0;
}
