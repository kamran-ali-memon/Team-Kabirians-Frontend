'use client';

import { useEffect, useRef, useState } from 'react';
import Lightbox, { type Viewing } from './Lightbox';
import { MOMENTS, pic } from '@/lib/site/content';
import { isCalm } from '@/lib/site/crew';

const N = MOMENTS.length;
const mod = (x: number) => ((x % N) + N) % N;
/** Shortest way round the wall, from -N/2 to N/2. */
const wrap = (d: number) => mod(d + N / 2) - N / 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** A curved wall of photos that moves on every 3 seconds and never ends. */
export default function Moments() {
  const wall = useRef<HTMLDivElement>(null);
  const step = useRef<(d: number) => void>(() => {});
  const [at, setAt] = useState(0);
  const [view, setView] = useState<Viewing | null>(null);

  useEffect(() => {
    const flow = wall.current!;
    const cards = [...flow.children] as HTMLElement[];
    const shown: boolean[] = [];
    const calm = isCalm();
    let pos = 0;
    let want = 0;
    let raf = 0;
    let last = 0;
    let near = false;
    let inView = false;
    let since = 0;
    let dragged = false;
    let grab: { x: number; pos: number; id: number; moved: boolean } | null = null;

    const place = () => {
      const w = cards[0].offsetWidth;
      if (!w) return;
      cards.forEach((card, i) => {
        const d = wrap(i - pos);
        const a = Math.abs(d);
        const s = Math.sign(d);
        const n = Math.min(1, a);
        const m = Math.max(0, a - 1);
        const img = card.firstElementChild as HTMLImageElement;
        if (near && a < 4.2 && !img.getAttribute('src')) img.src = pic(MOMENTS[i].image);
        const on = a < 3.2;
        if (on !== shown[i]) {
          shown[i] = on;
          card.style.visibility = on ? 'visible' : 'hidden';
          card.style.willChange = on ? 'transform' : '';
        }
        if (!on) return;
        card.style.transform = `translate(-50%,0) translate3d(${(s * w * (0.75 * n + 0.44 * m)).toFixed(1)}px,0,${(-w * (0.12 * n + 0.2 * m)).toFixed(1)}px) rotateY(${(-s * (44 * n + 7 * Math.min(2, m))).toFixed(2)}deg)`;
        img.style.opacity = (1 - 0.45 * n - 0.14 * m).toFixed(3); // over black: darker, and cheaper than a filter
        card.style.opacity = clamp((3.2 - a) * 2).toFixed(2);
        card.style.zIndex = String(20 - Math.round(a * 4));
        const tab = a < 0.5 ? 0 : -1;
        if (card.tabIndex !== tab) card.tabIndex = tab;
      });
    };
    const glide = (now: number) => {
      raf = 0;
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
      last = now;
      if (!grab) {
        pos += (want - pos) * (1 - Math.exp(-dt * 6.2));
        if (Math.abs(want - pos) < 0.0008) {
          pos = want = mod(want);
          place();
          return;
        }
      }
      place();
      raf = requestAnimationFrame(glide);
    };
    const move = () => {
      if (calm) {
        pos = want = mod(want);
        place();
      } else if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(glide);
      }
    };
    const go = (d: number) => {
      want = Math.round(want) + d;
      since = 0;
      setAt(mod(Math.round(want)));
      move();
    };
    step.current = go;

    const listeners = new AbortController();
    const { signal } = listeners;
    flow.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.button) grab = { x: e.clientX, pos, id: e.pointerId, moved: false };
      },
      { signal },
    );
    flow.addEventListener(
      'pointermove',
      (e) => {
        if (!grab || e.pointerId !== grab.id) return;
        const d = e.clientX - grab.x;
        if (!grab.moved) {
          if (Math.abs(d) < 8) return;
          grab.moved = true;
          flow.setPointerCapture(e.pointerId);
        }
        want = pos = grab.pos - d / (cards[0].offsetWidth * 0.75);
        place();
      },
      { signal },
    );
    for (const type of ['pointerup', 'pointercancel'] as const)
      flow.addEventListener(
        type,
        (e) => {
          if (!grab || e.pointerId !== grab.id) return;
          const g = grab;
          grab = null;
          if (!g.moved) return;
          dragged = true;
          window.setTimeout(() => (dragged = false), 50);
          const d = e.clientX - g.x;
          want = Math.abs(pos - g.pos) < 0.5 && Math.abs(d) > 40 ? Math.round(g.pos) - Math.sign(d) : Math.round(pos);
          go(0);
        },
        { signal },
      );
    flow.addEventListener(
      'click',
      (e) => {
        const card = (e.target as Element).closest('button');
        if (!card || dragged) return;
        const i = cards.indexOf(card);
        const d = Math.round(wrap(i - want));
        if (d) go(d);
        else setView({ photos: MOMENTS, at: i });
      },
      { signal },
    );

    const seen = new IntersectionObserver(([e]) => (inView = e.isIntersecting), { threshold: 0.25 });
    seen.observe(flow);
    const close = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near = true;
        close.disconnect();
        place();
      },
      { rootMargin: '900px 0px' },
    );
    close.observe(flow);
    const sized = new ResizeObserver(place);
    sized.observe(flow);

    let tick = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const d = Math.min(400, now - tick);
      tick = now;
      if (calm || !inView || grab || document.hidden || document.querySelector('dialog[open]')) return;
      if ((since += d) >= 3000) go(1);
    }, 60);
    return () => {
      listeners.abort();
      seen.disconnect();
      close.disconnect();
      sized.disconnect();
      window.clearInterval(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div
        className="flow"
        ref={wall}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Photo highlights"
        onKeyDown={(e) => {
          const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (!d) return;
          e.preventDefault();
          step.current(d);
        }}
      >
        {MOMENTS.map((p) => (
          <button type="button" key={p.image} aria-label={p.title}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the address is set when the photo comes near */}
            <img alt="" draggable={false} decoding="async" />
          </button>
        ))}
      </div>
      <div className="reel">
        <p>{MOMENTS[at].title}</p>
        <p>
          {at + 1} of {N}
        </p>
      </div>
      <Lightbox view={view} onChange={setView} />
    </>
  );
}
