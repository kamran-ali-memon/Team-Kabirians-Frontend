'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Lightbox, { type Viewing } from './Lightbox';
import Pic from './Pic';
import { PHOTOS } from '@/lib/site/content';
import { isCalm } from '@/lib/site/crew';

const SMALL = new Set([0, 1, 2, 17, 20, 21, 55]); // too small a picture for the top of a pile
const PILES = [
  { name: 'All photos', photos: PHOTOS, top: [48, 13, 52].map((n) => PHOTOS.find((p) => p.image === n)!) },
  ...[...new Set(PHOTOS.map((p) => p.category))].map((name) => {
    const photos = PHOTOS.filter((p) => p.category === name);
    return { name, photos, top: photos.filter((p) => !SMALL.has(p.image)).slice(0, 3) };
  }),
];

/** Piles of prints; the chosen pile is dealt onto a dark wall, and the pointer carries the light. */
export default function Archive() {
  const [pile, setPile] = useState(0);
  const [view, setView] = useState<Viewing | null>(null);
  const dealtFrom = useRef<HTMLElement | null>(null);
  const wall = useRef<HTMLDivElement>(null);
  const torch = useRef<HTMLDivElement>(null);
  const { photos } = PILES[pile];

  useLayoutEffect(() => {
    const from = dealtFrom.current;
    dealtFrom.current = null;
    if (!from || isCalm()) return;
    const f = from.firstElementChild!.getBoundingClientRect();
    [...wall.current!.children].slice(0, 16).forEach((card, n) => {
      const r = card.getBoundingClientRect();
      const x = f.left + f.width / 2 - r.left - r.width / 2;
      const y = f.top + f.height / 2 - r.top - Math.min(r.height, 300) / 2;
      card.animate(
        [
          {
            transform: `perspective(1400px) translate(${x}px,${y}px) rotateZ(${n % 2 ? 16 : -16}deg) rotateY(-170deg) scale(.42)`,
            opacity: 0,
          },
          { opacity: 1, offset: 0.2 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 760, delay: n * 50, easing: 'cubic-bezier(.2,.75,.15,1)', fill: 'backwards' },
      );
    });
    const y = torch.current!.getBoundingClientRect().top;
    if (y > innerHeight * 0.72) scrollBy({ top: y - innerHeight * 0.55, behavior: 'smooth' });
  }, [pile]);

  useEffect(() => {
    const el = torch.current!;
    if (isCalm()) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      el.style.setProperty('--mx', `${e.clientX}px`);
      el.style.setProperty('--my', `${e.clientY}px`);
      el.classList.add('on');
    };
    const leave = () => el.classList.remove('on');
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <>
      <div className="band floor">
        <div className="in">
          <div className="piles" role="group" aria-label="Choose a pile of photos">
            {PILES.map((p, i) => (
              <button
                type="button"
                key={p.name}
                aria-pressed={i === pile}
                onClick={(e) => {
                  dealtFrom.current = e.currentTarget;
                  setPile(i);
                }}
              >
                <span className="pl">
                  {[...p.top].reverse().map((t) => (
                    <Pic n={t.image} key={t.image} />
                  ))}
                </span>
                <strong>{p.name}</strong>
                <small>{p.photos.length} photos</small>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="band dark torch" ref={torch}>
        <i />
        <div className="in">
          <div className="gal" ref={wall} key={pile}>
            {photos.map((p, i) => (
              <button type="button" key={p.image} onClick={() => setView({ photos, at: i })}>
                <Pic n={p.image} eager={i < 8} />
                <span>{p.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <Lightbox view={view} onChange={setView} />
    </>
  );
}
