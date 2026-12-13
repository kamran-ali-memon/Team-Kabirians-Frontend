'use client';

import React from 'react';

export interface UniversalAthletePlayerProps {
  videoUrl?: string | null;
  videoProvider?: 'cloudflare_r2' | 'youtube' | 'cloudinary' | string | null;
  youtubeId?: string | null;
  title?: string;
  className?: string;
  autoPlay?: boolean;
}

/**
 * Robust 11-character YouTube ID extractor.
 * Handles bare 11-char IDs, standard watch URLs, youtu.be, shorts, live, and embed URLs.
 */
export function extractYouTubeId(urlOrId?: string | null): string | null {
  if (!urlOrId || typeof urlOrId !== 'string') return null;
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  const regex =
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = trimmed.match(regex);
  return match && match[1] ? match[1] : null;
}

/**
 * Extracts and formats Google Drive preview URL for iframe embedding.
 */
export function getGoogleDriveEmbedUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const fileIdMatch = trimmed.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/i);
  if (fileIdMatch && fileIdMatch[1]) {
    return `https://drive.google.com/file/d/${fileIdMatch[1]}/preview`;
  }
  return null;
}

/**
 * Normalizes any external video URL to an absolute HTTPS URL.
 */
export function getSafeExternalVideoUrl(url?: string | null, ytId?: string | null): string {
  if (ytId) {
    return `https://www.youtube.com/watch?v=${ytId}`;
  }
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  const detectedYtId = extractYouTubeId(trimmed);
  if (detectedYtId) {
    return `https://www.youtube.com/watch?v=${detectedYtId}`;
  }

  const driveMatch = trimmed.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/i);
  if (driveMatch && driveMatch[1]) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/view`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export default function UniversalAthletePlayer({
  videoUrl,
  videoProvider,
  youtubeId,
  title = 'Tournament Athlete Video Footage',
  className = '',
  autoPlay = true,
}: UniversalAthletePlayerProps) {
  const isYouTubeUrl =
    typeof videoUrl === 'string' && /(?:youtube\.com|youtu\.be)/i.test(videoUrl);
  const resolvedId =
    extractYouTubeId(youtubeId) ||
    (videoProvider === 'youtube' || isYouTubeUrl ? extractYouTubeId(videoUrl) : null);

  const driveEmbedUrl = getGoogleDriveEmbedUrl(videoUrl);
  const safeExternalUrl = getSafeExternalVideoUrl(videoUrl, resolvedId);

  // 1. YouTube Provider (or youtube.com / youtu.be URL)
  if ((videoProvider === 'youtube' || isYouTubeUrl || Boolean(youtubeId)) && resolvedId) {
    const embedSrc = `https://www.youtube-nocookie.com/embed/${resolvedId}?${
      autoPlay ? 'autoplay=1&' : ''
    }rel=0&modestbranding=1`;

    return (
      <div
        className={`aspect-video w-full rounded-xl overflow-hidden bg-black shadow-md border border-slate-800 ${className}`}
      >
        <iframe
          src={embedSrc}
          title={title}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  // 2. Google Drive preview iframe
  if (driveEmbedUrl) {
    return (
      <div
        className={`aspect-video w-full rounded-xl overflow-hidden bg-black shadow-md border border-slate-800 ${className}`}
      >
        <iframe
          src={driveEmbedUrl}
          title={title}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }

  // 3. Direct HTML5 Video for Cloudflare R2, Cloudinary, or direct video file URLs
  const cleanPath = safeExternalUrl.split('?')[0].toLowerCase();
  const isDirectVideo =
    Boolean(safeExternalUrl) &&
    (videoProvider === 'cloudflare_r2' ||
      videoProvider === 'cloudinary' ||
      cleanPath.endsWith('.mp4') ||
      cleanPath.endsWith('.webm') ||
      cleanPath.endsWith('.mov') ||
      cleanPath.endsWith('.m4v') ||
      safeExternalUrl.includes('cloudinary.com') ||
      safeExternalUrl.includes('/video/upload/') ||
      safeExternalUrl.includes('.r2.dev') ||
      safeExternalUrl.includes('.r2.cloudflarestorage.com'));

  if (isDirectVideo) {
    return (
      <video
        controls
        playsInline
        preload="metadata"
        autoPlay={autoPlay}
        src={safeExternalUrl}
        className={`w-full aspect-video rounded-xl bg-black ${className}`}
      >
        Your browser does not support the video tag.
      </video>
    );
  }

  // 4. Safe fallback for other external video URLs
  if (safeExternalUrl) {
    return (
      <div
        className={`aspect-video w-full rounded-xl overflow-hidden bg-slate-900 shadow-md flex flex-col items-center justify-center p-6 text-center text-white ${className}`}
      >
        <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-purple-400 mb-3 border border-slate-700">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <p className="text-sm font-bold text-white mb-1">External Video Resource</p>
        <p className="text-xs text-slate-400 mb-4 max-w-sm truncate">{safeExternalUrl}</p>
        <a
          href={safeExternalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-2 shadow-sm"
        >
          <span>Watch Video in New Tab</span>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        </a>
      </div>
    );
  }

  // 5. Empty state
  return (
    <div
      className={`aspect-video w-full rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-400 text-xs font-medium ${className}`}
    >
      No video available
    </div>
  );
}
