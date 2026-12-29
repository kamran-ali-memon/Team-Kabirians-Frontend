'use client';

import { useEffect, useMemo, useState } from 'react';
import { Award, ChevronRight, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import { CARD_POSITIONS, cardDivision, type SavedResultCard } from '@/lib/resultCards';
import type { ResultCardSeed } from '../_utils/resultCardSeed';

type Show = 'all' | 'draft' | 'live';

const groupTitle = (card: SavedResultCard) =>
  [card.categoryName, cardDivision(card.subCategory) || 'Whole category'].join(' · ');

const compareCards = (a: SavedResultCard, b: SavedResultCard) =>
  groupTitle(a).localeCompare(groupTitle(b), undefined, { numeric: true }) || (a.pool ?? Infinity) - (b.pool ?? Infinity) || 0;

/**
 * Every result card saved for a tournament, drafts included, so a card can be opened, edited and published
 * even when its division has no pools or medals entered on the website (e.g. cards imported from Excel).
 */
export default function SavedResultCards({
  eventId,
  eventTitle,
  editorOpen,
  onOpen,
}: {
  eventId: string;
  eventTitle: string;
  /** The list reloads when the editor closes, so it always shows the latest status. */
  editorOpen: boolean;
  onOpen: (seed: ResultCardSeed) => void;
}) {
  const [cards, setCards] = useState<SavedResultCard[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [show, setShow] = useState<Show>('all');

  useEffect(() => {
    if (editorOpen) return;
    let active = true;
    api
      .get('/admin/result-cards', { params: { eventId }, skipCache: true })
      .then((res) => {
        if (!active) return;
        setCards(Array.isArray(res.data?.data) ? res.data.data : []);
        setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [eventId, editorOpen, attempt]);

  const live = cards.filter((card) => card.published).length;
  const counts: Record<Show, number> = { all: cards.length, draft: cards.length - live, live };

  const groups = useMemo(() => {
    const byTitle = new Map<string, SavedResultCard[]>();
    cards
      .filter((card) => show === 'all' || card.published === (show === 'live'))
      .sort(compareCards)
      .forEach((card) => byTitle.set(groupTitle(card), [...(byTitle.get(groupTitle(card)) || []), card]));
    return [...byTitle.entries()];
  }, [cards, show]);

  const open = (card: SavedResultCard) =>
    onOpen({
      eventId,
      eventTitle,
      categoryId: card.categoryId || '',
      categoryName: card.categoryName,
      subCategory: card.subCategory,
      pool: card.pool ?? null,
      // The editor loads the winners from the saved card itself.
      winners: {},
      leftOut: [],
    });

  return (
    <section aria-label="Saved result cards" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <h3 className="text-sm font-black text-slate-900">Saved result cards</h3>
            <p className="text-xs text-slate-500">Open a card to check, edit or publish it. Drafts are not on the website.</p>
          </div>
        </div>
        {cards.length > 0 && (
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
                {{ all: 'All', draft: 'Private drafts', live: 'Live' }[value]} ({counts[value]})
              </button>
            ))}
          </div>
        )}
      </div>

      {status === 'loading' && (
        <p role="status" className="text-xs font-semibold text-slate-500">
          Loading saved cards…
        </p>
      )}
      {status === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
          <span>{cards.length > 0 ? 'Couldn’t refresh the list, so it may be out of date.' : 'Couldn’t load the saved cards.'}</span>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </button>
        </div>
      )}
      {status === 'ready' && groups.length === 0 && (
        <p className="text-xs font-semibold text-slate-500">
          {cards.length === 0 ? 'No result cards have been saved for this tournament yet.' : 'No cards here.'}
        </p>
      )}

      {groups.map(([title, groupCards]) => (
        <div key={title}>
          <h4 className="mb-2 text-xs font-bold text-slate-700">{title}</h4>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {groupCards.map((card) => {
              const gold = card.rows.find((row) => row.position === 'Gold')?.name;
              return (
                <li key={card._id} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => open(card)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:border-amber-500 hover:bg-white"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-black text-slate-900">{card.pool ? `Pool ${card.pool}` : 'No pool'}</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${
                            card.published ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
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
        </div>
      ))}
    </section>
  );
}
