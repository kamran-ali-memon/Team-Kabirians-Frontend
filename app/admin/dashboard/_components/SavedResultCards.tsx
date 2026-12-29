'use client';

import { useState } from 'react';
import { Award, ChevronRight, RefreshCw } from 'lucide-react';
import { CARD_POSITIONS, cardDivision, type SavedResultCard } from '@/lib/resultCards';

type Show = 'all' | 'draft' | 'live';

const DRAFT = 'border-amber-200 bg-amber-50 text-amber-800';
const LIVE = 'border-emerald-200 bg-emerald-50 text-emerald-700';

const isShown = (card: SavedResultCard, show: Show) => show === 'all' || card.published === (show === 'live');

const compareCards = (a: SavedResultCard, b: SavedResultCard) =>
  a.subCategory.localeCompare(b.subCategory, undefined, { numeric: true }) || (a.pool ?? Infinity) - (b.pool ?? Infinity) || 0;

/** Small "8 drafts" / "2 live" badges for a folder; nothing when it has no saved cards. */
export function SavedCardBadges({ cards }: { cards: SavedResultCard[] }) {
  const live = cards.filter((card) => card.published).length;
  const drafts = cards.length - live;
  if (cards.length === 0) return null;
  return (
    <span className="flex flex-wrap justify-end gap-1" title="Saved result cards">
      {drafts > 0 && (
        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-black ${DRAFT}`}>
          {drafts} {drafts === 1 ? 'draft' : 'drafts'}
        </span>
      )}
      {live > 0 && <span className={`rounded-full border px-2 py-0.5 text-[11px] font-black ${LIVE}`}>{live} live</span>}
    </span>
  );
}

/** Shown when the saved cards cannot be loaded, so missing badges are not mistaken for missing cards. */
export function SavedCardsError({ hasCards, onRetry }: { hasCards: boolean; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
      <span>{hasCards ? 'Couldn’t refresh the saved result cards, so they may be out of date.' : 'Couldn’t load the saved result cards.'}</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Try again
      </button>
    </div>
  );
}

/** The saved result cards of one open division folder. */
export default function SavedResultCards({
  division,
  cards,
  loading,
  onOpen,
}: {
  /** Name of the open folder. */
  division: string;
  cards: SavedResultCard[];
  loading: boolean;
  onOpen: (card: SavedResultCard) => void;
}) {
  const [show, setShow] = useState<Show>('all');

  if (loading) {
    return (
      <p role="status" className="rounded-2xl border border-slate-200 bg-white p-4 text-xs font-semibold text-slate-500 shadow-2xs">
        Loading saved result cards…
      </p>
    );
  }
  if (cards.length === 0) return null;

  const shown = cards.filter((card) => isShown(card, show)).sort(compareCards);

  return (
    <section aria-label="Saved result cards" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <h4 className="text-sm font-black text-slate-900">Saved result cards</h4>
            <p className="text-xs text-slate-500">Open a card to check, edit or publish it. Drafts are not on the website.</p>
          </div>
        </div>
        <div role="group" aria-label="Filter saved cards" className="flex flex-wrap gap-1.5">
          {(['all', 'draft', 'live'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={show === value}
              onClick={() => setShow(value)}
              className={`cursor-pointer rounded-xl border px-3 py-1.5 text-[11px] font-black transition ${
                show === value ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-[#1E3A8A]'
              }`}
            >
              {{ all: 'All', draft: 'Private drafts', live: 'Live' }[value]} ({cards.filter((card) => isShown(card, value)).length})
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="text-xs font-semibold text-slate-500">No cards here.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {shown.map((card) => {
            const gold = card.rows.find((row) => row.position === 'Gold')?.name;
            // Named only when it is not this folder's: a card whose own division no longer exists.
            const own = cardDivision(card.subCategory);
            const otherDivision = own.toLowerCase() === cardDivision(division).toLowerCase() ? '' : own;
            return (
              <li key={card._id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onOpen(card)}
                  className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:border-amber-500 hover:bg-white"
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-black text-slate-900">
                        {[otherDivision, card.pool ? `Pool ${card.pool}` : 'No pool'].filter(Boolean).join(' · ')}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${card.published ? LIVE : DRAFT}`}>
                        {card.published ? 'Live' : 'Draft'}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-[11px] font-semibold text-slate-600">
                      {gold ? `Gold: ${gold}` : 'No Gold winner'}
                    </span>
                    {card.rows.length < CARD_POSITIONS.length && (
                      <span className="mt-0.5 block text-[11px] font-semibold text-amber-800">
                        {card.rows.length} of {CARD_POSITIONS.length} medals filled
                      </span>
                    )}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-amber-700" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
