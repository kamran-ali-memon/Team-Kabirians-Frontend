// Overall team standings and the announced podium (backend utils/standings.js, controllers/standingsController.js).

export interface TeamStanding {
  rank: number;
  /** Name to show: the organiser's display name, else the registered name. */
  teamName: string;
  city: string;
  countryCode: string;
  gold: number;
  silver: number;
  bronze1: number;
  bronze2: number;
  total: number;
  points: number;
}

export interface PodiumTeam extends TeamStanding {
  place: number;
  coachName: string;
  coachPhotoUrl: string;
}

export type RankBy = 'medals' | 'points';

/** What visitors get once the organiser has announced the result. */
export interface AnnouncedStandings {
  event: { _id: string; title: string; eventDate?: string };
  rankBy: RankBy;
  podium: PodiumTeam[];
  standings: TeamStanding[];
}

export const MEDAL_COLUMNS = [
  { key: 'gold', label: 'Gold' },
  { key: 'silver', label: 'Silver' },
  { key: 'bronze1', label: '1st Bronze' },
  { key: 'bronze2', label: '2nd Bronze' },
] as const;

export const ordinal = (n: number): string => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
};

/** The uploaded photo cropped around the face, in a size and format fit for the web. */
export const coachPhoto = (url: string, width: number, height: number): string =>
  url.replace('/image/upload/', `/image/upload/c_fill,g_face,w_${width},h_${height},q_auto,f_auto/`);
