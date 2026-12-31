import api from '@/lib/api';
import { teamKey } from '@/lib/teamKey';
import { detectCity } from '@/utils/countryFlag';

/** City and flag saved for a team (backend TeamProfile model). */
export interface TeamProfile {
  teamKey: string;
  teamName: string;
  teamCity: string;
  countryCode: string;
}

export type TeamProfiles = ReadonlyMap<string, TeamProfile>;

export const NO_PROFILES: TeamProfiles = new Map();

export const loadTeamProfiles = async (): Promise<TeamProfiles> => {
  const res = await api.get('/admin/team-profiles', { skipCache: true });
  const list: TeamProfile[] = Array.isArray(res.data?.data) ? res.data.data : [];
  return new Map(list.map((profile) => [profile.teamKey, profile]));
};

export const profileOf = (profiles: TeamProfiles, team: string) => profiles.get(teamKey(team));

/** The saved city of a team, else the place its name mentions, else ''. */
export const cityOfTeam = (profiles: TeamProfiles, team: string): string =>
  profileOf(profiles, team)?.teamCity || detectCity({ team });
