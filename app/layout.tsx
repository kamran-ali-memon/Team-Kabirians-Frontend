import type { Metadata } from 'next';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://teamkabirians.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Kabirians Event Portal',
  description: 'Competition & Event Management System',
  icons: {
    icon: [
      { url: '/icon.png' },
      { url: '/assets/team kabirians.png' },
    ],
    shortcut: '/assets/team kabirians.png',
    apple: '/assets/team kabirians.png',
  },
  verification: {
    google: 'lcdZDo6-feaPzoeTMAvIgBHXDKlqCnhey2jARX_vLFQ',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#F8FAFC]">
        {children}
      </body>
    </html>
  );
}
