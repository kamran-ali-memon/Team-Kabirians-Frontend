import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Register Your Team',
  description: 'Create a Team Head account to register athletes for Team Kabirians and Pakistan Taekwondo Lovers championships.',
  alternates: { canonical: '/register' },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
