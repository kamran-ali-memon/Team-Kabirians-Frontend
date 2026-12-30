'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, Phone, Play, User, Users } from 'lucide-react';
import { getSafeExternalVideoUrl } from '@/components/UniversalAthletePlayer';
import SearchEmpty from './SearchEmpty';
import type { AdminSearch } from '../_utils/adminSearch';
import type { EventSlot } from '../_utils/eventSlots';
import {
  buildTeamVideoProgress,
  groupSlotsByCategory,
  hasVideo,
  type TeamVideoProgress,
  type TeamVideoStatus,
} from '../_utils/teamVideos';

type Filter = 'all' | Exclude<TeamVideoStatus, 'empty'>;

const FILTERS: Array<{ id: Filter; label: string; hint: string }> = [
  { id: 'all', label: 'All Teams', hint: 'Every approved team' },
  { id: 'pending', label: 'All Pending', hint: 'No video submitted yet' },
  { id: 'partial', label: 'Partially Submitted', hint: 'Some videos are still missing' },
  { id: 'complete', label: '100% Completed', hint: 'Every video is submitted' },
];

const SUBMITTED = 'border-emerald-200 bg-emerald-50 text-emerald-700';
const PENDING = 'border-amber-300 bg-amber-50 text-amber-800';
const NOTHING_YET = 'border-red-200 bg-red-50 text-red-700';

/** With more matches than this, teams stay closed while searching so the list can still be scanned. */
const AUTO_OPEN_LIMIT = 5;

function SlotRow({ slot, onWatch }: { slot: EventSlot; onWatch: (slot: EventSlot) => void }) {
  const submitted = hasVideo(slot);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_6.5rem_5.5rem]">
      <span className="break-words text-xs font-black text-slate-900">{slot.playerName}</span>
      <span className="row-start-2 min-w-0 break-words text-[11px] font-semibold text-slate-500 sm:row-start-auto">
        {slot.categoryName} &middot; <span className="text-[#1E3A8A]">{slot.subCategory}</span>
      </span>
      <span
        className={`justify-self-end rounded-full border px-2.5 py-0.5 text-[11px] font-black sm:justify-self-start ${
          submitted ? SUBMITTED : PENDING
        }`}
      >
        {submitted ? 'SUBMITTED' : 'PENDING'}
      </span>
      <span className="row-start-2 justify-self-end sm:row-start-auto">
        {submitted && (
          <button
            type="button"
            onClick={() => onWatch(slot)}
            aria-label={`Watch ${slot.playerName}, ${slot.categoryName}, ${slot.subCategory}`}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-purple-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-purple-700"
          >
            <Play className="h-3 w-3 fill-current" />
            Watch
          </button>
        )}
      </span>
    </li>
  );
}

function TeamBreakdown({ slots, onWatch }: { slots: EventSlot[]; onWatch: (slot: EventSlot) => void }) {
  return (
    <div className="space-y-4">
      {groupSlotsByCategory(slots).map((category) => (
        <section key={category.key} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <h4 className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-black text-slate-900">
            <span className="break-words">{category.name}</span>
            <span className="font-bold text-slate-500">
              {category.slots.filter(hasVideo).length} of {category.slots.length} submitted
            </span>
          </h4>
          {category.divisions.map((division) => (
            <div key={division.name} className="border-b border-slate-200 last:border-b-0">
              <h5 className="bg-slate-50 px-4 py-1.5 text-[11px] font-bold text-[#1E3A8A]">{division.name}</h5>
              <ul className="divide-y divide-slate-100">
                {[...division.submitted, ...division.pending].map((slot) => (
                  <SlotRow key={slot.key} slot={slot} onWatch={onWatch} />
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

function TeamCard({
  team,
  slots,
  showEvent,
  open,
  onToggle,
  onWatch,
  query,
}: {
  team: TeamVideoProgress;
  /** Entries to list; fewer than team.slots when the search matches single athletes. */
  slots: EventSlot[];
  showEvent: boolean;
  open: boolean;
  onToggle: () => void;
  onWatch: (slot: EventSlot) => void;
  query: string;
}) {
  const panelId = `team-videos-${team.key}`;
  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="grid w-full cursor-pointer gap-4 px-4 py-4 text-left transition hover:bg-slate-50 sm:px-5 lg:grid-cols-[minmax(0,1fr)_auto_13rem_1.25rem] lg:items-center"
      >
        <span className="min-w-0">
          <span className="block break-words text-sm font-black text-slate-900">{team.teamName}</span>
          {showEvent && <span className="mt-0.5 block break-words text-[11px] font-bold text-purple-700">{team.eventTitle}</span>}
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-semibold text-slate-500">
            {team.coachName && (
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3" aria-hidden /> {team.coachName}
              </span>
            )}
            {(team.coachPhone || team.coachEmail) && (
              <span className="inline-flex min-w-0 items-center gap-1 break-all">
                <Phone className="h-3 w-3 shrink-0" aria-hidden /> {team.coachPhone || team.coachEmail}
              </span>
            )}
          </span>
        </span>

        <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-black">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">{team.total} total</span>
          <span className={`rounded-full border px-2.5 py-1 ${SUBMITTED}`}>{team.submitted} submitted</span>
          {team.pending > 0 && (
            <span className={`rounded-full border px-2.5 py-1 ${team.submitted === 0 ? NOTHING_YET : PENDING}`}>
              {team.pending} pending
            </span>
          )}
        </span>

        <span className="block">
          <span className="block text-[11px] font-bold text-slate-600">
            {team.total === 0 ? 'No athletes entered' : `${team.percent}% complete`}
          </span>
          <span className="mt-1 block h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
            <span
              className={`block h-full rounded-full ${team.status === 'complete' ? 'bg-emerald-500' : 'bg-amber-500'}`}
              style={{ width: `${team.percent}%` }}
            />
          </span>
        </span>

        <ChevronDown
          className={`hidden h-5 w-5 text-slate-400 transition-transform lg:block ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {open && (
        <div id={panelId} className="border-t border-slate-200 bg-slate-50/60 p-3 sm:p-4">
          {slots.length < team.slots.length && (
            <p className="mb-3 text-[11px] font-semibold text-slate-600">
              Showing {slots.length} of {team.slots.length} entries, matching &lsquo;{query}&rsquo;.
            </p>
          )}
          {slots.length === 0 ? (
            <p className="text-xs font-semibold text-slate-500">This team has no athletes in its approved registration.</p>
          ) : (
            <TeamBreakdown slots={slots} onWatch={onWatch} />
          )}
        </div>
      )}
    </li>
  );
}

/** Which approved teams have sent their videos, and exactly which athlete entries are still missing. */
export default function TeamVideoTracker({
  events,
  registrations,
  categories,
  initialEventId,
  search,
  onClearSearch,
  onWatch,
}: {
  /** Online tournaments. */
  events: any[];
  registrations: any[];
  categories: any[];
  /** Tournament already open in the review folders. */
  initialEventId?: string;
  search: AdminSearch;
  onClearSearch: () => void;
  onWatch: (video: any) => void;
}) {
  const [eventId, setEventId] = useState(initialEventId || 'all');
  const [filter, setFilter] = useState<Filter>('all');
  // Teams opened or closed by hand. Kept per query, so a new search starts from its own default.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const scope = useMemo(
    () => (eventId === 'all' ? events : events.filter((ev) => String(ev._id || ev.id) === eventId)),
    [events, eventId]
  );
  const teams = useMemo(() => buildTeamVideoProgress(scope, registrations, categories), [scope, registrations, categories]);

  const found = useMemo(() => {
    const all = teams.map((team) => ({ team, slots: team.slots, wholeTeam: true }));
    if (!search.active) return all;
    const matching = all.flatMap(({ team }) => {
      const wholeTeam = team.registrations.some(search.team);
      const slots = wholeTeam ? team.slots : team.slots.filter(search.slot);
      return wholeTeam || slots.length > 0 ? [{ team, slots, wholeTeam }] : [];
    });
    if (matching.length > 0) return matching;
    // Nothing inside matches, but the query may be a tournament's title.
    const eventIds = new Set(scope.filter(search.event).map((ev) => String(ev._id || ev.id)));
    return all.filter(({ team }) => eventIds.has(team.eventId));
  }, [teams, scope, search]);

  const inFilter = (id: Filter) => found.filter(({ team }) => id === 'all' || team.status === id);
  const shown = inFilter(filter);
  const totals = found.reduce(
    (sum, { team }) => ({ total: sum.total + team.total, submitted: sum.submitted + team.submitted }),
    { total: 0, submitted: 0 }
  );

  const watch = (slot: EventSlot) =>
    onWatch({
      url: getSafeExternalVideoUrl(slot.videoUrl, slot.youtubeId),
      videoProvider: slot.videoProvider,
      youtubeId: slot.youtubeId,
      playerName: slot.playerName,
      teamName: slot.teamName,
      categoryName: slot.categoryName,
      subName: slot.subCategory,
      eventId: String(slot.registration.eventId?._id || slot.registration.eventId || ''),
      registrationId: slot.registrationId,
      athleteId: slot.athleteId,
      athleteIndex: slot.athleteIndex,
      categoryId: slot.categoryId,
      categoryIndex: slot.categoryIndex,
      pool: slot.pool,
    });

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <h3 className="text-base font-black text-slate-900">Team Video Tracker</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Approved registrations only. Open a team to see which athletes still owe a video.
            </p>
          </div>
          <label className="block text-[11px] font-bold text-slate-600">
            Tournament
            <select
              value={scope.length === 0 ? 'all' : eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="mt-1 block w-full max-w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-[#1E3A8A] md:w-72"
            >
              <option value="all">All online tournaments</option>
              {events.map((ev) => (
                <option key={String(ev._id || ev.id)} value={String(ev._id || ev.id)}>
                  {ev.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div role="group" aria-label="Filter teams by video status" className="flex flex-wrap gap-2">
          {FILTERS.map(({ id, label, hint }) => (
            <button
              key={id}
              type="button"
              title={hint}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-bold transition ${
                filter === id
                  ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#1E3A8A]'
              }`}
            >
              {label} ({inFilter(id).length})
            </button>
          ))}
        </div>

        <p className="border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
          {found.length} {found.length === 1 ? 'team' : 'teams'} &middot; {totals.total} entries &middot;{' '}
          <span className="font-black text-emerald-700">{totals.submitted} submitted</span> &middot;{' '}
          <span className="font-black text-amber-800">{totals.total - totals.submitted} pending</span>
        </p>
      </div>

      {shown.length === 0 ? (
        search.active ? (
          <SearchEmpty
            query={search.query}
            onClear={onClearSearch}
            onWiden={
              filter !== 'all' || eventId !== 'all'
                ? () => {
                    setFilter('all');
                    setEventId('all');
                  }
                : undefined
            }
            widenLabel="Look in all teams"
          />
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-2xs">
            <Users className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-black text-slate-900">
              {teams.length === 0 ? 'No approved teams yet' : 'No teams in this filter'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {teams.length === 0
                ? 'Teams appear here once their registration is approved.'
                : 'Choose another filter to see the other teams.'}
            </p>
          </div>
        )
      ) : (
        <ul className="space-y-3">
          {shown.map(({ team, slots, wholeTeam }) => {
            const stateKey = `${search.query}|${team.key}`;
            const open = toggled[stateKey] ?? (!wholeTeam && shown.length <= AUTO_OPEN_LIMIT);
            return (
              <TeamCard
                key={team.key}
                team={team}
                slots={slots}
                showEvent={scope.length > 1}
                open={open}
                onToggle={() => setToggled((prev) => ({ ...prev, [stateKey]: !open }))}
                onWatch={watch}
                query={search.query}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}
