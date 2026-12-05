import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'About Us | History & Vision',
  description:
    'Discover the history, leadership, and vision of Team Kabirians Taekwondo, founded in 1995 by Master Muhammad Asif Ali Nadir in Kabirwala. Proudly associated with Pakistan Taekwondo Lovers.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About Team Kabirians Taekwondo | History & Mission',
    description:
      'Empowering youth through martial arts discipline and competition excellence in Pakistan. Learn about our legacy since 1995.',
    url: 'https://www.tkdloverspak.com/about',
    images: [OG_IMAGE],
    type: 'website',
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
