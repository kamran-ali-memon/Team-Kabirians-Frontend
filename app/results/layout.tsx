import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Championship Results & Standings',
  description:
    'Official published tournament results, medal standings, and competitor awards from national and international championships by Team Kabirians and Pakistan Taekwondo Lovers.',
  alternates: {
    canonical: '/results',
  },
  openGraph: {
    title: 'Competition Results & Standings | Team Kabirians Taekwondo',
    description:
      'View verified results, winners, and category medalists for Taekwondo competitions across Pakistan.',
    url: 'https://www.tkdloverspak.com/results',
    images: [OG_IMAGE],
    type: 'website',
  },
};

export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
