import type { Metadata } from 'next';

type Props = {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const apiUrl = (
    process.env.NEXT_PUBLIC_API_URL || 
    'https://team-kabirians-backend-1.onrender.com/api/v1'
  ).replace(/\/$/, '');

  try {
    const res = await fetch(`${apiUrl}/events/public`, {
      next: { revalidate: 3600 },
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      const events = Array.isArray(json.data) ? json.data : [];
      const ev = events.find((e: { _id: string }) => e._id === id);
      if (ev?.title) {
        return {
          title: `Register: ${ev.title}`,
          description: `Register athletes and submit team entries for ${ev.title} organized by Team Kabirians Taekwondo and Pakistan Taekwondo Lovers.`,
          alternates: {
            canonical: `/events/${id}/register`,
          },
          openGraph: {
            title: `Register: ${ev.title} | Team Kabirians`,
            description: `Official registration portal for ${ev.title}. Submit athlete entries and category choices.`,
            url: `https://www.tkdloverspak.com/events/${id}/register`,
            images: ev.coverImageUrl ? [{ url: ev.coverImageUrl, alt: ev.title }] : undefined,
          },
        };
      }
    }
  } catch {
    // Fallback
  }

  return {
    title: 'Tournament Registration',
    description: 'Official tournament registration portal for Team Kabirians Taekwondo events.',
    alternates: {
      canonical: `/events/${id}/register`,
    },
  };
}

export default function EventDynamicLayout({ children }: { children: React.ReactNode }) {
  return children;
}

