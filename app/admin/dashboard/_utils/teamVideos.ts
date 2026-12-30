import { getEntityEventId, getTeamGroupKey, groupRegistrationsByTeam, isRegApproved } from './adminHelpers';
import { buildEventSlots, type EventSlot } from './eventSlots';
import { divisionNames } from './savedCards';

export type TeamVideoStatus = 'empty' | 'pending' | 'partial' | 'complete';

export interface TeamVideoProgress {
  key: string;
  eventId: string;
  eventTitle: string;
  teamName: string;
  coachName: string;
  coachPhone: string;
  coachEmail: string;
  /** The team's approved registration batches. */
  registrations: any[];
  slots: EventSlot[];
  total: number;
  submitted: number;
  pending: number;
  percent: number;
  status: TeamVideoStatus;
}

export const hasVideo = (slot: EventSlot) => slot.videoUrl !== '';

const contact = (value: string) => (['', '—', 'N/A'].includes(value.trim()) ? '' : value.trim());

/** Video progress of every approved team in the given tournaments; most missing videos first. */
export const buildTeamVideoProgress = (
  events: any[],
  registrations: any[],
  categories: any[]
): TeamVideoProgress[] => {
  const approved = registrations.filter((r) => isRegApproved(r.registrationStatus || r.status));

  return events
    .flatMap((event) => {
      const eventId = String(event._id || event.id);
      const eventRegs = approved.filter((r) => getEntityEventId(r) === eventId);
      const slotsByTeam = new Map<string, EventSlot[]>();
      buildEventSlots(eventRegs, categories, eventId).forEach((slot) => {
        const teamKey = getTeamGroupKey(slot.registration);
        slotsByTeam.set(teamKey, [...(slotsByTeam.get(teamKey) || []), slot]);
      });

      return groupRegistrationsByTeam(eventRegs).map((team): TeamVideoProgress => {
        const slots = slotsByTeam.get(team.groupKey) || [];
        const total = slots.length;
        const submitted = slots.filter(hasVideo).length;
        return {
          key: `${eventId}|${team.groupKey}`,
          eventId,
          eventTitle: event.title || 'Tournament',
          teamName: team.teamName,
          coachName: contact(team.coachName),
          coachPhone: contact(team.coachPhone),
          coachEmail: contact(team.coachEmail),
          registrations: team.batches,
          slots,
          total,
          submitted,
          pending: total - submitted,
          // Rounded down, so 100% always means nothing is missing.
          percent: total > 0 ? Math.floor((submitted / total) * 100) : 0,
          status: total === 0 ? 'empty' : submitted === 0 ? 'pending' : submitted === total ? 'complete' : 'partial',
        };
      });
    })
    .sort((a, b) => b.pending - a.pending || a.teamName.localeCompare(b.teamName));
};

export interface CategoryVideoGroup {
  key: string;
  name: string;
  slots: EventSlot[];
  divisions: Array<{ name: string; submitted: EventSlot[]; pending: EventSlot[] }>;
}

const groupBy = <T>(items: T[], keyOf: (item: T) => string): T[][] => {
  const groups = new Map<string, T[]>();
  items.forEach((item) => groups.set(keyOf(item), [...(groups.get(keyOf(item)) || []), item]));
  return [...groups.values()];
};

/** Category → division breakdown of one team, divisions in the category's own order. */
export const groupSlotsByCategory = (slots: EventSlot[]): CategoryVideoGroup[] =>
  groupBy(slots, (s) => String(s.category?._id || s.categoryName.toLowerCase()))
    .map((categorySlots) => {
      const { category, categoryName } = categorySlots[0];
      const order = category ? divisionNames(category).map((d) => d.toLowerCase()) : [];
      const rank = (name: string) => {
        const index = order.indexOf(name.toLowerCase());
        return index === -1 ? order.length : index;
      };
      const byName = (a: EventSlot, b: EventSlot) => a.playerName.localeCompare(b.playerName);
      return {
        key: String(category?._id || categoryName),
        name: categoryName,
        slots: categorySlots,
        divisions: groupBy(categorySlots, (s) => s.subCategory.toLowerCase())
          .map((divisionSlots) => ({
            name: divisionSlots[0].subCategory,
            submitted: divisionSlots.filter(hasVideo).sort(byName),
            pending: divisionSlots.filter((s) => !hasVideo(s)).sort(byName),
          }))
          .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name, undefined, { numeric: true })),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
