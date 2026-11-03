import type { Metadata } from 'next';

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
  },
};

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
