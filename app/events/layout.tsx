import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Championships & Tournaments',
  description:
    'Explore upcoming Taekwondo championships, national open tournaments, and online international video competitions across Pakistan. Download rule books and register teams.',
  alternates: {
    canonical: '/events',
  },
  openGraph: {
    title: 'Taekwondo Events & Competitions | Team Kabirians',
    description:
      'Official competition calendar, tournament registration deadlines, and rule books by Team Kabirians and Pakistan Taekwondo Lovers.',
    url: 'https://www.tkdloverspak.com/events',
    images: [OG_IMAGE],
    type: 'website',
  },
};

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
