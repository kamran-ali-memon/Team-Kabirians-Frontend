import { displayPosition, scoreNumber } from '@/lib/results';
import { CARD_POSITIONS, type CardPosition } from '@/lib/resultCards';
import { detectCity } from '@/utils/countryFlag';

export interface CardEntry {
  athleteId: string;
  playerName: string;
  teamName: string;
  country?: string;
  city?: string;
  isInternational: boolean;
  position?: unknown;
  score?: unknown;
}

export interface CardWinner {
  name: string;
  team: string;
  city: string;
  country: string;
  athleteId: string;
  isInternational: boolean;
}

export interface ResultCardSeed {
  eventId: string;
  eventTitle: string;
  categoryId: string;
  categoryName: string;
  subCategory: string;
  pool: number | null;
  winners: Partial<Record<CardPosition, CardWinner>>;
  /** Medallists left out because their position was already taken, e.g. "Silver: Ali Khan". */
  leftOut: string[];
}

/** Picks one winner per card row; when several athletes hold a position the highest score is used. */
export const pickWinners = (entries: CardEntry[]): Pick<ResultCardSeed, 'winners' | 'leftOut'> => {
  const winners: ResultCardSeed['winners'] = {};
  const leftOut: string[] = [];
  const byScore = [...entries].sort((a, b) => (scoreNumber(b.score) ?? -1) - (scoreNumber(a.score) ?? -1));

  const place = (position: CardPosition, entry: CardEntry) => {
    if (winners[position]) {
      leftOut.push(`${position}: ${entry.playerName}`);
      return;
    }
    const source = { country: entry.country, city: entry.city, team: entry.teamName };
    winners[position] = {
      name: entry.playerName,
      team: entry.teamName,
      city: detectCity(source),
      country: entry.country || '',
      athleteId: entry.athleteId,
      isInternational: entry.isInternational,
    };
  };

  const legacyBronze: CardEntry[] = [];
  byScore.forEach((entry) => {
    const position = displayPosition(entry.position);
    if (position === 'Bronze') legacyBronze.push(entry);
    else if ((CARD_POSITIONS as readonly string[]).includes(position)) place(position as CardPosition, entry);
  });
  // Results saved before 2026-12 hold a single "Bronze": use whichever bronze row is still open.
  legacyBronze.forEach((entry) => place(winners['1st Bronze'] ? '2nd Bronze' : '1st Bronze', entry));

  return { winners, leftOut };
};
