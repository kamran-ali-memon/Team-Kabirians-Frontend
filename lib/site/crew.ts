'use client';

// Loads the 3D stage when a page needs it, and starts the opening scene at the right moment.
import type { Stage } from './stage';

let loading: Promise<Stage | null> | undefined;
let stage: Stage | null = null;
let cued = false;
let staged: () => void;
const ready = new Promise<void>((resolve) => (staged = resolve));

export const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The stage, or null where WebGL is unavailable: the page then shows plain photographs (html.nogl). */
export const loadStage = () =>
  (loading ??= import('./stage')
    .then((m) => {
      const site = document.querySelector('.tk');
      const font = site ? getComputedStyle(site).getPropertyValue('--font-tk').trim() : '';
      stage = m.createStage(font || 'Archivo');
      return stage;
    })
    .catch((error) => {
      document.documentElement.classList.add('nogl');
      console.warn('3D unavailable', error);
      return null;
    }));

const showTitle = () => document.querySelector('.tk .stage')?.classList.remove('pre');

/** Puts a set on the page once the stage is there; returns the clean-up. */
export function withStage(put: (stage: Stage) => () => void) {
  let off: (() => void) | undefined;
  let gone = false;
  void loadStage().then((s) => {
    if (gone) return;
    try {
      if (s) off = put(s);
    } catch (error) {
      document.documentElement.classList.add('nogl');
      console.warn('3D unavailable', error);
    }
    if (cued) start(s);
    staged();
  });
  return () => {
    gone = true;
    off?.();
  };
}

export const whenStaged = () => ready;

const start = (s: Stage | null) => (s ? s.cue() : showTitle());

/** The opening may start: the event pass has gone, or there was none. */
export function cueIntro() {
  cued = true;
  if (stage || document.documentElement.classList.contains('nogl')) start(stage);
  // on a slow line or phone the words do not wait for the 3D scene
  window.setTimeout(showTitle, 3_500);
}
