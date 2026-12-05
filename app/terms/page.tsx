import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/LegalPage';
import { OG_IMAGE } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'Terms for using the Team Kabirians Taekwondo website and championship registration portal.',
  alternates: { canonical: '/terms' },
  openGraph: { title: 'Terms of Use | Team Kabirians Taekwondo', url: 'https://www.tkdloverspak.com/terms', images: [OG_IMAGE], type: 'website' },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="5 December 2026"
      intro="By using this website or creating a Team Head account you agree to these terms."
      sections={[
        {
          heading: 'Accounts',
          body: (
            <ul>
              <li>You must provide accurate information and keep your password confidential. You are responsible for activity on your account.</li>
              <li>You confirm you have permission from each athlete (and, for minors, their parent or guardian) to register them and share their details.</li>
            </ul>
          ),
        },
        {
          heading: 'Registrations and payments',
          body: (
            <ul>
              <li>A registration is confirmed only after the organisers verify your payment.</li>
              <li>Fees, deadlines and late fees are set per event and shown on the event page. Refund rules, if any, are set out in each event’s rule book.</li>
              <li>Uploading false payment information may lead to disqualification and account removal.</li>
            </ul>
          ),
        },
        {
          heading: 'Competition content',
          body: <p>By submitting performance videos you allow the organisers to use them for judging, and to show them in results and event promotion unless you ask us not to.</p>,
        },
        {
          heading: 'Acceptable use',
          body: <p>Do not attempt to access other teams’ data, interfere with the site’s operation, or upload unlawful or harmful content.</p>,
        },
        {
          heading: 'Results',
          body: <p>Official results are those published by the organisers on this site. Disputes must be raised with the organisers according to the event rule book.</p>,
        },
        {
          heading: 'Contact',
          body: (
            <p>Questions about these terms? <Link href="/contact" className="font-semibold text-[#1E3A8A] underline underline-offset-2">Contact us</Link>.</p>
          ),
        },
      ]}
    />
  );
}
