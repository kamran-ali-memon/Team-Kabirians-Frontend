'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Cover from './Cover';
import Pic from './Pic';
import { cueIntro, isCalm, whenStaged } from '@/lib/site/crew';
import {
  categoryCount,
  coverOf,
  formatDay,
  isAhead,
  isOpen,
  sentenceCase,
  sortEvents,
  type PublicEvent,
} from '@/lib/site/events';
import { usePublicData } from '@/lib/site/store';

const STORAGE_KEY = 'championshipBannerDismissed';
// pages where the visitor already has the event in view, or came for something else
const QUIET = /^\/(events|login|register|forgot-password|reset-password|privacy|terms-of-service)(\/|$)/;

let opened = false; // the site opens once per visit, however many pages follow

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const remember = () => {
  try {
    sessionStorage.setItem(STORAGE_KEY, 'true');
  } catch {}
};
const dismissed = () => {
  try {
    return Boolean(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
};

/** Lets the pass drop in on its lanyard. It hangs, so it swings and spins when pulled. */
function hangPass(pass: HTMLDialogElement, hang: HTMLElement, card: HTMLElement, onLeave: () => void) {
  const calm = isCalm();
  const b = { y: -1.3, vy: 0, s: 0.3, vs: 0, w: Math.PI * 2, vw: 0, x: 0, px: 0, py: 0 };
  let leaving = false;
  let gone = false;
  let over = false;
  let dragged = false;
  let grab: { x: number; x0: number } | null = null;
  let raf = 0;
  let last = performance.now();

  const done = () => {
    if (gone) return;
    gone = true;
    cancelAnimationFrame(raf);
    if (pass.open) pass.close();
    if (!leaving) onLeave();
  };
  const lift = () => {
    if (gone || leaving) return;
    if (calm) return done();
    leaving = true;
    onLeave(); // the opening scene starts while the pass is still on its way up
    b.vy = 0.3;
    grab = null;
    pass.classList.add('up');
  };
  const swing = (now: number) => {
    let left = Math.min(0.25, (now - last) / 1000 || 0.016);
    last = now;
    // small even steps, so a slow phone sees the same drop in the same time
    while (left > 0) {
      const dt = Math.min(0.016, left);
      left -= dt;
      if (leaving) {
        b.vy -= 12 * dt;
        b.vs += b.s * 6 * dt;
      } else b.vy += (-b.y * 62 - b.vy * 11.5) * dt;
      b.y += b.vy * dt;
      if (leaving && b.y < -1.25) return done();
      if (over) {
        b.vs *= 0.86;
        b.vw *= 0.86;
      } else if (grab) {
        b.vs *= 0.9;
        b.vw *= 0.95;
      } else {
        b.vs += (-b.s * 15 - b.vs * 2.5) * dt;
        b.vw += ((b.px * 0.16 - b.w) * 13 - b.vw * 5.4) * dt;
      }
      b.s += b.vs * dt;
      b.w += b.vw * dt;
      b.x += (-b.py * 0.09 - b.x) * Math.min(1, dt * 5);
    }
    hang.style.transform = `translateY(${(b.y * 100).toFixed(2)}vh) rotateZ(${b.s.toFixed(4)}rad)`;
    card.style.transform = `rotateX(${b.x.toFixed(4)}rad) rotateY(${b.w.toFixed(4)}rad)`;
    pass.style.setProperty('--f', `${(104 - Math.abs(Math.sin(b.w)) * 118 - Math.abs(b.s) * 70).toFixed(1)}%`);
    raf = requestAnimationFrame(swing);
  };

  const off = new AbortController();
  const { signal } = off;
  const within = (e: Event, selector: string) => (e.target as Element).closest?.(selector);
  pass.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault();
      lift();
    },
    { signal },
  );
  // Escape pressed twice, or any other way the browser closes a dialog
  pass.addEventListener(
    'close',
    () => {
      if (!pass.open) done();
    },
    { signal },
  );
  pass.addEventListener(
    'click',
    (e) => {
      if (dragged) {
        dragged = false;
        e.preventDefault();
      } else if (!within(e, '.card') || within(e, '.shut')) lift();
      else if (within(e, 'a')) done();
    },
    { signal, capture: true },
  );
  pass.addEventListener(
    'pointermove',
    (e) => {
      const touch = e.pointerType === 'touch';
      over = !dragged && !touch && Boolean(within(e, 'a,button'));
      b.px = touch ? 0 : (e.clientX / innerWidth) * 2 - 1;
      b.py = touch ? 0 : (e.clientY / innerHeight) * 2 - 1;
      if (!grab) return;
      const d = e.clientX - grab.x;
      if (!dragged && Math.abs(d) < 6) return;
      dragged = true;
      hang.setPointerCapture?.(e.pointerId);
      b.s += (clamp(-(e.clientX - grab.x0) / 900, -0.42, 0.42) - b.s) * 0.35;
      b.vw = d * 0.35;
      b.w += d * 0.011;
      grab.x = e.clientX;
    },
    { signal },
  );
  hang.addEventListener(
    'pointerdown',
    (e) => {
      if (calm || leaving || e.button || !within(e, '.card')) return;
      dragged = false;
      grab = { x: e.clientX, x0: e.clientX };
    },
    { signal },
  );
  for (const type of ['pointerup', 'pointercancel'] as const)
    pass.addEventListener(
      type,
      () => {
        grab = null;
        if (dragged) window.setTimeout(() => (dragged = false), 60);
      },
      { signal },
    );
  hang.addEventListener('dragstart', (e) => e.preventDefault(), { signal });

  if (!calm) {
    hang.style.transform = 'translateY(-130vh)';
    raf = requestAnimationFrame(swing);
  }
  pass.showModal();
  return () => {
    off.abort();
    done();
  };
}

/** Announces an event with open registration: once per session, when the site opens. */
export default function EventPass() {
  const pathname = usePathname();
  const { events } = usePublicData();
  const known = useRef(events);
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const pass = useRef<HTMLDialogElement>(null);
  const hang = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    known.current = events;
  }, [events]);

  useEffect(() => {
    if (opened) return cueIntro();
    let gone = false;
    const skip = QUIET.test(pathname) || dismissed();
    void (async () => {
      const find = () => (skip ? undefined : sortEvents(known.current ?? []).find(isOpen));
      // the poster loads while the 3D stage is being built; neither holds the page up for long
      const poster = new Image();
      const first = find();
      if (first) poster.src = coverOf(first);
      await Promise.race([
        Promise.all([pathname === '/' ? whenStaged() : wait(250), first && poster.decode().catch(() => {})]),
        wait(900),
      ]);
      const deadline = Date.now() + 1000;
      while (!skip && !gone && !known.current && Date.now() < deadline) await wait(50);
      const next = find();
      if (gone) return;
      opened = true;
      if (next) setEvent(next);
      else cueIntro();
    })();
    return () => {
      gone = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (!event || !pass.current || !hang.current || !card.current) return;
    const off = hangPass(pass.current, hang.current, card.current, () => {
      remember();
      cueIntro();
    });
    card.current.querySelector<HTMLElement>('.face')?.focus({ preventScroll: true });
    return off;
  }, [event]);

  if (!event) return null;
  const count = categoryCount(event);
  const dates = [
    ['Event date', event.eventDate],
    ['Deadline', event.standardDeadline],
    ['Late fee starts', event.lateFeeStartDate],
  ].filter(([, date]) => isAhead(date));

  return (
    <dialog className="pass" ref={pass} aria-labelledby="passT">
      <div className="hang" ref={hang}>
        <div className="strap" aria-hidden="true">
          <i />
          <i />
        </div>
        <div className="card" ref={card}>
          <div className="face" id="passF" tabIndex={-1}>
            <button type="button" className="shut" aria-label="Close event pass">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </button>
            <p className="hd">Registration is open</p>
            <Cover event={event} eager />
            <div className="bd">
              <h2 id="passT">{event.title}</h2>
              <p className="bits">
                <span>{sentenceCase(event.eventType || 'Event')}</span>
                {count > 0 && <span>{count} categories</span>}
              </p>
              {dates.length > 0 && (
                <dl>
                  {dates.map(([label, date]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{formatDay(date)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="row">
                <Link className="btn" href="/login">
                  Register now
                </Link>
                <Link className="btn b" href="/events">
                  Event details
                </Link>
              </div>
            </div>
          </div>
          <div className="face back" aria-hidden="true">
            <Pic n={59} eager />
            <b>Team Kabirians</b>
            <span>Event pass</span>
          </div>
        </div>
      </div>
    </dialog>
  );
}
