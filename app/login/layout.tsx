import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Team Head Login',
  description: 'Log in to the Team Kabirians portal to manage athletes, registrations and payments.',
  alternates: { canonical: '/login' },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
