'use client';

import { useEffect, useMemo, useState } from 'react';
import { Medal } from 'lucide-react';
import ResultCardCanvas from '@/components/ResultCardCanvas';
import publicApi from '@/lib/publicApi';
import { cardDivision, type PublicResultCard } from '@/lib/resultCards';

const REFRESH_MS = 60_000;
const PAGE_SIZE = 12;
const WHOLE_CATEGORY = 'Whole category';
const NO_POOL = 'No pool';

/** Published result cards (of one event when eventId is given), refreshed every minute. */
export function usePublishedResultCards(eventId?: string) {
  const [cards, setCards] = useState<PublicResultCard[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await publicApi.get('/results/cards', { params: eventId ? { eventId } : {} });
        if (!active) return;
        setCards(Array.isArray(res.data?.data) ? res.data.data : []);
        setStatus('ready');
      } catch {
        // Keep showing cards that already loaded when a refresh fails.
        if (active) setStatus((current) => (current === 'ready' ? 'ready' : 'error'));
      }
    };
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, REFRESH_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [eventId]);

  return { cards, status };
}

const divisionOf = (card: PublicResultCard) => cardDivision(card.subCategory) || WHOLE_CATEGORY;
const poolOf = (card: PublicResultCard) => (card.pool ? `Pool ${card.pool}` : NO_POOL);
const unique = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-bold text-black/65">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-full rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold"
      >
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const asOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

/** Browsable grid of published result cards, filtered by event, category, division and pool. */
export default function PublishedResultCards({
  cards,
  status,
}: {
  cards: PublicResultCard[];
  status: 'loading' | 'ready' | 'error';
}) {
  const [picked, setPicked] = useState({ event: '', category: '', division: '', pool: '' });
  const [visible, setVisible] = useState(PAGE_SIZE);

  // Each list only offers what exists under the choices before it; a choice that no longer exists means "All".
  const view = useMemo(() => {
    const events = [...new Map(cards.map((c) => [c.event._id, c.event.title])).entries()].map(([value, label]) => ({
      value,
      label,
    }));
    const event = events.some((e) => e.value === picked.event) ? picked.event : '';
    const inEvent = event ? cards.filter((c) => c.event._id === event) : cards;

    const categories = unique(inEvent.map((c) => c.categoryName));
    const category = categories.includes(picked.category) ? picked.category : '';
    const inCategory = category ? inEvent.filter((c) => c.categoryName === category) : inEvent;

    const divisions = unique(inCategory.map(divisionOf));
    const division = divisions.includes(picked.division) ? picked.division : '';
    const inDivision = division ? inCategory.filter((c) => divisionOf(c) === division) : inCategory;

    const pools = unique(inDivision.map(poolOf));
    const pool = pools.includes(picked.pool) ? picked.pool : '';
    const shown = (pool ? inDivision.filter((c) => poolOf(c) === pool) : inDivision)
      .slice()
      .sort(
        (a, b) =>
          a.categoryName.localeCompare(b.categoryName) ||
          divisionOf(a).localeCompare(divisionOf(b), undefined, { numeric: true }) ||
          (a.pool || 0) - (b.pool || 0)
      );
    return { events, event, categories, category, divisions, division, pools, pool, shown };
  }, [cards, picked]);

  const pick = (patch: Partial<typeof picked>) => {
    setPicked({ event: view.event, category: view.category, division: view.division, pool: view.pool, ...patch });
    setVisible(PAGE_SIZE);
  };

  if (status === 'loading') {
    return (
      <div role="status" className="grid gap-6 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="aspect-[589/595] animate-pulse rounded-2xl border border-black/10 bg-white" />
        ))}
        <span className="sr-only">Loading result cards…</span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-white p-6 text-sm">
        Result cards couldn’t be loaded. Please refresh to try again.
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="rounded-2xl border border-black/10 bg-white p-10 text-center">
        <Medal className="mx-auto h-9 w-9 text-red-600" />
        <h3 className="mt-4 text-xl font-bold">No result cards published yet</h3>
        <p className="mt-2 text-sm text-black/60">Winners appear here as soon as the judges declare each category.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {view.events.length > 1 && (
          <Filter label="Event" value={view.event} options={view.events} onChange={(event) => pick({ event })} />
        )}
        <Filter label="Category" value={view.category} options={asOptions(view.categories)} onChange={(category) => pick({ category })} />
        <Filter label="Division" value={view.division} options={asOptions(view.divisions)} onChange={(division) => pick({ division })} />
        <Filter label="Pool" value={view.pool} options={asOptions(view.pools)} onChange={(pool) => pick({ pool })} />
      </div>

      <p aria-live="polite" className="mt-4 text-sm text-black/60">
        {view.shown.length} {view.shown.length === 1 ? 'card' : 'cards'}
      </p>

      <ul className="mt-4 grid gap-6 md:grid-cols-2">
        {view.shown.slice(0, visible).map((card) => (
          <li key={card._id} className="min-w-0 overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
            <ResultCardCanvas card={card} />
          </li>
        ))}
      </ul>

      {view.shown.length > visible && (
        <button
          type="button"
          onClick={() => setVisible((n) => n + PAGE_SIZE)}
          className="mx-auto mt-8 block min-h-11 cursor-pointer rounded-xl border border-black/20 bg-white px-6 text-sm font-bold transition hover:border-black/50"
        >
          Show more cards
        </button>
      )}
    </div>
  );
}
