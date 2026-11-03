import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Photo Gallery & Championship Moments',
  description:
    'Browse historic tournament photographs, belt test ceremonies, medal presentations, and community activities from the Team Kabirians Taekwondo archive.',
  alternates: {
    canonical: '/gallery',
  },
  openGraph: {
    title: 'Team Kabirians Taekwondo | Photo Gallery & Historic Moments',
    description:
      'Photographs and historical archive of championships, medal ceremonies, and martial arts training in Pakistan.',
    url: 'https://www.tkdloverspak.com/gallery',
  },
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
