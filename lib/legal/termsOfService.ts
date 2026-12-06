/**
 * Terms of Service — single source of truth.
 *
 * Rendered by app/terms-of-service/page.tsx. The downloadable PDF
 * (public/docs/TKD_Lovers_Terms_of_Service.pdf) is printed from that page by
 * scripts/generate-terms-pdf.mjs, so the PDF and the web page always carry the
 * same text. After editing this file, rebuild and regenerate the PDF. If you
 * change TERMS_LAST_UPDATED, also update the PDF footer text in app/globals.css
 * (@page tos).
 *
 * Inline markup supported by the renderer: **bold** and [link text](href).
 * Internal links start with "/", external links with "https://".
 */

export type TermsBlock = string | { list: string[] } | { subheading: string };

export type TermsSection = {
  id: string;
  title: string;
  blocks: TermsBlock[];
};

export const TERMS_LAST_UPDATED = '6 December 2026';
export const TERMS_PDF_PATH = '/docs/TKD_Lovers_Terms_of_Service.pdf';

export const OFFICIAL_LINKS = {
  youtubeTerms: 'https://www.youtube.com/t/terms',
  youtubeApiTerms: 'https://developers.google.com/youtube/terms/api-services-terms-of-service',
  googlePrivacy: 'https://policies.google.com/privacy',
  youtubeCommunityGuidelines: 'https://support.google.com/youtube/answer/9288567',
  googlePermissions: 'https://myaccount.google.com/permissions',
} as const;

const L = OFFICIAL_LINKS;

export const TERMS_INTRO =
  'Please read these Terms of Service carefully. They explain the rules for using the TKD Lovers website, the Team Head portal, tournament registration, payment submission and online video submission, including how competition videos are uploaded to YouTube.';

export const TERMS_SECTIONS: TermsSection[] = [
  {
    id: 'introduction',
    title: 'Introduction and Acceptance of Terms',
    blocks: [
      'These Terms of Service (“Terms”) govern your use of the website at www.tkdloverspak.com, including its public pages, the Team Head portal, event registration, payment submission and online video submission features (together, the “Platform”). The Platform is operated by Team Kabirians Taekwondo, in association with Pakistan Taekwondo Lovers (“TKD Lovers”, “we”, “us” or “our”).',
      'By browsing the Platform, creating a Team Head account, registering athletes for an event or submitting a video, you agree to these Terms and to our [Privacy Policy](/privacy). If you do not agree, please do not use the Platform.',
      'If you use the Platform on behalf of a team, club or group of athletes, you confirm that you are authorised to accept these Terms on their behalf.',
      'Each event may also publish its own rule book on its event page. Where an event rule book sets more specific competition rules (for example categories, eligibility, judging criteria, deadlines or refunds), those rules apply to that event together with these Terms.',
      'These Terms replace the earlier “Terms of Use” published on this website.',
    ],
  },
  {
    id: 'about',
    title: 'About Team Kabirians Taekwondo and Pakistan Taekwondo Lovers',
    blocks: [
      'Team Kabirians Taekwondo is a Taekwondo community based in Kabirwala, Pakistan, founded by Master Muhammad Asif Ali Nadir, and is associated with Pakistan Taekwondo Lovers. Through the Platform we publish information about our team, services and events, and run registration for online and in-person Taekwondo championships, including online championships in which athletes’ performances are submitted as video.',
      'TKD Lovers is not affiliated with, endorsed by or sponsored by Google LLC or YouTube.',
    ],
  },
  {
    id: 'eligibility',
    title: 'Eligibility and Account Registration',
    blocks: [
      {
        list: [
          'The Team Head portal is intended for coaches, team or club officials, and parents or guardians who register athletes for our events. Account holders must be adults who are legally able to accept these Terms. Athletes do not need their own account: they are registered by their Team Head.',
          'To create an account you provide your name, team or club name, email address, phone number and a password. You must give accurate, complete information and keep it up to date in your portal profile.',
          'You must not create an account in someone else’s name without their authority, or impersonate any person, team or organisation.',
          'You do **not** need a Google or YouTube account to register or to submit videos through the Platform.',
        ],
      },
    ],
  },
  {
    id: 'tournament-registration',
    title: 'Tournament Registration and Participation',
    blocks: [
      {
        list: [
          'Each event page shows the event details we publish, such as the date, whether the event is online or in person, competition categories, deadlines, fees and the event rule book.',
          'A Team Head registers athletes by entering their name, age, gender, belt, CNIC/B-form number (if provided) and the categories entered. You are responsible for making sure these details are correct. Entries with incorrect or false details may be moved, withdrawn or disqualified in line with the event rules.',
          'A registration is confirmed only after the organisers have verified your payment. Until then it is shown as under review. The organisers may approve or reject a registration.',
          'Draft registrations can be discarded from the portal before they are submitted. To withdraw a registration that has already been submitted, contact us (see section 21).',
          'Registrations received after the published deadline may be refused, or may be accepted subject to any late fee shown for that event.',
          'Taekwondo is a contact sport. For in-person events you are responsible for making sure that your athletes are fit to compete, properly supervised, and follow the event’s on-site rules and the instructions of officials.',
        ],
      },
    ],
  },
  {
    id: 'fees-payments',
    title: 'Registration Fees and Payment Conditions',
    blocks: [
      {
        list: [
          'Registration fees, late fees and any alternative currency amounts are set separately for each event and are shown on the event page and in the portal before you submit a registration.',
          'Fees are paid by bank transfer to the account details shown for the event. The Platform does not process card payments and we do not collect or store card numbers. You upload the transaction ID, payment date and an image of your payment slip as proof of payment.',
          'Where an event allows part of the fee to be paid first, the remaining balance must be paid, and its proof uploaded, as instructed for that event. The registration may remain unconfirmed until the full amount has been verified.',
          'Payments are checked manually by the organisers. Submitting false, altered or someone else’s payment information may lead to the registration being rejected, the athletes being disqualified and the account being closed.',
        ],
      },
    ],
  },
  {
    id: 'video-submission',
    title: 'Online Video Submission Requirements',
    blocks: [
      {
        list: [
          'Videos can be submitted only for online events, and only while the organisers have opened video submissions for that event or for your team. Outside that period the portal does not accept submissions.',
          'For each registered athlete you may either upload a video file (common formats such as MP4, MOV, WEBM or MKV, up to 500 MB) or provide a link to a video that you host yourself, such as a YouTube or Google Drive link.',
          'The video must show the registered athlete performing for the category entered, and must meet any recording requirements set out in the event rule book.',
          'If you submit a link, make sure the organisers can open it (for example, it must not be set to Private) and that it stays available until results are published.',
          'Submitting a new video for the same athlete while submissions are open replaces the earlier submission in the portal. A video that was already uploaded to our YouTube channel is **not** deleted automatically when you replace it; contact us if you want the earlier upload removed.',
          'Videos submitted late, or that do not meet these Terms or the event rule book, may not be judged.',
          'Please keep your own copy of every video you submit. We do not keep a copy of uploaded files on our servers once they have been sent to YouTube.',
        ],
      },
    ],
  },
  {
    id: 'youtube-api',
    title: 'YouTube API Services and Video Uploading',
    blocks: [
      'The Platform uses YouTube API Services (the YouTube Data API v3) to upload competition video files that Team Heads submit through the portal to the designated YouTube channel of TKD Lovers.',
      `**By submitting a video through the Platform, you agree to be bound by the [YouTube Terms of Service](${L.youtubeTerms}).** Our use of YouTube is also subject to the [YouTube API Services Terms of Service](${L.youtubeApiTerms}). The [Google Privacy Policy](${L.googlePrivacy}) explains how Google handles data on YouTube.`,
      {
        list: [
          '**How uploads work:** when you upload a video file in the portal, it is sent to our server, uploaded through the YouTube Data API to our channel as an **Unlisted** video, and the temporary copy on our server is then deleted. The YouTube title is made from the athlete’s name and competition category, and the description from the event title and team name.',
          '**No Google sign-in for you:** uploads are made with our organisation’s own authorised YouTube account. You are not asked to sign in with Google or to give the Platform access to your Google or YouTube account, and the Platform does not access your YouTube account.',
          '**What we store:** for each athlete entry we store the YouTube video ID, the video link, our own submission status (for example “submitted”) and the submission date. More detail is given in our [Privacy Policy](/privacy).',
          '**Why we use it:** submitted videos are used for tournament administration, judging, evaluation and review of the event they were submitted to.',
          '**Your own links:** if you submit a link to a video you host yourself, the video stays in your own account under the terms of that service. We store only the link.',
          '**Availability:** uploading depends on YouTube being available and on the limits Google sets for API use. If an upload fails, you may try again or submit a link instead while submissions are open.',
        ],
      },
    ],
  },
  {
    id: 'unlisted-visibility',
    title: 'Unlisted Video Visibility and Access',
    blocks: [
      {
        list: [
          'An Unlisted YouTube video does not appear in YouTube search results, on the public page of our channel or in recommendations. **However, anyone who has the direct link can watch it.**',
          'Within the Platform, a submitted video is shown only to the Team Head account that registered the athlete and to authorised tournament administrators.',
          'Please do not share video links more widely than needed. We cannot control copies of a link that others have shared.',
          'We use submitted videos only for the purposes described in section 7. We will not make a submitted video public, or use it for publicity or promotion, without first getting permission from the Team Head and, for an athlete under 18, from the athlete’s parent or guardian.',
        ],
      },
    ],
  },
  {
    id: 'ownership-permissions',
    title: 'Video Ownership and Participant Permissions',
    blocks: [
      {
        list: [
          'You, the athlete or the person who recorded the video keep ownership of it. We do not claim ownership of submitted videos.',
          'By submitting a video you give TKD Lovers a non-exclusive, royalty-free permission to upload it to our YouTube channel as an Unlisted video, and to store, view and use it for tournament administration, judging, evaluation and review, for as long as we keep records of that event as described in our [Privacy Policy](/privacy).',
          'You confirm that you have all the rights and permissions needed to submit the video, including the consent of every identifiable person in it and, for anyone under 18, the consent of their parent or guardian.',
          'Do not include music or other material that you do not have the right to use. YouTube may block, restrict or remove videos under its own policies (for example for copyright reasons), and we are not responsible for decisions made by YouTube.',
        ],
      },
    ],
  },
  {
    id: 'judging-results',
    title: 'Video Evaluation, Judging and Results',
    blocks: [
      {
        list: [
          'Submitted performances are evaluated by judges or officials appointed by the organisers, using the categories and criteria of the event rule book.',
          'Official results are those published by the organisers on the [Results](/results) page of the Platform. Published results show the athlete’s name, team and placing; they do not include submitted videos.',
          'Questions or disputes about results must be raised with the organisers as set out in the event rule book. If the rule book does not say how, contact us promptly (see section 21).',
          'The organisers may disqualify a submission that does not show the registered athlete, has been edited to misrepresent the performance, was submitted late, or otherwise breaks these Terms or the event rules.',
        ],
      },
    ],
  },
  {
    id: 'responsibilities',
    title: 'Participant Responsibilities and Prohibited Content',
    blocks: [
      'When using the Platform you must not:',
      {
        list: [
          'submit another person’s performance, or give false information about an athlete’s identity, age, belt or category;',
          `upload content that is unlawful, sexually explicit, hateful, harassing, abusive or violent beyond normal Taekwondo performance, that infringes anyone else’s rights, or that breaks the [YouTube Community Guidelines](${L.youtubeCommunityGuidelines});`,
          'show other people’s personal information in a video (for example identity documents) when it is not needed;',
          'upload malicious files, try to access other teams’ data or the admin area, get around video submission locks, or interfere with the Platform’s operation or security;',
          'submit false payment information; or',
          'behave abusively towards organisers, officials, athletes or other participants.',
        ],
      },
      'We may remove content records, reject registrations or take the other steps described in section 15 if these rules are broken.',
    ],
  },
  {
    id: 'children',
    title: 'Children’s Participation and Parental/Guardian Consent',
    blocks: [
      'Many athletes taking part in our events are under 18. Their safety and privacy are a priority.',
      {
        list: [
          'You may register an athlete under 18, or submit a video of them, only if you have the consent of the athlete’s parent or guardian to: register them for the event; share the personal data described in our [Privacy Policy](/privacy); record and submit their performance video; have it uploaded as an Unlisted video to our YouTube channel; and publish their name, team and placing in the results.',
          'The organisers may ask you to confirm that this consent has been given and may withdraw an entry if it cannot be confirmed.',
          'Videos of minors should show only the athlete’s performance, in appropriate competition attire and in a suitable setting, and should not include unnecessary personal details.',
          'Parents or guardians may ask us at any time to review, correct or delete their child’s data, including submitted video data, by contacting us (see section 21).',
          'If you have a safeguarding concern about any content or conduct connected with our events, contact us straight away.',
        ],
      },
    ],
  },
  {
    id: 'account-security',
    title: 'User Accounts and Account Security',
    blocks: [
      {
        list: [
          'Keep your password confidential and use a strong, unique password. You are responsible for activity carried out through your account.',
          'Tell us promptly if you believe someone has used your account without permission. You can reset a forgotten password from the login page using your registered email address.',
          'You can view and update your profile in the Team Head portal. To close your account or have your data deleted, contact us; account closure is handled by our administrators and is not available as a self-service option.',
        ],
      },
    ],
  },
  {
    id: 'refunds-disputes',
    title: 'Cancellation, Refunds and Disputes',
    blocks: [
      {
        list: [
          'Refund rules, if any, are set out in each event’s rule book. Refunds are not processed automatically or through the Platform; any refund is handled by the organisers in line with the rule book for that event.',
          'To withdraw from an event after submitting a registration, contact us. Whether any fee is returned depends on the event rule book.',
          'If the organisers postpone or cancel an event, or change its date or format, we will publish the change on the event page and/or notify registered Team Heads. How fees are handled in that case is decided by the organisers in line with the event rule book.',
          'Disputes about results follow the process in the event rule book. For any other concern about the Platform or an event, contact us and we will try to resolve it fairly and promptly.',
        ],
      },
    ],
  },
  {
    id: 'suspension-termination',
    title: 'Suspension and Termination',
    blocks: [
      {
        list: [
          'We may reject or withdraw a registration, disqualify an athlete or submission, remove submitted content records, or restrict, suspend or close an account if these Terms or an event rule book are broken, if false information is given, or if the Platform is misused.',
          'Where it is reasonable to do so, we will tell you the reason for the action we have taken.',
          'You may stop using the Platform at any time and may ask us to close your account.',
          'After an account is closed or an entry is withdrawn, we may keep the records described in our [Privacy Policy](/privacy) (such as results and payment records) for the periods set out there.',
        ],
      },
    ],
  },
  {
    id: 'intellectual-property',
    title: 'Intellectual Property',
    blocks: [
      {
        list: [
          'The Platform’s text, design, photographs, and the names and logos of Team Kabirians Taekwondo and Pakistan Taekwondo Lovers belong to us or to those who licensed them to us. You may view the Platform and share links to it for personal, non-commercial purposes, but you may not copy, modify or reuse its content commercially without our written permission.',
          'YouTube and Google are trademarks of Google LLC.',
          'Ownership of videos you submit is covered in section 9.',
        ],
      },
    ],
  },
  {
    id: 'third-party',
    title: 'Third-Party Services and External Links',
    blocks: [
      {
        list: [
          'We use third-party service providers to run the Platform, including website and server hosting (Heroku), database hosting (MongoDB), file storage for images and payment slips (Cloudinary), video hosting (YouTube) and email delivery.',
          `Your use of YouTube is governed by the [YouTube Terms of Service](${L.youtubeTerms}), and Google’s handling of data is described in the [Google Privacy Policy](${L.googlePrivacy}).`,
          'If you submit a link to a video stored on another service (such as Google Drive), or contact us through WhatsApp, the terms and privacy policies of that service apply to your use of it.',
          'The Platform may link to websites we do not control. We are not responsible for their content, availability or practices.',
        ],
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy and Personal Data',
    blocks: [
      `Our [Privacy Policy](/privacy) explains what personal data we collect, how we use it, who can see it, how long we keep it and the choices you have. It includes a section on YouTube API Services. The [Google Privacy Policy](${L.googlePrivacy}) applies to data processed by Google and YouTube.`,
      { subheading: 'Removing a video record versus deleting the video from YouTube' },
      'You can ask us to delete a submitted video or its data by contacting us (see section 21). Deletion requests are handled manually by our administrators, not automatically, and may be subject to records we need to keep for an event that is still being judged, for published results or for a dispute. There are two separate parts to it:',
      {
        list: [
          '**Removing the record from TKD Lovers:** we remove the stored video link, YouTube video ID, submission status and date from the athlete’s entry (or the whole athlete entry, if you ask). The video then no longer appears in the portal or admin dashboard. Removing the record does **not** by itself delete the video from YouTube.',
          '**Deleting the video from YouTube:** for videos uploaded through the Platform, an administrator separately deletes the video from our YouTube channel. For a video you host in your own account, we can only remove the link we hold; deleting the video itself must be done by you in your own YouTube or Google Drive account.',
        ],
      },
      `Because the Platform never asks you to sign in with Google, it holds no access to your Google account. You can review the apps that do have access to your Google account at any time on your [Google Account third-party access page](${L.googlePermissions}).`,
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of Liability',
    blocks: [
      'To the fullest extent permitted by applicable law:',
      {
        list: [
          'The Platform is provided “as is” and “as available”. We do not guarantee that it will be uninterrupted, error-free or always available, or that uploads to YouTube will always succeed.',
          'We are not responsible for the availability, decisions or actions of YouTube, Google or other third-party services, including the removal or restriction of a video by YouTube.',
          'We are not liable for indirect or consequential loss, or for the loss of videos or files that you did not keep a copy of.',
        ],
      },
      'Nothing in these Terms excludes or limits any liability that cannot be excluded or limited under applicable law.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to These Terms',
    blocks: [
      'We may update these Terms from time to time. The updated version will be published on this page with a new “Last updated” date. For significant changes we will take reasonable steps to inform account holders, for example through a portal notification. If you keep using the Platform after a change takes effect, you accept the updated Terms. Event rule books may be updated separately on each event page.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact Information',
    blocks: [
      'For questions about these Terms, to withdraw a registration, or to request deletion of your data or submitted videos, contact:',
      {
        list: [
          '**Team Kabirians Taekwondo**, associated with Pakistan Taekwondo Lovers, Kabirwala, Pakistan',
          'Contact form: [www.tkdloverspak.com/contact](/contact)',
          'WhatsApp: use the WhatsApp chat button shown on the website',
        ],
      },
      'When contacting us about an event, please include the event name, your team name and, where relevant, the athlete’s name.',
    ],
  },
];
