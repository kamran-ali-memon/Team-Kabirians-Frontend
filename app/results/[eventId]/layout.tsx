import type { Metadata } from 'next';

type Props = {
  params: Promise<{ eventId: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventId } = await params;
  const apiUrl = (
    process.env.NEXT_PUBLIC_API_URL || 
    'https://team-kabirians-backend-1.onrender.com/api/v1'
  ).replace(/\/$/, '');

  try {
    const res = await fetch(`${apiUrl}/public/results/${encodeURIComponent(eventId)}`, {
      next: { revalidate: 3600 },
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      const event = json.data?.event;
      if (event?.title) {
        return {
          title: `${event.title} - Official Results`,
          description: `Official published competition results, medalists, and category standings for ${event.title} organized by Team Kabirians Taekwondo and Pakistan Taekwondo Lovers.`,
          alternates: {
            canonical: `/results/${eventId}`,
          },
          openGraph: {
            title: `${event.title} - Official Results`,
            description: `Official winners and category standings for ${event.title}.`,
            url: `https://www.tkdloverspak.com/results/${eventId}`,
            images: event.coverImageUrl ? [{ url: event.coverImageUrl, alt: event.title }] : undefined,
          },
        };
      }
    }
  } catch {
    // fallback if fetch fails
  }

  return {
    title: 'Tournament Results & Medals',
    description: 'Official tournament competition results from Team Kabirians Taekwondo.',
    alternates: {
      canonical: `/results/${eventId}`,
    },
  };
}

export default function EventResultLayout({ children }: { children: React.ReactNode }) {
  return children;
}

