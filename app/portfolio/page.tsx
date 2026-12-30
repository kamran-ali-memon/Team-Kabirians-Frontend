import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Portfolio & Achievements Archive',
  description:
    'Comprehensive portfolio showcasing national and international championship achievements, seminars, and historic team milestones of Team Kabirians.',
  alternates: {
    canonical: '/portfolio',
  },
  openGraph: {
    title: 'Portfolio & Achievements | Team Kabirians Taekwondo',
    description:
      'Archived milestones, tournament participation, and honors earned by Team Kabirians since 1995.',
    url: 'https://www.tkdloverspak.com/portfolio',
    images: [OG_IMAGE],
    type: 'website',
  },
};

export const revalidate = 60;

export { default } from '../gallery/page';
