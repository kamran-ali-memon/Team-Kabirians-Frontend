import PublicFrame from '@/components/PublicFrame';
import EventResults from '@/components/site/EventResults';

export default async function EventResultsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return (
    <PublicFrame>
      <EventResults eventId={eventId} />
    </PublicFrame>
  );
}
