import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/LegalPage';
import { OG_IMAGE } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Team Kabirians Taekwondo collects, uses and protects personal data of coaches, athletes and parents.',
  alternates: { canonical: '/privacy' },
  openGraph: { title: 'Privacy Policy | Team Kabirians Taekwondo', url: 'https://www.tkdloverspak.com/privacy', images: [OG_IMAGE], type: 'website' },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="5 December 2026"
      intro="Team Kabirians Taekwondo (“we”, “us”), in association with Pakistan Taekwondo Lovers, runs this website and its event registration portal. This policy explains what personal data we collect, why, and the choices you have."
      sections={[
        {
          heading: 'Information we collect',
          body: (
            <ul>
              <li><strong>Team Head accounts:</strong> name, team or club name, email address, phone number and a securely hashed password. Optional profile details such as CNIC and address if you choose to add them.</li>
              <li><strong>Athlete registrations:</strong> athlete name, age, gender, belt, CNIC/B-form number (if provided) and the competition categories entered.</li>
              <li><strong>Payments:</strong> transaction ID, payment date and the payment slip image you upload. We do not collect or store card numbers.</li>
              <li><strong>Competition videos:</strong> performance videos submitted for online championships.</li>
              <li><strong>Contact form messages:</strong> your name, email, subject and message.</li>
            </ul>
          ),
        },
        {
          heading: 'Children’s data',
          body: (
            <p>Many athletes are under 18. Athlete data must be submitted by a coach, Team Head or parent/guardian who has the consent of the athlete’s parent or guardian. Only the information needed to run the competition is requested. Parents or guardians may ask us to review, correct or delete their child’s data at any time.</p>
          ),
        },
        {
          heading: 'How we use your information',
          body: (
            <ul>
              <li>To create and manage your portal account and team registrations.</li>
              <li>To verify payments, issue entry slips and organise competition categories.</li>
              <li>To judge submitted performances and publish official results (athlete name, team and placing).</li>
              <li>To reply to your enquiries and send important event or account messages (for example password resets).</li>
            </ul>
          ),
        },
        {
          heading: 'Who can see your information',
          body: (
            <>
              <p>Registration, payment and contact details are visible only to you and to authorised tournament administrators. Published results show athlete names, teams and placings. Competition videos may be uploaded as unlisted videos for judging.</p>
              <p>We use trusted service providers to operate the site: hosting (Heroku), database hosting (MongoDB), file storage (Cloudinary), video hosting (YouTube) and email delivery. We do not sell personal data.</p>
            </>
          ),
        },
        {
          heading: 'How long we keep it',
          body: <p>Account data is kept while your account is active. Registration, payment and result records are kept for as long as needed for the championship, its records and any disputes, and are then deleted or anonymised.</p>,
        },
        {
          heading: 'Security',
          body: <p>Passwords are stored as one-way hashes, all traffic is encrypted over HTTPS, and access to registration data is restricted by account. No system is perfectly secure, so please use a strong, unique password.</p>,
        },
        {
          heading: 'Your choices and rights',
          body: (
            <p>You can view and update your profile in the Team Head portal. To request a copy, correction or deletion of your data or your athletes’ data, <Link href="/contact" className="font-semibold text-[#1E3A8A] underline underline-offset-2">contact us</Link>.</p>
          ),
        },
        {
          heading: 'Changes to this policy',
          body: <p>We may update this policy. The “Last updated” date above shows when it last changed.</p>,
        },
      ]}
    />
  );
}
