import PublicFrame from '@/components/PublicFrame';
import EventList from '@/components/site/EventList';
import Head from '@/components/site/Head';
import { sortEvents } from '@/lib/site/events';
import { getPublicData } from '@/lib/site/server';

export const revalidate = 60;

export default async function EventsPage() {
  const { events } = await getPublicData();
  // SportsEvent structured data for search engines
  const schemas = sortEvents(events ?? []).map((event) => ({
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: event.title,
    description: event.description || `Taekwondo championship organized by Team Kabirians and Pakistan Taekwondo Lovers.`,
    startDate: event.eventDate || undefined,
    eventStatus: event.eventEnded ? 'https://schema.org/EventCompleted' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: event.eventType === 'online' ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: 'Kabirwala / Pakistan',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Kabirwala',
        addressRegion: 'Punjab',
        addressCountry: 'PK',
      },
    },
    organizer: {
      '@type': 'SportsOrganization',
      name: 'Team Kabirians Taekwondo',
      url: 'https://www.tkdloverspak.com',
    },
    image: event.coverImageUrl || 'https://www.tkdloverspak.com/assets/team-kabirians-full.png',
  }));

  return (
    <PublicFrame>
      {schemas.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas).replace(/</g, '\\u003c') }}
        />
      )}
      <div id="v-events">
        <Head
          n={46}
          y="31%"
          title="Events and competitions"
          lead="Upcoming competitions, event dates, registration details, and rules in one place."
        />
        <EventList />
      </div>
    </PublicFrame>
  );
}
