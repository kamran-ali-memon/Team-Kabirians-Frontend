import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Contact Us | Admissions & Inquiries',
  description:
    'Contact Team Kabirians Taekwondo in Kabirwala, Pakistan. Inquire about club memberships, free trial sessions, event affiliations, or tournament entries.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contact Team Kabirians Taekwondo | Get in Touch',
    description:
      'Reach out to Master Muhammad Asif Ali Nadir and the Team Kabirians administration for admissions and tournament inquiries.',
    url: 'https://www.tkdloverspak.com/contact',
    images: [OG_IMAGE],
    type: 'website',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
