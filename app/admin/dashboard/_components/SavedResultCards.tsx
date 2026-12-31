'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { isAxiosError } from 'axios';
import { Award, ChevronRight, FileDown, Globe, Lock, RefreshCw } from 'lucide-react';
import ResultCardCanvas from '@/components/ResultCardCanvas';
import api from '@/lib/api';
import { EXPORT_NODE_SIZE, cardsToPdf, downloadBlob, fileSlug } from '@/lib/cardExport';
import { CARD_POSITIONS, cardDivision, cardPoll, type SavedResultCard } from '@/lib/resultCards';
import ConfirmDialog from './ConfirmDialog';

type Show = 'all' | 'draft' | 'live';
type Action = 'publish' | 'unpublish';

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
  category,
  division,
  cards,
  folderCards,
  loading,
  onOpen,
  onChanged,
  onNotice,
}: {
  /** Name of the open category. */
  category: string;
  /** Name of the open folder. */
  division: string;
  /** Cards to list; fewer than the folder holds while searching. */
  cards: SavedResultCard[];
  /** Every card of the folder, whatever the search. */
  folderCards: SavedResultCard[];
  loading: boolean;
  onOpen: (card: SavedResultCard) => void;
  onChanged: (cardIds: string[], published: boolean) => void;
  onNotice: (message: string, type: 'success' | 'error') => void;
}) {
  const [show, setShow] = useState<Show>('all');
  const [confirming, setConfirming] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [pdf, setPdf] = useState<{ cards: SavedResultCard[]; done: number } | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  if (loading) {
    return (
      <p role="status" className="rounded-2xl border border-slate-200 bg-white p-4 text-xs font-semibold text-slate-500 shadow-2xs">
        Loading saved result cards…
      </p>
    );
  }
  if (cards.length === 0) return null;

  const shown = cards.filter((card) => isShown(card, show)).sort(compareCards);
  const folder = [category, division].join(' · ');
  const live = folderCards.filter((card) => card.published);
  const publishable = folderCards.filter((card) => !card.published && card.rows.length > 0);
  const partial = publishable.filter((card) => card.rows.length < CARD_POSITIONS.length).length;

  const run = async (action: Action, targets: SavedResultCard[]) => {
    setBusy(true);
    try {
      const res = await api.post(`/admin/result-cards/bulk-${action}`, { cardIds: targets.map((card) => card._id) });
      const { publishedIds, unpublishedIds } = res.data.data as { publishedIds?: string[]; unpublishedIds?: string[] };
      onChanged(publishedIds ?? unpublishedIds ?? [], action === 'publish');
      onNotice(res.data.message, 'success');
      setConfirming(null);
    } catch (err) {
      onNotice((isAxiosError(err) && err.response?.data?.message) || `Could not ${action} the result cards.`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const downloadPdf = async () => {
    // Drawn off screen first, then turned into pages.
    flushSync(() => setPdf({ cards: shown, done: 0 }));
    try {
      const nodes = [...(pdfRef.current?.children ?? [])] as HTMLElement[];
      const file = await cardsToPdf(nodes, (done) => setPdf((prev) => prev && { ...prev, done }));
      downloadBlob(file, `results-${fileSlug(folder)}.pdf`);
    } catch {
      onNotice('Could not create the PDF. Please try again.', 'error');
    } finally {
      setPdf(null);
    }
  };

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

      <div className="flex flex-wrap items-center gap-2">
        {publishable.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirming('publish')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-black text-white transition hover:bg-emerald-800"
          >
            <Globe className="h-3.5 w-3.5" />
            Publish All Drafts ({publishable.length})
          </button>
        )}
        {live.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirming('unpublish')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-black text-amber-900 transition hover:bg-amber-100"
          >
            <Lock className="h-3.5 w-3.5" />
            Move All to Private ({live.length})
          </button>
        )}
        {shown.length > 0 && (
          <button
            type="button"
            onClick={downloadPdf}
            disabled={pdf !== null}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <FileDown className="h-4 w-4" />
            <span aria-live="polite">
              {pdf
                ? `Creating PDF… ${pdf.done} of ${pdf.cards.length}`
                : shown.length === 1
                ? 'Download PDF'
                : `All polls in one PDF (${shown.length})`}
            </span>
          </button>
        )}
      </div>

      {confirming === 'publish' && (
        <ConfirmDialog
          title={`Publish ${publishable.length === 1 ? 'the draft card' : `all ${publishable.length} draft cards`} for ${folder}?`}
          confirmLabel={`Publish ${publishable.length} ${publishable.length === 1 ? 'card' : 'cards'}`}
          busy={busy}
          onConfirm={() => run('publish', publishable)}
          onCancel={() => setConfirming(null)}
        >
          <p>Everyone can see these winners on the website right away.</p>
          {partial > 0 && (
            <p className="text-amber-800">
              {partial} {partial === 1 ? 'card has' : 'cards have'} fewer than {CARD_POSITIONS.length} winners.
            </p>
          )}
        </ConfirmDialog>
      )}

      {confirming === 'unpublish' && (
        <ConfirmDialog
          title={`Move ${live.length === 1 ? 'the live card' : `all ${live.length} live cards`} for ${folder} back to Private/Draft?`}
          confirmLabel={`Move ${live.length} to private`}
          busy={busy}
          onConfirm={() => run('unpublish', live)}
          onCancel={() => setConfirming(null)}
        >
          <p>The website stops showing these winners right away, and no longer counts their medals in the overall standings. You can publish them again at any time.</p>
        </ConfirmDialog>
      )}

      {pdf && (
        <div ref={pdfRef} aria-hidden="true" className="pointer-events-none fixed top-0 left-[-9999px]">
          {pdf.cards.map((card) => (
            <div key={card._id} style={{ width: EXPORT_NODE_SIZE, height: EXPORT_NODE_SIZE }}>
              <ResultCardCanvas card={card} highRes />
            </div>
          ))}
        </div>
      )}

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
              <li key={card._id} className="flex min-w-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => onOpen(card)}
                  className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:border-amber-500 hover:bg-white"
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-black text-slate-900">
                        {[otherDivision, cardPoll(card.pool) || 'No poll'].filter(Boolean).join(' · ')}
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
                {card.published && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run('unpublish', [card])}
                    aria-label={`Move ${cardPoll(card.pool) || 'this card'} to private`}
                    className="inline-flex cursor-pointer items-center gap-1 self-start rounded-lg px-2 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-amber-50 hover:text-amber-900 disabled:opacity-50"
                  >
                    <Lock className="h-3 w-3" />
                    Move to private
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
