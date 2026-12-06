import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/LegalPage';
import { OG_IMAGE } from '@/lib/siteConfig';

const linkClass = 'font-semibold text-[#1E3A8A] underline underline-offset-2';

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {children}
    </a>
  );
}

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
      updated="6 December 2026"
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
          heading: 'YouTube API Services',
          body: (
            <>
              <p>Our online tournament platform uses YouTube API Services (the YouTube Data API v3) to upload competition videos that Team Heads submit through the portal. By submitting a video through the portal, you agree to be bound by the <ExternalLink href="https://www.youtube.com/t/terms">YouTube Terms of Service</ExternalLink>. Google’s handling of data on YouTube is described in the <ExternalLink href="https://policies.google.com/privacy">Google Privacy Policy</ExternalLink>.</p>
              <ul>
                <li><strong>How videos are uploaded:</strong> when you upload a video file in the portal, it is sent to our server, uploaded to our organisation’s designated YouTube channel as an <strong>Unlisted</strong> video, and the temporary copy on our server is deleted straight after the upload finishes. The upload is made with our organisation’s own authorised YouTube account; you are not asked to sign in with or connect your own Google account.</li>
                <li><strong>Video links you provide:</strong> you may instead submit a link to a video you host yourself (for example a YouTube or Google Drive link). In that case we only store the link; the video stays in your own account and under your control.</li>
                <li><strong>Why we use it:</strong> submitted videos are used only for tournament administration, judging, evaluation and review of the online championship they were submitted to.</li>
                <li><strong>What we send to YouTube:</strong> the video file, plus a video title and description that we create from the athlete’s name, the competition category, the event title and the team name.</li>
                <li><strong>What we store:</strong> against each athlete entry we keep the YouTube video ID, the video link, our own submission status (for example “submitted”) and the submission date. We do not store YouTube viewing data or analytics. When a video is played on our site, its thumbnail and player are loaded directly from YouTube using YouTube’s privacy-enhanced (youtube-nocookie.com) embed.</li>
                <li><strong>Who can see the videos:</strong> in the portal, a submitted video is shown only to the Team Head account that registered the athlete and to authorised tournament administrators. Unlisted videos do not appear in YouTube search or on the public channel page, but anyone who has the direct link can watch them, so please do not share the link more widely than needed.</li>
              </ul>
            </>
          ),
        },
        {
          heading: 'Deleting your video data and revoking access',
          body: (
            <>
              <p>To ask us to delete a submitted video, or the video data we hold about it, <Link href="/contact" className={linkClass}>contact us</Link> using the contact form and tell us the event, the team name and the athlete’s name. You can also reach us on WhatsApp using the button on this site. We will check that the request comes from the Team Head, athlete or parent/guardian concerned, and will handle it subject to any record we need to keep for a championship that is still being judged, for published results or for a dispute.</p>
              <p>Deletion is handled by our administrators by hand, not automatically. There are two separate parts to it:</p>
              <ul>
                <li><strong>Removing the record from TKD Lovers:</strong> we remove the stored video link, YouTube video ID, submission status and date from the athlete’s entry in our database (or remove the athlete entry altogether if you ask for that). After this the video no longer appears in the portal or the admin dashboard.</li>
                <li><strong>Deleting the video from YouTube:</strong> for videos uploaded through our portal, we also delete the video itself from our YouTube channel. This is a separate step that an administrator carries out in YouTube; deleting a record on our website does not delete the YouTube video by itself. For a video you host in your own account, we can only remove our copy of the link; to delete the video you need to delete it from your own YouTube or Google Drive account.</li>
              </ul>
              <p><strong>Google account access:</strong> our platform does not ask you to sign in with Google or to give it access to your Google or YouTube account, so there is normally nothing to revoke. You can see and remove any third-party app that has access to your Google account at any time on your <ExternalLink href="https://myaccount.google.com/permissions">Google Account third-party access page</ExternalLink>.</p>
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
