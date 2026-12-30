'use client';

import { useEffect, useRef } from 'react';
import { pic, type Photo } from '@/lib/site/content';

export type Viewing = { photos: Photo[]; at: number };

/** Full-screen photo viewer: arrows, swipe, Escape. */
export default function Lightbox({
  view,
  onChange,
}: {
  view: Viewing | null;
  onChange: (view: Viewing | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipe = useRef<number | null>(null);
  const open = view !== null;

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  const photo = view?.photos[view.at];
  const step = (d: number) =>
    view && onChange({ ...view, at: (view.at + d + view.photos.length) % view.photos.length });

  return (
    <dialog
      className="lb"
      ref={dialog}
      aria-label="Photo viewer"
      onClose={() => onChange(null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
      }}
    >
      {view && photo && (
        <>
          <header>
            <span>
              {photo.category}, {view.at + 1} of {view.photos.length}
            </span>
            <button type="button" aria-label="Close photo" onClick={() => onChange(null)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </button>
          </header>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={photo.image}
            src={pic(photo.image)}
            alt={photo.title}
            draggable={false}
            onPointerDown={(e) => (swipe.current = e.clientX)}
            onPointerCancel={() => (swipe.current = null)}
            onPointerUp={(e) => {
              const d = swipe.current === null ? 0 : e.clientX - swipe.current;
              swipe.current = null;
              if (Math.abs(d) > 40) step(-Math.sign(d));
              else onChange(null);
            }}
          />
          <footer>
            <p aria-live="polite">{photo.title}</p>
            <div>
              <button type="button" aria-label="Previous photo" onClick={() => step(-1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 4l-8 8 8 8" />
                </svg>
              </button>
              <button type="button" aria-label="Next photo" onClick={() => step(1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 4l8 8-8 8" />
                </svg>
              </button>
            </div>
          </footer>
        </>
      )}
    </dialog>
  );
}
