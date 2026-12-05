import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Athletes & Coaching Staff',
  description:
    'Meet the dedicated athletes, black belt masters, national medalists, and coaching team representing Team Kabirians Taekwondo across Pakistan.',
  alternates: {
    canonical: '/team',
  },
  openGraph: {
    title: 'Team Kabirians Athletes & Coaches | Official Roster',
    description:
      'Explore portraits and profiles of champions and instructors from the Team Kabirians Taekwondo archive.',
    url: 'https://www.tkdloverspak.com/team',
    images: [OG_IMAGE],
    type: 'website',
  },
};

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
