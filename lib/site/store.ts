'use client';

// Events and results in the browser: one copy for all public pages, refreshed every minute.
import { createContext, useContext, useSyncExternalStore } from 'react';
import publicApi from '@/lib/publicApi';
import type { PublicData } from './events';

type State = PublicData & { failed: boolean };

const EMPTY: State = { events: null, results: null, failed: false };
let state = EMPTY;
let seen = '';
let timer: number | undefined;
let fetchedAt = 0;
const listeners = new Set<() => void>();

const set = (next: State) => {
  const now = JSON.stringify(next);
  if (now === seen) return;
  seen = now;
  state = next;
  listeners.forEach((l) => l());
};

const list = (path: string) =>
  publicApi
    .get(path)
    .then((r) => (Array.isArray(r.data?.data) ? r.data.data : null))
    .catch(() => null);

async function refresh() {
  fetchedAt = Date.now();
  const [events, results] = await Promise.all([list('/events/public'), list('/public/results/events')]);
  // a failed refresh keeps what is already on the page
  set({ events: events ?? state.events, results: results ?? state.results, failed: !events || !results });
}

const tick = () => {
  if (!document.hidden && Date.now() - fetchedAt >= 55_000) void refresh();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    tick();
    timer = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    }
  };
}

/** What the server already knew when it made the page. */
export const InitialData = createContext<PublicData>({ events: null, results: null });

export function usePublicData(): State {
  const initial = useContext(InitialData);
  const live = useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );
  return {
    events: live.events ?? initial.events,
    results: live.results ?? initial.results,
    failed: live.failed,
  };
}
