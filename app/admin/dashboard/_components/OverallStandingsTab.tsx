'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { AlertTriangle, ImageUp, RefreshCw, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { MEDAL_COLUMNS, coachPhoto, ordinal, type PodiumTeam, type RankBy, type TeamStanding } from '@/lib/standings';
import { uploadDirectToCloudinary } from '@/lib/upload';
import { countryName, flagUrl } from '@/utils/countryFlag';
import ConfirmDialog from './ConfirmDialog';

interface AdminTeam extends TeamStanding {
  teamKey: string;
  displayName: string;
  /** Another team has exactly the same medals. */
  tied: boolean;
}
type AdminPodiumTeam = AdminTeam & Pick<PodiumTeam, 'place' | 'coachName' | 'coachPhotoUrl'> & { manual: boolean };

interface Results {
  standings: AdminTeam[];
  podium: AdminPodiumTeam[];
  medalsWithoutTeam: number;
}
interface Override {
  place: number;
  teamKey: string;
}
interface Settings {
  rankBy: RankBy;
  size: 3 | 5;
  overrides: Override[];
  published: boolean;
}
interface AdminStandings {
  settings: Settings;
  cards: { total: number; published: number };
  all: Results;
  published: Results;
}
type Scope = 'all' | 'published';
type Notice = (message: string, type: 'success' | 'error') => void;

const MAX_PHOTO_MB = 10;
const SELECT = 'rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-[#1E3A8A]';
const INPUT = 'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-900 outline-none focus:border-[#1E3A8A]';
const PANEL = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5';
const PLACE_COLOR: Record<number, string> = {
  1: 'border-amber-300 bg-amber-50 text-amber-900',
  2: 'border-slate-300 bg-slate-100 text-slate-800',
  3: 'border-orange-300 bg-orange-50 text-orange-900',
};

const reasonOf = (err: unknown, fallback: string): string =>
  (isAxiosError(err) && err.response?.data?.message) || fallback;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function Flag({ code }: { code: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={flagUrl(code)} alt={countryName(code)} title={countryName(code)} className="h-4 w-6 shrink-0 rounded-sm border border-slate-200 object-cover" />;
}

function StandingsTable({ teams, byPoints }: { teams: AdminTeam[]; byPoints: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
      <table className="w-full min-w-[820px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b bg-slate-50 font-black text-slate-500">
            <th scope="col" className="px-4 py-3.5">Rank</th>
            <th scope="col" className="px-4 py-3.5">Team</th>
            <th scope="col" className="px-4 py-3.5">City</th>
            {MEDAL_COLUMNS.map(({ key, label }) => (
              <th scope="col" key={key} className="px-3 py-3.5 text-center">{label}</th>
            ))}
            <th scope="col" className="px-3 py-3.5 text-center">Total medals</th>
            {byPoints && <th scope="col" className="px-3 py-3.5 text-center">Points</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-semibold text-slate-800">
          {teams.map((team) => (
            <tr key={team.teamKey}>
              <td className="whitespace-nowrap px-4 py-3">
                <span className={`inline-block min-w-12 rounded-lg border px-2 py-1 text-center font-black ${PLACE_COLOR[team.rank] || 'border-transparent text-slate-600'}`}>
                  {ordinal(team.rank)}
                </span>
                {team.tied && <span className="ml-1.5 text-[11px] font-bold text-amber-800">tied</span>}
              </td>
              <th scope="row" className="px-4 py-3 text-left font-black text-slate-900">{team.displayName}</th>
              <td className="px-4 py-3">
                <span className="flex items-center gap-2">
                  <Flag code={team.countryCode} />
                  {team.city || <span className="font-bold text-amber-800">No city</span>}
                </span>
              </td>
              {MEDAL_COLUMNS.map(({ key }) => (
                <td key={key} className={`px-3 py-3 text-center tabular-nums ${team[key] ? '' : 'text-slate-400'}`}>{team[key]}</td>
              ))}
              <td className="px-3 py-3 text-center font-black tabular-nums">{team.total}</td>
              {byPoints && <td className="px-3 py-3 text-center font-black tabular-nums">{team.points}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One podium place: which team stands on it, and the coach shown for that team. */
function PlaceEditor({
  place,
  team,
  automatic,
  options,
  rivals,
  busy,
  onPick,
  onSaved,
  onNotice,
}: {
  place: number;
  team: AdminPodiumTeam;
  automatic: boolean;
  options: AdminTeam[];
  /** Teams with the same medals, when nobody has decided between them yet. */
  rivals: AdminTeam[];
  busy: boolean;
  onPick: (place: number, teamKey: string) => void;
  onSaved: () => Promise<void>;
  onNotice: Notice;
}) {
  const [coachName, setCoachName] = useState(team.coachName);
  const [displayName, setDisplayName] = useState(team.displayName);
  const [working, setWorking] = useState('');
  const changed = coachName !== team.coachName || displayName !== team.displayName;

  const save = async (fields: { coachName?: string; displayName?: string; coachPhotoUrl?: string }, message: string) => {
    await api.put('/admin/team-profiles', { teamName: team.teamName, ...fields });
    await onSaved();
    onNotice(message, 'success');
  };

  const run = async (label: string, action: () => Promise<void>, failure: string) => {
    setWorking(label);
    try {
      await action();
    } catch (err) {
      onNotice(reasonOf(err, failure), 'error');
    } finally {
      setWorking('');
    }
  };

  const upload = (file: File) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return onNotice('Choose a JPG, PNG or WebP photo.', 'error');
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return onNotice(`The photo must be smaller than ${MAX_PHOTO_MB} MB.`, 'error');
    void run(
      'Uploading…',
      async () => {
        const photo = (await uploadDirectToCloudinary({
          file,
          uploadType: 'CoachPhoto',
          onProgress: (percent) => setWorking(`Uploading… ${percent}%`),
        })) as { secure_url?: string };
        if (!photo.secure_url) throw new Error('No address returned');
        await save({ coachPhotoUrl: photo.secure_url }, 'Coach photo saved.');
      },
      'Could not upload the photo. Please try again.'
    );
  };

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-lg border px-2.5 py-1 text-xs font-black ${PLACE_COLOR[place] || 'border-slate-200 bg-white text-slate-700'}`}>
          {ordinal(place)} place
        </span>
        <span className="text-[11px] font-bold text-slate-500">
          {MEDAL_COLUMNS.map(({ key }) => team[key]).join(' / ')} medals
        </span>
      </div>

      <label className="block text-[11px] font-bold text-slate-600">
        Team
        <select value={automatic ? '' : team.teamKey} disabled={busy} onChange={(e) => onPick(place, e.target.value)} className={`${INPUT} mt-1`}>
          <option value="">{automatic ? `Automatic: ${team.displayName}` : 'Automatic (by ranking)'}</option>
          {options.map((option) => (
            <option key={option.teamKey} value={option.teamKey}>
              {ordinal(option.rank)} {option.displayName}
            </option>
          ))}
        </select>
      </label>
      {rivals.length > 0 && (
        <p className="flex gap-1.5 text-[11px] font-bold text-amber-800">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
          Same medals as {rivals.map((r) => r.displayName).join(', ')}. Choose the team for this place.
        </p>
      )}

      <div className="flex gap-3">
        <div className="grid h-32 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-300 bg-white">
          {team.coachPhotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coachPhoto(team.coachPhotoUrl, 300, 360)} alt={`Coach of ${team.displayName}`} className="h-full w-full object-cover" />
          ) : (
            <span className="px-2 text-center text-[11px] font-bold text-slate-500">No coach photo</span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-2">
          <label
            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus-within:outline-2 focus-within:outline-[#1E3A8A] ${
              working ? 'opacity-60' : 'cursor-pointer hover:bg-slate-100'
            }`}
          >
            <ImageUp className="h-4 w-4 shrink-0" />
            <span aria-live="polite">{working || (team.coachPhotoUrl ? 'Change photo' : 'Upload photo')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={working !== ''}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) upload(file);
              }}
            />
          </label>
          {team.coachPhotoUrl && (
            <button
              type="button"
              disabled={working !== ''}
              onClick={() => run('Removing…', () => save({ coachPhotoUrl: '' }, 'Coach photo removed.'), 'Could not remove the photo.')}
              className="inline-flex cursor-pointer items-center gap-1.5 px-1 text-[11px] font-bold text-slate-500 hover:text-red-600 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove photo
            </button>
          )}
        </div>
      </div>

      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run('Saving…', () => save({ coachName, displayName }, 'Coach and team name saved.'), 'Could not save these names.');
        }}
      >
        <label className="block text-[11px] font-bold text-slate-600">
          Coach name
          <input value={coachName} maxLength={80} onChange={(e) => setCoachName(e.target.value)} className={`${INPUT} mt-1`} />
        </label>
        <label className="block text-[11px] font-bold text-slate-600">
          Team name on the podium
          <input value={displayName} maxLength={100} placeholder={team.teamName} onChange={(e) => setDisplayName(e.target.value)} className={`${INPUT} mt-1`} />
        </label>
        <button
          type="submit"
          disabled={!changed || working !== ''}
          className="cursor-pointer rounded-xl bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-900 disabled:cursor-default disabled:opacity-40"
        >
          Save names
        </button>
      </form>
    </li>
  );
}

/** Overall team ranking of a tournament, and the podium announced on the public results page. */
export default function OverallStandingsTab({
  events,
  matches,
  onNotice,
}: {
  events: Array<{ _id: string; title: string; eventDate?: string }>;
  /** The search of the admin portal. */
  matches: (team: AdminTeam) => boolean;
  onNotice: Notice;
}) {
  const newest = useMemo(
    () => [...events].sort((a, b) => new Date(b.eventDate || 0).getTime() - new Date(a.eventDate || 0).getTime()),
    [events]
  );
  const [pickedEvent, setPickedEvent] = useState('');
  const eventId = pickedEvent || newest[0]?._id || '';
  const [loaded, setLoaded] = useState<{ eventId: string; data: AdminStandings } | null>(null);
  const [failed, setFailed] = useState(false);
  const [scope, setScope] = useState<Scope>('all');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    if (!eventId) return;
    try {
      const res = await api.get('/admin/standings', { params: { eventId }, skipCache: true });
      setLoaded({ eventId, data: res.data.data });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [eventId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const saveSettings = async (change: Partial<Settings>, message: string) => {
    setBusy(true);
    try {
      const res = await api.put('/admin/standings/settings', { eventId, ...change });
      setLoaded({ eventId, data: res.data.data });
      onNotice(message, 'success');
      return true;
    } catch (err) {
      onNotice(reasonOf(err, 'Could not save. Please try again.'), 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const data = loaded?.eventId === eventId ? loaded.data : null;
  if (!data) {
    return (
      <div className={PANEL}>
        <h2 className="text-xl font-black text-slate-900">Overall Standings</h2>
        {failed ? (
          <div role="alert" className="mt-2 flex flex-wrap items-center gap-3 text-xs font-bold text-red-700">
            Couldn’t load the team standings.
            <button type="button" onClick={() => void load()} className="cursor-pointer rounded-lg border border-red-200 bg-white px-3 py-1.5">Try again</button>
          </div>
        ) : (
          <p role="status" className="mt-2 text-xs font-semibold text-slate-500">
            {eventId ? 'Loading team standings…' : 'Create a tournament first.'}
          </p>
        )}
      </div>
    );
  }

  const { settings, cards } = data;
  const drafts = cards.total - cards.published;
  const results = data[scope];
  const byPoints = settings.rankBy === 'points';
  const shown = results.standings.filter(matches);
  const website = data.published;

  const pickTeam = (place: number, teamKey: string) => {
    // A team can stand on one place only, so picking it again moves it.
    const others = settings.overrides.filter(
      (o) => o.place !== place && o.teamKey !== teamKey && data.all.standings.some((team) => team.teamKey === o.teamKey)
    );
    void saveSettings(
      { overrides: teamKey ? [...others, { place, teamKey }] : others },
      teamKey ? `${ordinal(place)} place set by hand.` : `${ordinal(place)} place follows the ranking again.`
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className={`${PANEL} flex flex-col justify-between gap-4 lg:flex-row lg:items-center`}>
        <div>
          <h2 className="text-xl font-black text-slate-900">Overall Standings</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Medals of {plural(cards.total, 'saved result card')}: {cards.published} on the website, {plural(drafts, 'private draft')}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {newest.length > 1 && (
            <select aria-label="Tournament" value={eventId} onChange={(e) => setPickedEvent(e.target.value)} className={`${SELECT} max-w-64`}>
              {newest.map((event) => (
                <option key={event._id} value={event._id}>{event.title}</option>
              ))}
            </select>
          )}
          <div role="group" aria-label="Cards to count" className="flex rounded-xl border border-slate-300 bg-white p-0.5">
            {(['all', 'published'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={scope === value}
                onClick={() => setScope(value)}
                className={`cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-bold transition ${scope === value ? 'bg-[#1E3A8A] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {value === 'all' ? `All cards (${cards.total})` : `Published only (${cards.published})`}
              </button>
            ))}
          </div>
          <select
            aria-label="Rank teams by"
            value={settings.rankBy}
            disabled={busy}
            onChange={(e) => saveSettings({ rankBy: e.target.value as RankBy }, 'Ranking method saved.')}
            className={SELECT}
          >
            <option value="medals">Rank by medals (Gold first)</option>
            <option value="points">Rank by points (5 / 3 / 2 / 1)</option>
          </select>
          <button type="button" onClick={() => void load()} aria-label="Reload standings" className="cursor-pointer rounded-xl border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {failed && <p role="alert" className="text-xs font-bold text-red-700">Couldn’t refresh, so these standings may be out of date.</p>}
      {results.medalsWithoutTeam > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
          {plural(results.medalsWithoutTeam, 'medal')} not counted: the winner has no team on the result card.
        </p>
      )}

      {results.podium.length > 0 && (
        <section aria-label="Podium and announcement" className={`${PANEL} space-y-5`}>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div>
              <h3 className="text-base font-black text-slate-900">Podium and announcement</h3>
              <p className="mt-0.5 max-w-prose text-xs text-slate-500">
                Coach photos and names belong to the team, so they stay with it when the ranking changes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Teams on the podium"
                value={settings.size}
                disabled={busy}
                onChange={(e) => saveSettings({ size: Number(e.target.value) as Settings['size'] }, 'Podium size saved.')}
                className={SELECT}
              >
                <option value={3}>Top 3 teams</option>
                <option value={5}>Top 5 teams</option>
              </select>
              <button
                type="button"
                role="switch"
                aria-checked={settings.published}
                disabled={busy}
                onClick={() =>
                  settings.published ? saveSettings({ published: false }, 'The podium is no longer on the website.') : setConfirming(true)
                }
                className="flex cursor-pointer items-center gap-2.5 text-left text-xs font-black text-slate-900 disabled:opacity-60"
              >
                <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${settings.published ? 'bg-emerald-600' : 'bg-slate-300'}`}>
                  <span className={`h-5 w-5 rounded-full bg-white shadow transition ${settings.published ? 'translate-x-5' : ''}`} />
                </span>
                <span>
                  Publish Overall Podium to Website
                  <span className={`block text-[11px] font-bold ${settings.published ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {settings.published ? 'Live: everyone can see it' : 'Private: only admins can see it'}
                  </span>
                </span>
              </button>
            </div>
          </div>

          {scope === 'all' && drafts > 0 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
              This preview counts {plural(drafts, 'private draft')}. The website counts published cards only.
            </p>
          )}

          <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {results.podium.map((team) => (
              <PlaceEditor
                // A new team, or names saved elsewhere, start the form afresh.
                key={[team.place, team.teamKey, team.coachName, team.displayName].join('|')}
                place={team.place}
                team={team}
                automatic={!team.manual}
                options={results.standings}
                rivals={team.manual ? [] : results.standings.filter((t) => t.tied && t.rank === team.rank && t.teamKey !== team.teamKey)}
                busy={busy}
                onPick={pickTeam}
                onSaved={load}
                onNotice={onNotice}
              />
            ))}
          </ol>
        </section>
      )}

      {results.standings.length === 0 ? (
        <p className={`${PANEL} text-xs font-semibold text-slate-500`}>
          {scope === 'published' && drafts > 0
            ? 'No result card is published yet. Choose “All cards” to preview the ranking.'
            : 'The ranking appears here as soon as a result card is saved.'}
        </p>
      ) : shown.length === 0 ? (
        <p className={`${PANEL} text-xs font-semibold text-slate-500`}>No team matches the search.</p>
      ) : (
        <StandingsTable teams={shown} byPoints={byPoints} />
      )}

      {confirming && (
        <ConfirmDialog
          title="Publish the overall podium to the website?"
          confirmLabel="Publish podium"
          busy={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={async () => {
            if (await saveSettings({ published: true }, 'The overall podium is live on the results page.')) setConfirming(false);
          }}
        >
          {website.podium.length === 0 ? (
            <p className="text-amber-800">No result card is published yet, so there is nothing to announce. Publish the result cards first.</p>
          ) : (
            <>
              <p>Visitors will see this podium and the full team table, counted from {plural(cards.published, 'published card')}:</p>
              <ol className="space-y-1 text-slate-900">
                {website.podium.map((team) => (
                  <li key={team.place}>
                    {ordinal(team.place)}: {team.displayName}
                    {!team.coachPhotoUrl && <span className="text-amber-800"> (no coach photo)</span>}
                  </li>
                ))}
              </ol>
              {drafts > 0 && <p className="text-amber-800">{plural(drafts, 'draft card')} not counted yet. Publishing them later changes the ranking on the website.</p>}
            </>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
