'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { isAxiosError } from 'axios';
import { AlertTriangle, Download, Globe, Lock, Printer, RefreshCw, X } from 'lucide-react';
import api from '@/lib/api';
import ResultCardCanvas from '@/components/ResultCardCanvas';
import { EXPORT_NODE_SIZE, cardToPng, downloadBlob, fileSlug } from '@/lib/cardExport';
import {
  CARD_POSITIONS,
  cardTitle,
  type CardPosition,
  type ResultCardContent,
  type SavedResultCard,
} from '@/lib/resultCards';
import { COUNTRIES, countryName, detectCity, detectCountry } from '@/utils/countryFlag';
import type { ResultCardSeed } from '../_utils/resultCardSeed';
import { NO_PROFILES, cityOfTeam, loadTeamProfiles, profileOf, type TeamProfiles } from '../_utils/teamProfiles';

const ROOT_ID = 'result-card-editor-root';

interface EditorRow {
  name: string;
  team: string;
  city: string;
  /** Country of the registration, else the flag saved for the team; used by flag detection. */
  country: string;
  /** Flag picked by hand; '' = detect automatically. */
  countryOverride: string;
  athleteId: string;
  isInternational: boolean;
}

const EMPTY_ROW: EditorRow = {
  name: '',
  team: '',
  city: '',
  country: '',
  countryOverride: '',
  athleteId: '',
  isInternational: false,
};

/** Winners of the awarded medals. The saved city of a team replaces a city that was only read from its name. */
const rowsFromSeed = (seed: ResultCardSeed, profiles: TeamProfiles): EditorRow[] =>
  CARD_POSITIONS.map((position) => {
    const row: EditorRow = { ...EMPTY_ROW, ...seed.winners[position] };
    const profile = profileOf(profiles, row.team);
    if (!profile) return row;
    const isDetected = !row.city || row.city === detectCity({ team: row.team, country: row.country });
    return {
      ...row,
      city: (isDetected && profile.teamCity) || row.city,
      country: row.country || profile.countryCode,
    };
  });

/** Rows of a saved card. What was saved stays; only an empty city is filled in. */
const rowsFromSaved = (saved: SavedResultCard, profiles: TeamProfiles): EditorRow[] =>
  CARD_POSITIONS.map((position) => {
    const row = saved.rows.find((r) => r.position === position);
    if (!row) return EMPTY_ROW;
    const { name, team = '', countryCode, athleteId = '' } = row;
    const city = row.city || cityOfTeam(profiles, team);
    const country = profileOf(profiles, team)?.countryCode || '';
    return {
      ...EMPTY_ROW,
      name,
      team,
      city,
      country,
      athleteId,
      countryOverride: detectCountry({ country, team, city }).code === countryCode ? '' : countryCode,
    };
  });

const detect = (row: EditorRow) => detectCountry({ country: row.country, city: row.city, team: row.team });

const key = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

const isSavedCardOf = (saved: SavedResultCard, seed: ResultCardSeed) =>
  (saved.categoryId || seed.categoryId
    ? saved.categoryId === seed.categoryId
    : key(saved.categoryName) === key(seed.categoryName)) &&
  key(saved.subCategory) === key(seed.subCategory) &&
  (saved.pool || 0) === (seed.pool || 0);

const INPUT =
  'w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white outline-none text-xs font-bold text-slate-900 focus:border-[#1E3A8A]';

/**
 * Editor for the official result card of one division / pool. Starts from the medals already awarded
 * (or from the card saved earlier), lets the admin change anything, then publishes, downloads or prints it.
 * Editing a card never changes scores, medals or registrations.
 */
export default function ResultCardEditor({
  seed,
  onClose,
  onNotice,
}: {
  seed: ResultCardSeed;
  onClose: () => void;
  onNotice: (message: string, type: 'success' | 'error') => void;
}) {
  const [rows, setRows] = useState<EditorRow[]>(() => rowsFromSeed(seed, NO_PROFILES));
  const [profiles, setProfiles] = useState<TeamProfiles>(NO_PROFILES);
  const [declaredBy, setDeclaredBy] = useState('');
  const [saved, setSaved] = useState<SavedResultCard | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [busy, setBusy] = useState<'publish' | 'draft' | 'download' | null>(null);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const loadSaved = useCallback(async () => {
    try {
      const [res, teams] = await Promise.all([
        api.get('/admin/result-cards', { params: { eventId: seed.eventId }, skipCache: true }),
        // Without the saved cities the card still works: they are then read from the team names.
        loadTeamProfiles().catch(() => NO_PROFILES),
      ]);
      setProfiles(teams);
      const cards: SavedResultCard[] = res.data?.data || [];
      const match = cards.find((card) => isSavedCardOf(card, seed));
      if (match) {
        setSaved(match);
        setRows(rowsFromSaved(match, teams));
        setDeclaredBy(match.declaredBy || '');
      } else setRows(rowsFromSeed(seed, teams));
      setLoadState('ready');
    } catch {
      setLoadState('error');
    }
  }, [seed]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadSaved(), 0);
    return () => window.clearTimeout(timer);
  }, [loadSaved]);

  const card: ResultCardContent = useMemo(
    () => ({
      categoryName: seed.categoryName,
      subCategory: seed.subCategory,
      pool: seed.pool,
      declaredBy,
      rows: rows.flatMap((row, i) =>
        row.name.trim()
          ? [
              {
                position: CARD_POSITIONS[i],
                name: row.name,
                team: row.team,
                city: row.city,
                countryCode: row.countryOverride || detect(row).code,
                athleteId: row.athleteId,
              },
            ]
          : []
      ),
    }),
    [seed, declaredBy, rows]
  );

  const editRow = (index: number, patch: Partial<EditorRow>) => {
    setDirty(true);
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  /** Changes the team; its city and flag follow unless the city was typed by hand. */
  const editTeam = (index: number, team: string) => {
    const row = rows[index];
    const followsTeam = !row.city || row.city === cityOfTeam(profiles, row.team);
    const isSavedFlag = !row.country || row.country === profileOf(profiles, row.team)?.countryCode;
    editRow(index, {
      team,
      ...(followsTeam && { city: cityOfTeam(profiles, team) }),
      ...(isSavedFlag && { country: profileOf(profiles, team)?.countryCode || '' }),
    });
  };

  /** Moves an entry to another position; whoever holds that position takes this one. */
  const moveRow = (index: number, position: CardPosition) => {
    const target = CARD_POSITIONS.indexOf(position);
    setDirty(true);
    setRows((prev) => prev.map((row, i) => (i === index ? prev[target] : i === target ? prev[index] : row)));
  };

  const reloadWinners = () => {
    setDirty(true);
    setRows(rowsFromSeed(seed, profiles));
  };

  const save = async (published: boolean) => {
    if (published && card.rows.length === 0) {
      onNotice('Add at least one winner before publishing.', 'error');
      return;
    }
    setBusy(published ? 'publish' : 'draft');
    try {
      const res = await api.post('/admin/result-cards', {
        eventId: seed.eventId,
        categoryId: seed.categoryId,
        ...card,
        published,
      });
      setSaved(res.data?.data || null);
      setDirty(false);
      setConfirmClose(false);
      onNotice(
        !published && saved?.published
          ? 'Result card moved to private. The website no longer shows it.'
          : res.data?.message || 'Result card saved.',
        'success'
      );
    } catch (err) {
      const reason = isAxiosError(err) ? err.response?.data?.message : '';
      onNotice(reason || 'Could not save the result card.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const download = async () => {
    if (!exportRef.current) return;
    setBusy('download');
    try {
      downloadBlob(await cardToPng(exportRef.current), `result-${fileSlug(cardTitle(card))}.png`);
    } catch {
      onNotice('Could not create the image. Try Print / PDF instead.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const print = () => {
    document.getElementById(ROOT_ID)?.scrollTo(0, 0);
    window.setTimeout(() => window.print(), 100);
  };

  const requestClose = () => {
    if (dirty && !confirmClose) setConfirmClose(true);
    else onClose();
  };

  if (typeof document === 'undefined') return null;

  const isPublished = Boolean(saved?.published);
  const locked = loadState !== 'ready' || busy !== null;

  return createPortal(
    <div
      id={ROOT_ID}
      role="dialog"
      aria-modal="true"
      aria-label="Result card editor"
      className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/80 p-3 sm:p-6"
    >
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          html, body { background: white !important; height: auto !important; overflow: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body > *:not(#${ROOT_ID}) { display: none !important; }
          #${ROOT_ID} { position: static !important; padding: 0 !important; background: white !important; overflow: visible !important; }
          #${ROOT_ID} .no-print { display: none !important; }
          #${ROOT_ID} .print-plain { display: block !important; position: static !important; max-width: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important; }
        }
      `}</style>

      <div className="print-plain mx-auto max-w-6xl rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
        <div className="no-print mb-4 flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-900">Result card</h2>
            <p className="mt-0.5 break-words text-xs font-semibold text-slate-500">
              {seed.eventTitle} · {cardTitle(card)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {saved && (
              <span
                className={`rounded-full border px-2.5 py-1 text-[11px] font-black ${
                  isPublished
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {isPublished ? 'Live on website' : 'Private draft'}
              </span>
            )}
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close result card editor"
              className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {confirmClose && dirty && (
          <div role="alert" className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
            <span>This card has unsaved changes.</span>
            <span className="flex gap-2">
              <button type="button" onClick={() => setConfirmClose(false)} className="cursor-pointer rounded-lg border border-amber-300 bg-white px-3 py-1.5">
                Keep editing
              </button>
              <button type="button" onClick={onClose} className="cursor-pointer rounded-lg bg-amber-600 px-3 py-1.5 text-white">
                Discard and close
              </button>
            </span>
          </div>
        )}

        <div className="print-plain grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div className="print-plain lg:sticky lg:top-0">
            <div className="print-plain overflow-hidden rounded-xl border border-slate-200">
              <ResultCardCanvas card={card} highRes />
            </div>
            <div className="no-print mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={download}
                disabled={busy !== null || loadState === 'loading'}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {busy === 'download' ? 'Creating image…' : 'Download PNG'}
              </button>
              <button
                type="button"
                onClick={print}
                disabled={loadState === 'loading'}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Printer className="h-4 w-4" />
                Print / PDF
              </button>
            </div>
          </div>

          <div className="no-print space-y-3">
            {loadState === 'loading' && (
              <p role="status" className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600">
                Checking for a saved card…
              </p>
            )}
            {loadState === 'error' && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                <span>Couldn’t check for a card saved earlier, so saving is off.</span>
                <button
                  type="button"
                  onClick={() => {
                    setLoadState('loading');
                    void loadSaved();
                  }}
                  className="cursor-pointer rounded-lg border border-red-200 bg-white px-3 py-1.5"
                >
                  Try again
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="font-semibold text-slate-500">
                {saved
                  ? 'Showing the saved card.'
                  : card.rows.length > 0
                  ? 'Filled in from the awarded medals.'
                  : 'No medals awarded here yet. Award them first, or type the winners in.'}
              </p>
              <button
                type="button"
                onClick={reloadWinners}
                // Without awarded medals a refill would only empty the card.
                disabled={locked || Object.keys(seed.winners).length === 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refill from medals
              </button>
            </div>

            {seed.leftOut.length > 0 && (
              <p className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  More than one athlete holds the same medal. The highest score is used; left out: {seed.leftOut.join(', ')}.
                </span>
              </p>
            )}

            <fieldset disabled={locked} className="space-y-3 disabled:opacity-60">
              {rows.map((row, i) => {
                const position = CARD_POSITIONS[i];
                const auto = detect(row);
                return (
                  <div key={position} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <select
                        aria-label={`Position of ${row.name || `row ${i + 1}`}`}
                        value={position}
                        onChange={(e) => moveRow(i, e.target.value as CardPosition)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-black text-slate-900 outline-none focus:border-[#1E3A8A]"
                      >
                        {CARD_POSITIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      {(row.name || row.team || row.city) && (
                        <button
                          type="button"
                          onClick={() => editRow(i, EMPTY_ROW)}
                          className="cursor-pointer text-[11px] font-bold text-slate-500 hover:text-red-600"
                        >
                          Clear row
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        aria-label={`${position} name`}
                        placeholder="Athlete name"
                        maxLength={80}
                        value={row.name}
                        onChange={(e) => editRow(i, { name: e.target.value, athleteId: '' })}
                        className={INPUT}
                      />
                      <input
                        aria-label={`${position} team`}
                        placeholder="Team / club"
                        maxLength={100}
                        value={row.team}
                        onChange={(e) => editTeam(i, e.target.value)}
                        className={INPUT}
                      />
                      <input
                        aria-label={`${position} city`}
                        placeholder="City"
                        maxLength={60}
                        value={row.city}
                        onChange={(e) => editRow(i, { city: e.target.value })}
                        className={INPUT}
                      />
                      <select
                        aria-label={`${position} flag`}
                        value={row.countryOverride}
                        onChange={(e) => editRow(i, { countryOverride: e.target.value })}
                        className={INPUT}
                      >
                        <option value="">Flag: automatic ({countryName(auto.code)})</option>
                        {COUNTRIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {row.isInternational && !auto.matched && !row.countryOverride && (
                      <p className="flex gap-1.5 text-[11px] font-bold text-amber-800">
                        <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
                        International entry with no country on record. Choose the flag.
                      </p>
                    )}
                  </div>
                );
              })}

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-700">Declared by</span>
                <input
                  placeholder="Judge / Declared By Name"
                  maxLength={80}
                  value={declaredBy}
                  onChange={(e) => {
                    setDirty(true);
                    setDeclaredBy(e.target.value);
                  }}
                  className={INPUT}
                />
              </label>
            </fieldset>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => save(false)}
                disabled={locked}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                {busy === 'draft' ? 'Saving…' : isPublished ? 'Move to Private / Unpublish' : 'Save as draft'}
              </button>
              <button
                type="button"
                onClick={() => save(true)}
                disabled={locked}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-black text-white transition hover:bg-emerald-800 disabled:opacity-50"
              >
                <Globe className="h-3.5 w-3.5" />
                {busy === 'publish' ? 'Publishing…' : isPublished ? 'Update on website' : 'Save & Publish to Website'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed-size copy used for the PNG, so the image is identical whatever the screen size. */}
      <div aria-hidden="true" className="no-print pointer-events-none fixed top-0 left-[-9999px]">
        <div ref={exportRef} style={{ width: EXPORT_NODE_SIZE, height: EXPORT_NODE_SIZE }}>
          <ResultCardCanvas card={card} highRes />
        </div>
      </div>
    </div>,
    document.body
  );
}
