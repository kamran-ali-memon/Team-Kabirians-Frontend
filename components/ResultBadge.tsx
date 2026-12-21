import { MEDAL_BADGE_CLASS, MEDAL_EMOJI, displayPosition, formatScore, medalKind } from '@/lib/results';

/** Medal / position pill. Legacy labels ("3rd (Bronze 🥉)") render as their modern equivalent. */
export default function ResultBadge({
  position,
  score,
  showScore = false,
  pendingLabel = 'Unassigned',
  className = '',
}: {
  position?: any;
  score?: any;
  showScore?: boolean;
  pendingLabel?: string;
  className?: string;
}) {
  const kind = medalKind(position);
  const label = displayPosition(position);
  const scoreText = formatScore(score);
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black uppercase border ${MEDAL_BADGE_CLASS[kind]}`}
      >
        {MEDAL_EMOJI[kind] && <span aria-hidden="true">{MEDAL_EMOJI[kind]}</span>}
        <span>{label || (scoreText ? 'Scored' : pendingLabel)}</span>
      </span>
      {showScore && scoreText && (
        <span className="font-mono text-[11px] font-bold text-slate-500">{scoreText} pts</span>
      )}
    </span>
  );
}
