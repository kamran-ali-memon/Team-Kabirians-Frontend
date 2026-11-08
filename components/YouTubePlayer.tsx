'use client';

import React from 'react';

interface YouTubePlayerProps {
  videoUrl?: string | null;
  youtubeId?: string | null;
  title?: string;
  className?: string;
  autoPlay?: boolean;
}

export function extractYouTubeId(urlOrId?: string | null): string | null {
  if (!urlOrId || typeof urlOrId !== 'string') return null;
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;

  // If already an 11-char ID without slashes or query
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Matches youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, etc.
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = trimmed.match(regex);
  if (match && match[1]) {
    return match[1];
  }

  return null;
}

export default function YouTubePlayer({
  videoUrl,
  youtubeId,
  title = 'Tournament Athlete Video Footage',
  className = '',
  autoPlay = false,
}: YouTubePlayerProps) {
  const resolvedId = youtubeId || extractYouTubeId(videoUrl);

  if (resolvedId) {
    const embedSrc = `https://www.youtube-nocookie.com/embed/${resolvedId}?rel=0&modestbranding=1&playsinline=1${
      autoPlay ? '&autoplay=1' : ''
    }`;

    return (
      <div className={`aspect-video w-full rounded-xl overflow-hidden bg-black shadow-md border border-slate-800 ${className}`}>
        <iframe
          src={embedSrc}
          title={title}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  // Fallback for legacy direct video links (Cloudinary MP4, WebM, etc.)
  if (videoUrl && (videoUrl.includes('.mp4') || videoUrl.includes('.webm') || videoUrl.includes('cloudinary'))) {
    return (
      <div className={`aspect-video w-full rounded-xl overflow-hidden bg-black shadow-md ${className}`}>
        <video
          src={videoUrl}
          controls
          autoPlay={autoPlay}
          playsInline
          className="w-full h-full object-contain"
        >
          Your browser does not support the video tag.
        </video>
      </div>
    );
  }

  // Fallback for Google Drive preview links
  if (videoUrl && videoUrl.includes('drive.google.com')) {
    const drivePreviewUrl = videoUrl.replace(/\/view(\?.*)?$/, '/preview');
    return (
      <div className={`aspect-video w-full rounded-xl overflow-hidden bg-black shadow-md border border-slate-800 ${className}`}>
        <iframe
          src={drivePreviewUrl}
          title={title}
          className="w-full h-full border-0"
          allow="autoplay"
          allowFullScreen
        />
      </div>
    );
  }

  // Fallback if neither YouTube nor known format
  if (videoUrl) {
    return (
      <div className={`aspect-video w-full rounded-xl overflow-hidden bg-slate-900 shadow-md flex flex-col items-center justify-center p-4 text-center text-white ${className}`}>
        <p className="text-sm font-semibold mb-3">External Video Source</p>
        <a
          href={videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition inline-flex items-center gap-2"
        >
          Watch Video in New Tab
        </a>
      </div>
    );
  }

  return (
    <div className={`aspect-video w-full rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center border border-slate-200 text-slate-400 text-xs font-medium ${className}`}>
      No video available
    </div>
  );
}
