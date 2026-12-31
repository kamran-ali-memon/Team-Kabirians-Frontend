'use client';

import { useEffect, useState } from 'react';
import publicApi from '@/lib/publicApi';
import { MEDAL_COLUMNS, coachPhoto, ordinal, type AnnouncedStandings, type PodiumTeam, type TeamStanding } from '@/lib/standings';
import { countryName, flagUrl } from '@/utils/countryFlag';

const REFRESH_MS = 60_000;

/** The announced standings of an event (without eventId: the latest announcement), or null. */
function useAnnouncedStandings(eventId?: string) {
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

function Place({ team }: { team: PodiumTeam }) {
  return (
    <li className={`cp-${team.place}`}>
      <div className="cp-who">
        <div className="cp-photo">
          {team.coachPhotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coachPhoto(team.coachPhotoUrl, 600, 720)}
              alt={team.coachName ? `Coach ${team.coachName}` : `Coach of ${team.teamName}`}
              width={600}
              height={720}
            />
          ) : (
            <span aria-hidden="true">{initials(team.coachName || team.teamName)}</span>
          )}
        </div>
        <h3>{team.teamName}</h3>
        {team.coachName && <p className="cp-coach">Coach {team.coachName}</p>}
        <From team={team} />
      </div>
      <div className="cp-step">
        <strong>{ordinal(team.place)}</strong>
        <dl>
          {MEDAL_COLUMNS.map(({ key, label }) => (
            <div key={key} className={key}>
              <dt>{label}</dt>
              <dd>{team[key]}</dd>
            </div>
          ))}
        </dl>
      </div>
    </li>
  );
}

/** The overall championship podium and full medal table. Shows nothing until the organiser announces them. */
export default function Championship({ eventId }: { eventId?: string }) {
  const data = useAnnouncedStandings(eventId);
  if (!data) return null;
  const byPoints = data.rankBy === 'points';
  const steps = data.podium.filter((team) => team.place <= 3);
  const runnersUp = data.podium.filter((team) => team.place > 3);

  return (
    <section className="band cp" aria-label="Overall championship podium">
      <div className="in">
        <div className="intro">
          <h2>Overall champions</h2>
          {!eventId && <p className="lead">{data.event.title}</p>}
        </div>
        <ol className="cp-steps">
          {steps.map((team) => (
            <Place key={team.place} team={team} />
          ))}
        </ol>
        {runnersUp.length > 0 && (
          <ol className="cp-steps cp-next">
            {runnersUp.map((team) => (
              <Place key={team.place} team={team} />
            ))}
          </ol>
        )}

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
