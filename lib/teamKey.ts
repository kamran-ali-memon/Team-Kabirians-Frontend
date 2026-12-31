/**
 * Identity of a team name whatever its capitals, accents, spaces or punctuation.
 * Must stay in step with backend-cloned/utils/teamKey.js.
 */
export const teamKey = (name: unknown): string =>
  String(name ?? '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
