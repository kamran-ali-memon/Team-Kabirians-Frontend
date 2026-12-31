'use client';

import { useEffect, useRef, useState } from 'react';
import publicApi from '@/lib/publicApi';
import { MEDAL_COLUMNS, coachPhoto, ordinal, type AnnouncedStandings, type PodiumTeam, type TeamStanding } from '@/lib/standings';
import { withStage } from '@/lib/site/crew';
import { countryName, flagUrl } from '@/utils/countryFlag';

const REFRESH_MS = 60_000;

/** The announced standings of an event (without eventId: the latest announcement), or null. */
export function useAnnouncedStandings(eventId?: string) {
  const [data, setData] = useState<AnnouncedStandings | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await publicApi.get('/results/standings', { params: eventId ? { eventId } : {} });
        if (active) setData(res.data?.data ?? null);
      } catch {
        // Keep what is on the page; the next refresh tries again.
      }
    };
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, REFRESH_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [eventId]);
  return data;
}

function From({ team }: { team: TeamStanding }) {
  return (
    <span className="cp-from">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={flagUrl(team.countryCode)} alt={countryName(team.countryCode)} width={26} height={18} loading="lazy" />
      {team.city || countryName(team.countryCode)}
    </span>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();

function Winner({ team }: { team: PodiumTeam }) {
  const medals = [
    { key: 'gold', label: 'Gold', count: team.gold },
    { key: 'silver', label: 'Silver', count: team.silver },
    { key: 'bronze', label: 'Bronze', count: team.bronze1 + team.bronze2 },
    { key: 'total', label: 'Total', count: team.total },
  ];
  return (
    <li className={`cp-win cp-${team.place}`} data-place={team.place}>
      <div className="cp-photo">
        {team.coachPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coachPhoto(team.coachPhotoUrl, 400, 400)}
            alt={team.coachName ? `Coach ${team.coachName}` : `Coach of ${team.teamName}`}
            width={400}
            height={400}
          />
        ) : (
          <span aria-hidden="true">{initials(team.coachName || team.teamName)}</span>
        )}
      </div>
      <h3>{team.teamName}</h3>
      {team.coachName && <p className="cp-coach">Coach {team.coachName}</p>}
      <From team={team} />
      <dl>
        {medals.map(({ key, label, count }) => (
          <div key={key} className={key}>
            <dt>{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

/** The top three teams standing on the 3D podium; on plain blocks until that is there, or where it cannot run. */
function WinnersPodium({ teams }: { teams: PodiumTeam[] }) {
  const host = useRef<HTMLDivElement>(null);
  const places = teams.length;

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    return withStage((stage) => stage.podium(box, [...box.querySelectorAll<HTMLElement>('[data-place]')]));
  }, [places]);

  return (
    <div className="lit won" ref={host}>
      <ol>
        {teams.map((team) => (
          <Winner key={team.place} team={team} />
        ))}
      </ol>
    </div>
  );
}

/** The announced overall podium and the full medal table. */
export default function Championship({ data, showEvent = false }: { data: AnnouncedStandings; showEvent?: boolean }) {
  const byPoints = data.rankBy === 'points';

  return (
    <section className="band cp" aria-label="Overall championship podium">
      <div className="in">
        <div className="intro">
          <h2>Overall champions</h2>
          {showEvent && <p className="lead">{data.event.title}</p>}
        </div>
      </div>
      <WinnersPodium teams={data.podium.filter((team) => team.place <= 3)} />
      <div className="in">
        <h3 className="cp-tabletitle">Full team standings</h3>
        <div className="cp-scroll" tabIndex={0} role="region" aria-label="Full team standings">
          <table>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Team</th>
                {MEDAL_COLUMNS.map(({ key, label }) => (
                  <th scope="col" key={key}>
                    {label}
                  </th>
                ))}
                <th scope="col">Total</th>
                {byPoints && <th scope="col">Points</th>}
              </tr>
            </thead>
            <tbody>
              {data.standings.map((team) => (
                <tr key={`${team.rank}-${team.teamName}`} className={team.rank <= 3 ? `r${team.rank}` : undefined}>
                  <td>{ordinal(team.rank)}</td>
                  <th scope="row">
                    {team.teamName}
                    <From team={team} />
                  </th>
                  {MEDAL_COLUMNS.map(({ key }) => (
                    <td key={key}>{team[key]}</td>
                  ))}
                  <td>
                    <strong>{team.total}</strong>
                  </td>
                  {byPoints && (
                    <td>
                      <strong>{team.points}</strong>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
