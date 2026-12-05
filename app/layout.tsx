import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SITE_URL, OG_IMAGE } from '@/lib/siteConfig';


export const viewport: Viewport = {
  themeColor: '#1E3A8A',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Team Kabirians Taekwondo | Premier Martial Arts & Events Portal Pakistan',
    template: '%s | Team Kabirians Taekwondo',
  },
  description:
    'Official portal of Team Kabirians Taekwondo, proudly associated with Pakistan Taekwondo Lovers. Explore national and international tournaments, athlete profiles, championship results, and martial arts training in Pakistan.',
  authors: [{ name: 'Team Kabirians Taekwondo', url: SITE_URL }],
  creator: 'Team Kabirians Taekwondo',
  publisher: 'Pakistan Taekwondo Lovers',
  applicationName: 'Team Kabirians Event Portal',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: 'Team Kabirians Taekwondo | Premier Martial Arts & Events Portal',
    description:
      'Official portal of Team Kabirians Taekwondo and Pakistan Taekwondo Lovers. Explore tournaments, online championships, athlete profiles, and verified competition results.',
    url: SITE_URL,
    siteName: 'Team Kabirians Taekwondo',
    images: [OG_IMAGE],
    locale: 'en_PK',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Team Kabirians Taekwondo | Premier Martial Arts & Events Portal',
    description:
      'Official portal of Team Kabirians Taekwondo and Pakistan Taekwondo Lovers. Tournaments, athlete archives, and verified results.',
    images: ['/assets/team-kabirians-full.png'],
    creator: '@TeamKabirians',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'lcdZDo6-feaPzoeTMAvIgBHXDKlqCnhey2jARX_vLFQ',
  },
};

const sportsOrganizationSchema = {
  '@context': 'https://schema.org',
  '@type': ['SportsClub', 'SportsActivityLocation'],
  name: 'Team Kabirians Taekwondo',
  alternateName: 'Pakistan Taekwondo Lovers',
  url: SITE_URL,
  logo: `${SITE_URL}/assets/team-kabirians-shield.png`,
  image: `${SITE_URL}/assets/team-kabirians-full.png`,
  description:
    'Premier Taekwondo club and martial arts event management organization in Pakistan, proudly associated with Pakistan Taekwondo Lovers. Founded by Master Muhammad Asif Ali Nadir in Kabirwala.',
  sport: 'Taekwondo',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Kabirwala',
    addressRegion: 'Punjab',
    addressCountry: 'PK',
  },
  founder: {
    '@type': 'Person',
    name: 'Master Muhammad Asif Ali Nadir',
  },
  foundingDate: '1995',
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+923017937965',
    contactType: 'customer service',
    areaServed: 'PK',
    availableLanguage: ['English', 'Urdu'],
  },
  sameAs: ['https://wa.me/923017937965'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(sportsOrganizationSchema).replace(/</g, '\\u003c'),
          }}
        />
      </head>
      <body className="antialiased bg-[#F8FAFC]">
        {children}
      </body>
    </html>
  );
}
