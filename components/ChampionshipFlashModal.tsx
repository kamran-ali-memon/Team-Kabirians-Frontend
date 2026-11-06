'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { X, ArrowRight, Trophy, Sparkles } from 'lucide-react';

const DURATION_MS = 4500; // 4.5 seconds (within user's requested 3 to 5 sec)

export default function ChampionshipFlashModal() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);
  const [isPaused, setIsPaused] = useState(false);

  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  const handleClose = useCallback(() => {
    setIsOpen(false);
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('championshipBannerDismissed', 'true');
    }
  }, []);

  const handleRedirectToEvents = useCallback(() => {
    handleClose();
    router.push('/events');
  }, [handleClose, router]);

  useEffect(() => {
    setMounted(true);

    const onShowEvent = () => {
      // Don't show again if already dismissed in this session
      const dismissed = window.sessionStorage.getItem('championshipBannerDismissed');
      if (dismissed) return;

      // Small delay so free class modal transition finishes smoothly
      window.setTimeout(() => {
        setRemainingMs(DURATION_MS);
        setIsOpen(true);
      }, 350);
    };

    window.addEventListener('showChampionshipBanner', onShowEvent);

    // Fallback: If free class was already dismissed on a previous page load in this session
    // but the championship banner hasn't been shown yet, display it after a brief delay.
    const freeClassDismissed = window.sessionStorage.getItem('freeClassDismissed');
    const championshipDismissed = window.sessionStorage.getItem('championshipBannerDismissed');
    let fallbackTimer: number | undefined;

    if (freeClassDismissed && !championshipDismissed) {
      fallbackTimer = window.setTimeout(() => {
        setRemainingMs(DURATION_MS);
        setIsOpen(true);
      }, 1200);
    }

    return () => {
      window.removeEventListener('showChampionshipBanner', onShowEvent);
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
    };
  }, []);

  // Countdown timer with pause-on-hover functionality
  useEffect(() => {
    if (!isOpen) return;

    const intervalStep = 50;
    const timer = window.setInterval(() => {
      if (isPausedRef.current) return;

      setRemainingMs((prev) => {
        if (prev <= intervalStep) {
          window.clearInterval(timer);
          handleClose();
          return 0;
        }
        return prev - intervalStep;
      });
    }, intervalStep);

    // Handle ESC key press
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!mounted || !isOpen) {
    return null;
  }

  const progressPercent = Math.max(0, Math.min(100, (remainingMs / DURATION_MS) * 100));
  const remainingSeconds = Math.max(1, Math.ceil(remainingMs / 1000));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm transition-opacity duration-300 select-none animate-in fade-in"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Championship Announcement"
    >
      <div
        className="relative bg-[#0d1117] rounded-3xl max-w-xl sm:max-w-2xl lg:max-w-3xl w-full border border-red-500/30 shadow-[0_0_50px_rgba(220,38,38,0.3)] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Top Header Strip */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-[#161b22] border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-red-400">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="truncate">Upcoming Championship Announcement</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-slate-400 hidden sm:inline-block">
              {isPaused ? 'Paused' : `Closing in ${remainingSeconds}s`}
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close announcement"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clickable Banner Poster */}
        <div
          onClick={handleRedirectToEvents}
          className="relative aspect-[2/1] w-full bg-black cursor-pointer group overflow-hidden"
          title="Click to view championship details & register"
        >
          <Image
            src="/assets/championship-flash-banner.jpg"
            alt="4th Online International Taekwondo Lovers Championship 2026-2027"
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 900px"
            priority
            className="object-cover group-hover:scale-[1.015] transition-transform duration-300"
          />

          {/* Hover highlight badge */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
            <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-red-600/95 text-white font-black text-xs sm:text-sm uppercase tracking-wider px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 backdrop-blur-xs">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Click to open Events Tab</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Bottom Action Strip */}
        <div className="p-3 sm:p-4 bg-[#161b22] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-300 font-semibold text-center sm:text-left">
            🥋 4th Online International Championship 2026-2027 • Registrations Open
          </p>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition cursor-pointer"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleRedirectToEvents}
              className="flex-1 sm:flex-none px-5 py-2.5 bg-[#DC2626] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg cursor-pointer hover:shadow-red-900/40"
            >
              <span>View in Events</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Animated Countdown Progress Bar at Bottom */}
        <div className="h-1 w-full bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-red-600 via-amber-400 to-red-600 transition-all duration-75"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}

