// Shared shape of a finalised result card (admin editor, public pages, backend ResultCard model).

export const CARD_POSITIONS = ['Gold', 'Silver', '1st Bronze', '2nd Bronze'] as const;
export type CardPosition = (typeof CARD_POSITIONS)[number];

export interface ResultCardRow {
  position: CardPosition;
  name: string;
  team: string;
  city: string;
  countryCode: string;
  athleteId?: string;
}

export interface ResultCardContent {
  categoryName: string;
  subCategory: string;
  pool: number | null;
  declaredBy: string;
  rows: ResultCardRow[];
}

/** A card as the admin API returns it. */
export interface SavedResultCard extends ResultCardContent {
  _id: string;
  categoryId: string;
  published: boolean;
}

export interface PublicResultCard extends ResultCardContent {
  _id: string;
  event: { _id: string; title: string; eventDate?: string };
  categoryId: string;
  updatedAt?: string;
}

const ALL_ATHLETES = 'all athletes';

/** "Poll 1", as the organisers write it on their sheets and cards; '' for a card without one. */
export const cardPoll = (pool: number | null): string => (pool ? `Poll ${pool}` : '');

/** Division name for display; '' when the card covers the whole category. */
export const cardDivision = (subCategory: string): string =>
  subCategory.trim().toLowerCase() === ALL_ATHLETES ? '' : subCategory.trim();

/** e.g. "SPEED PUNCHING MALE • UNDER 7 • POLL 1" */
export const cardTitle = (card: Pick<ResultCardContent, 'categoryName' | 'subCategory' | 'pool'>): string =>
  [card.categoryName.replace(/[()]/g, ''), cardDivision(card.subCategory), cardPoll(card.pool)]
    .filter(Boolean)
    .join(' • ')
    .toUpperCase();

/** The line printed on the card, worded as in the design: "MALE SPEED PUNCHING UNDER 7 POLL 1" */
export const cardHeading = (card: Pick<ResultCardContent, 'categoryName' | 'subCategory' | 'pool'>): string =>
  [
    card.categoryName.trim().replace(/^(.*?)\s*\((male|female)\)$/i, '$2 $1').replace(/[()]/g, ''),
    cardDivision(card.subCategory),
    cardPoll(card.pool),
  ]
    .filter(Boolean)
    .join(' ')
    .toUpperCase();
