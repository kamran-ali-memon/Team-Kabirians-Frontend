'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { X, ArrowRight, Trophy } from 'lucide-react';
import publicApi from '@/lib/publicApi';

type OpenEvent = { _id: string; title: string; coverImageUrl?: string; registrationOpen?: boolean };

const STORAGE_KEY = 'championshipBannerDismissed';

/**
 * Announcement shown once per session on the home page, and ONLY while an event
 * really has registration open (taken from the API, never hard-coded).
 * It does not close by itself (WCAG 2.2.1); it closes on Escape, backdrop click,
 * "Not now" or the close button, and returns focus to where the user was.
 */
export default function ChampionshipFlashModal() {
  const router = useRouter();
  const pathname = usePathname();
  const [event, setEvent] = useState<OpenEvent | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (pathname !== '/') return;
    if (window.sessionStorage.getItem(STORAGE_KEY)) return;

    let cancelled = false;
    let timer: number | undefined;
    publicApi
      .get('/events/public')
      .then((res) => {
        const list: OpenEvent[] = Array.isArray(res.data?.data) ? res.data.data : [];
        const open = list.find((e) => e.registrationOpen === true);
        if (!open || cancelled) return;
        setEvent(open);
        timer = window.setTimeout(() => {
          previousFocus.current = document.activeElement as HTMLElement | null;
          setIsOpen(true);
        }, 800);
      })
      .catch(() => {
        /* no announcement if the API is unavailable */
      });
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [pathname]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    window.sessionStorage.setItem(STORAGE_KEY, 'true');
    previousFocus.current?.focus?.();
  }, []);

  const goToEvents = useCallback(() => {
    handleClose();
    router.push('/events');
  }, [handleClose, router]);

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
        return;
      }
      // Keep keyboard focus inside the dialog
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>('button, a[href]');
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [isOpen, handleClose]);

  if (!isOpen || !event) return null;

  const banner = event.coverImageUrl || '/assets/championship-flash-banner.jpg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 animate-in fade-in"
      onClick={handleClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="championship-title"
        className="relative bg-[#0B132B] rounded-2xl sm:rounded-3xl max-w-xl sm:max-w-2xl lg:max-w-3xl w-full max-h-[calc(100dvh-1.5rem)] overflow-y-auto border border-slate-800 shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 bg-[#0F172A] border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="w-8 h-8 rounded-lg bg-red-600/15 border border-red-500/30 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 text-red-400" />
            </span>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-white leading-tight">Tournament announcement</p>
              <p className="text-xs font-semibold text-slate-300 leading-tight mt-0.5">Pakistan Taekwondo Lovers</p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Close announcement"
            className="inline-flex h-11 w-11 items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer"
          >
            <X aria-hidden="true" className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={goToEvents}
          className="relative block aspect-[2/1] w-full bg-slate-950 cursor-pointer group overflow-hidden"
          aria-label={`View ${event.title} on the events page`}
        >
          <Image
            src={banner}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 900px"
            className="object-cover motion-safe:group-hover:scale-[1.02] transition-transform duration-300"
          />
        </button>

        <div className="p-4 sm:p-5 bg-[#0F172A] border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 id="championship-title" className="text-base font-black text-white leading-snug">
              {event.title}
            </h2>
            <p className="text-sm text-slate-300 font-medium mt-0.5">Registration is open</p>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 sm:flex-none min-h-11 px-4 text-sm font-bold text-slate-200 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={goToEvents}
              className="flex-1 sm:flex-none min-h-11 px-5 bg-[#C81E2C] hover:bg-red-800 text-white text-sm font-black rounded-xl transition flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              <span>View event</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
