'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { X, ArrowRight, Trophy } from 'lucide-react';

const DURATION_MS = 5000; // 5 seconds display

export default function ChampionshipFlashModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [remainingMs, setRemainingMs] = useState(DURATION_MS);
  const [isPaused, setIsPaused] = useState(false);

  const isPausedRef = useRef(false);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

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

  if (!isOpen) {
    return null;
  }

  const progressPercent = Math.max(0, Math.min(100, (remainingMs / DURATION_MS) * 100));
  const remainingSeconds = Math.max(1, Math.ceil(remainingMs / 1000));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs transition-opacity duration-300 select-none animate-in fade-in"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Official Championship Announcement"
    >
      <div
        className="relative bg-[#0B132B] rounded-2xl sm:rounded-3xl max-w-xl sm:max-w-2xl lg:max-w-3xl w-full border border-slate-800 shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Clean Header Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[#0F172A] border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-red-600/15 border border-red-500/30 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 text-[#E63946]" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-white leading-tight">
                Official Tournament Notice
              </p>
              <p className="text-[10px] font-semibold text-slate-400 leading-none mt-0.5">
                Pakistan Taekwondo Lovers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums hidden sm:inline-block">
              {isPaused ? 'Paused' : `Auto-close in ${remainingSeconds}s`}
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close notification"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clickable Championship Poster */}
        <div
          onClick={handleRedirectToEvents}
          className="relative aspect-[2/1] w-full bg-slate-950 cursor-pointer group overflow-hidden"
          title="Click to view championship details & register"
        >
          <Image
            src="/assets/championship-flash-banner.jpg"
            alt="4th Online International Taekwondo Lovers Championship 2026-2027"
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 900px"
            priority
            className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />

          {/* Clean Hover Overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
            <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-[#E63946] text-white font-bold text-xs sm:text-sm tracking-wide px-5 py-2.5 rounded-full shadow-xl flex items-center gap-2">
              <span>View Tournament Details</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Action Bar */}
        <div className="p-4 sm:p-5 bg-[#0F172A] border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-black text-white leading-snug">
              4th Online International Championship 2026–2027
            </h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Official Registrations Open • Kukkiwon & International Rules
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={handleRedirectToEvents}
              className="flex-1 sm:flex-none px-5 py-2.5 bg-[#E63946] hover:bg-red-700 active:bg-red-800 text-white text-xs font-black tracking-wide rounded-xl transition flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              <span>View in Events</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Smooth Countdown Progress Bar */}
        <div className="h-1 w-full bg-slate-900">
          <div
            className="h-full bg-[#E63946] transition-all duration-75"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
