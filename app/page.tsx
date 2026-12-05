import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';
import HomePageClient from '@/components/HomePageClient';

export const metadata: Metadata = {
  title: { absolute: 'Team Kabirians Taekwondo | Pakistan Taekwondo Lovers' },
  description:
    'Official portal of Team Kabirians Taekwondo, associated with Pakistan Taekwondo Lovers. Explore upcoming martial arts championships, athlete profiles, and published tournament results in Pakistan.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Team Kabirians Taekwondo | Martial Arts & Events Portal',
    description:
      'Premier Taekwondo club in Kabirwala, Pakistan. Upcoming martial arts championships, registrations, and official competition results.',
    url: 'https://www.tkdloverspak.com',
    images: [OG_IMAGE],
    type: 'website',
  },
};

export default function HomePage() {
  return <HomePageClient />;
}
