'use client';

import { useState } from 'react';
import { Award, Check, FileText } from 'lucide-react';
import api from '@/lib/api';
import ResultBadge from '@/components/ResultBadge';
import { RESULT_POSITIONS, formatScore, poolLabel, positionSelectValue } from '@/lib/results';

export interface ScoringSlot {
  eventId: string;
  registrationId?: string;
  athleteId?: string;
  athleteIndex?: number;
  playerName: string;
  teamName?: string;
  categoryId?: string;
  categoryName?: string;
  categoryIndex?: number;
  subCategory?: string;
  pool?: number | null;
}

/**
 * Score / medal / judge-notes form for one athlete category slot. Saves to POST /admin/results,
 * which writes the Result record and the matching registration category entry only.
 */
export default function ResultScoringPanel({
  slot,
  existing,
  onSaved,
  onShowCard,
  compact = false,
}: {
  slot: ScoringSlot;
  existing: any | null;
  onSaved: (saved: any) => void;
  onShowCard?: (saved: any) => void;
  compact?: boolean;
}) {
  // Initialised once per mount: callers give the panel a key per athlete slot.
  const [score, setScore] = useState(() => formatScore(existing?.score));
  const [position, setPosition] = useState<string>(() => positionSelectValue(existing?.position));
  const [notes, setNotes] = useState(() => existing?.resultNotes || '');
  const [isPublished, setIsPublished] = useState(() => Boolean(existing?.isPublished));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const existingId = existing?._id ? String(existing._id) : '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!score.trim() && !position) {
      setMessage({ text: 'Enter a score or pick a medal / position.', type: 'error' });
      return;
    }
    if (score.trim() && !Number.isFinite(Number(score))) {
      setMessage({ text: 'Score must be a number, e.g. 8.75.', type: 'error' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await api.post('/admin/results', {
        resultId: existingId || undefined,
        eventId: slot.eventId,
        registrationId: slot.registrationId || undefined,
        athleteId: slot.athleteId || undefined,
        athleteIndex: slot.athleteIndex,
        categoryId: slot.categoryId,
        categoryIndex: slot.categoryIndex,
        categoryName: slot.categoryName,
        subCategory: slot.subCategory,
        teamName: slot.teamName,
        playerName: slot.playerName,
        score: score.trim() === '' ? null : Number(score),
        position,
        resultNotes: notes,
        isPublished,
      });
      const saved = res.data?.data;
      if (!saved?._id) throw new Error('The server did not return the saved result.');
      onSaved(saved);
      setMessage({ text: isPublished ? 'Saved and published.' : 'Saved as private draft.', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.response?.data?.message || err.message || 'Could not save the result.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className={`bg-slate-50 border border-slate-200 rounded-2xl ${compact ? 'p-4' : 'p-5'} space-y-3 text-xs font-semibold`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-black uppercase text-amber-600 tracking-wider block">Score &amp; Result</span>
          <span className="text-[11px] text-slate-500">
            {slot.subCategory || 'Division'} · {poolLabel(slot.pool)}
          </span>
        </div>
        {existing && <ResultBadge position={existing.position} score={existing.score} pendingLabel="Pending" />}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="block text-slate-700 uppercase mb-1 text-[11px]">Score</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.001"
            min="0"
            placeholder="e.g. 8.75"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none font-mono font-bold text-slate-900 focus:border-[#1E3A8A]"
          />
        </label>
        <label className="block">
          <span className="block text-slate-700 uppercase mb-1 text-[11px]">Medal / Position</span>
          <select
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none font-bold text-slate-800 focus:border-[#1E3A8A]"
          >
            <option value="">— Pending —</option>
            {RESULT_POSITIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="block text-slate-700 uppercase mb-1 text-[11px]">Judge notes (private)</span>
        <textarea
          rows={compact ? 2 : 3}
          maxLength={1000}
          placeholder="Optional remarks, deductions, technique notes…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none font-medium text-slate-800 resize-y focus:border-[#1E3A8A]"
        />
      </label>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
          className="w-4 h-4 rounded border-slate-300 cursor-pointer"
        />
        <span className="text-slate-700 font-bold">Publish (team head &amp; public can see it)</span>
      </label>

      {message && (
        <p
          role="status"
          className={`text-[11px] font-bold rounded-lg px-2.5 py-1.5 ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        {existing && onShowCard && (
          <button
            type="button"
            onClick={() => onShowCard(existing)}
            className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Result Card</span>
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-[#1E3A8A] hover:bg-blue-900 disabled:opacity-60 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer transition shadow-xs"
        >
          {saving ? <Award className="w-3.5 h-3.5 animate-pulse" /> : <Check className="w-3.5 h-3.5" />}
          <span>{saving ? 'Saving…' : existing ? 'Update Result' : 'Save Result'}</span>
        </button>
      </div>
    </form>
  );
}
