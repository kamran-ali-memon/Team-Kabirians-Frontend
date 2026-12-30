// Texts and photos of the public pages. Image numbers point to /public/assets/tk/NN.webp
// (pNN.webp: cut-out figure for the 3D stage, fNN.webp: small portrait).

export const NAV = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/team', 'Team'],
  ['/services', 'Services'],
  ['/portfolio', 'Portfolio'],
  ['/events', 'Events'],
  ['/results', 'Results'],
  ['/contact', 'Contact'],
] as const;

export const pic = (n: number) => '/assets/tk/' + String(n).padStart(2, '0') + '.webp';

export const WHATSAPP_NUMBER = '923166216408';
export const whatsapp = (text: string) => 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);
export const WHATSAPP_HELP = 'Assalam-o-Alaikum! I need guidance regarding Team Kabirians events and admissions.';

export type Group = 'Leadership' | 'Coaches' | 'Trainers & Staff';
export type Member = {
  name: string;
  role: string;
  title: string;
  bio: string;
  honours: string;
  image: number;
  group: Group;
};
export const TEAM: Member[] = [
  {
    name: 'Muhammad Asif Ali Nadir',
    role: 'Founder & Master',
    title: 'Senior Taekwondo Master, 5th Dan (Kukkiwon / TLP)',
    bio: 'Founded Team Kabirians in Kabirwala in 1995. A visionary leader dedicated to youth empowerment, character-building, Olympic martial arts excellence, and national championship pathways.',
    honours: 'Founder, 5th Dan Master, TLP General Secretary',
    image: 38,
    group: 'Leadership',
  },
  {
    name: 'Muhammad Akif Ali',
    role: 'Head Coach',
    title: 'Head Coach, Master Instructor, USA Open Silver Medalist',
    bio: 'Leads tactical sparring, modern electronic scoring preparation, and championship training. Holds multiple national gold medals, an intervarsity silver medal, and two intercollegiate titles.',
    honours: 'Head Coach, USA Open Silver, National Champion',
    image: 37,
    group: 'Coaches',
  },
  {
    name: 'Wasif Ali',
    role: 'Coach & Senior Athlete',
    title: 'Certified Taekwondo Coach & National Competitor',
    bio: 'Dedicated instructor and seasoned martial artist specializing in dynamic sparring techniques, forms excellence, tactical match preparation, and athletic mentoring.',
    honours: 'Taekwondo Coach, National Competitor, Athlete Mentor',
    image: 42,
    group: 'Coaches',
  },
  {
    name: 'Muhammad Atik Ali',
    role: 'International Player & Coach',
    title: 'Black Belt, 2nd Poom, 2x USA State Champion',
    bio: '15-time Punjab champion, Showtime Rumble Series New York champion, and international competitor dedicated to developing the next generation of champions.',
    honours: '2x USA State Champion, Showtime Rumble NY Champion',
    image: 39,
    group: 'Coaches',
  },
  {
    name: 'Tahleel Bashi',
    role: 'Senior Competitor & Trainer',
    title: 'International Dallas Open Gold Medalist, AAU USA National Silver Medalist',
    bio: 'Elite international competitor with four inter-university championship titles, two national silver medals, and championship honours, assisting in sparring clinics.',
    honours: 'Dallas Open Gold Medalist, AAU USA Silver',
    image: 41,
    group: 'Trainers & Staff',
  },
  {
    name: 'Bilawal Shehzad',
    role: 'Poomsae Coach & International Referee',
    title: 'International Referee, 6-Time Punjab Champion, National Player',
    bio: 'Oversees tournament administration, official Kukkiwon poomsae forms synchronization, electronic scoring oversight, and national referee clinics across Pakistan.',
    honours: 'International Referee, 6x Punjab Champion',
    image: 35,
    group: 'Coaches',
  },
  {
    name: 'Messam Temaar Mirali',
    role: 'Trainer',
    title: 'Physical Conditioning & Martial Arts Trainer',
    bio: 'Specializes in explosive footwork, agility drills, core conditioning, speed stamina, and youth cadet fitness development for competitive sparring bouts.',
    honours: 'Fitness & Conditioning, Agility Drills Lead',
    image: 36,
    group: 'Trainers & Staff',
  },
  {
    name: 'Bakhtawar Hur',
    role: 'Female Trainer & Coach',
    title: 'Certified Martial Arts Instructor & Cadet Lead',
    bio: 'Dedicated instructor empowering young female athletes and cadets with foundational martial arts discipline, flexibility, self-defense, and competition sparring.',
    honours: 'Women & Youth Tigers Development Lead',
    image: 34,
    group: 'Trainers & Staff',
  },
  {
    name: 'Irfan Ijaz',
    role: 'Trainer & Assistant Coach',
    title: 'Conditioning Specialist & Sparring Assistant',
    bio: 'Focuses on athlete physical endurance, sparring drills, tournament preparation, and assisting head coaches in high-intensity training camps.',
    honours: 'Sparring Regimens, Strength & Conditioning',
    image: 43,
    group: 'Trainers & Staff',
  },
  {
    name: 'Adeel Tabassum',
    role: 'National Champion & International Athlete',
    title: 'National Champion, 4x Inter-University Champion, Black Belt 1st Dan',
    bio: 'Accomplished national champion and international athlete with four inter-university karate and taekwondo championship titles, inter-collegiate championship honors, and black belt 1st Dan distinction.',
    honours: 'National Champion, 4x Inter-Varsity Champion, 1st Dan Black Belt',
    image: 61,
    group: 'Coaches',
  },
  {
    name: 'Ahsan Iqbal',
    role: 'Trainer & Athlete Coach',
    title: 'Black Belt Instructor, Agility Coach',
    bio: 'Specializes in kicking precision, poomsae fundamentals, and junior athlete mentoring, guiding students through belt gradings and tournaments.',
    honours: 'Forms Precision, Belt Grading Mentor',
    image: 33,
    group: 'Trainers & Staff',
  },
  {
    name: 'Irfan Noor',
    role: 'Team Staff & Operations',
    title: 'Logistics & Administrative Support',
    bio: 'Manages team administration, event logistics, athlete welfare, championship arrangements, and day-to-day training center coordination.',
    honours: 'Team Operations, Event Coordination Lead',
    image: 40,
    group: 'Trainers & Staff',
  },
];

export type Photo = { title: string; category: string; image: number };
export const PHOTOS: Photo[] = [
  {
    title: '1st Online International Taekwondo Lovers Championship - Official Medal Ceremony',
    category: 'International Online Events',
    image: 2,
  },
  {
    title: '2nd Online International Championship - Master Presentation & Honors',
    category: 'International Online Events',
    image: 3,
  },
  {
    title: '2nd Online International Championship - Global Podium Athletes',
    category: 'International Online Events',
    image: 6,
  },
  {
    title: '2nd Online International Championship - Tournament Delegation Assembly',
    category: 'International Online Events',
    image: 4,
  },
  {
    title: '2nd Online International Championship - Medalist Reception & Trophies',
    category: 'International Online Events',
    image: 5,
  },
  {
    title: '2nd Online International Championship - International Competitors Showcase',
    category: 'International Online Events',
    image: 7,
  },
  {
    title: '2nd Online International Championship - Championship Stage Arena',
    category: 'International Online Events',
    image: 8,
  },
  {
    title: '3rd Online International Taekwondo Lovers Medal Ceremony',
    category: 'International Online Events',
    image: 10,
  },
  { title: 'Unity Cup Taekwondo Lovers 2026 - Main Arena Action', category: 'Competitions', image: 48 },
  { title: 'Unity Cup 2026 - Sparring Bout Preparation', category: 'Competitions', image: 46 },
  { title: 'Unity Cup 2026 - Official Scoring & Match Ring', category: 'Competitions', image: 47 },
  { title: '10th Taekwondo Lovers All Punjab Championship 2021', category: 'Competitions', image: 0 },
  { title: '10th All Punjab Championship - Junior Cadet Bout', category: 'Competitions', image: 1 },
  { title: 'National Taekwondo Lovers Championship', category: 'Competitions', image: 21 },
  { title: 'Showtime Rumble Series New York 2024', category: 'Competitions', image: 26 },
  { title: 'Showtime Rumble NY 2024 - Gold Medal Victory', category: 'Competitions', image: 25 },
  { title: 'New Jersey Taekwondo State Championship', category: 'Competitions', image: 20 },
  { title: 'New Jersey Taekwondo Cup 2025 - Tournament Action', category: 'International Events', image: 22 },
  { title: 'New Jersey Taekwondo Cup - Team Kabirians Contingent', category: 'International Events', image: 23 },
  { title: '8th Heroes Cup Thailand - International Tournament Arena', category: 'International Events', image: 13 },
  { title: '8th Heroes Cup Thailand - Athletes & Coaching Delegation', category: 'International Events', image: 11 },
  { title: '8th Heroes Cup Thailand - World Stage Victory', category: 'International Events', image: 12 },
  { title: 'International Martial Arts Delegation & Champions', category: 'International Events', image: 24 },
  { title: 'Crown Ceremony of Rab Nawaz - South Asian Games Gold', category: 'Ceremonies & Awards', image: 15 },
  { title: 'Rab Nawaz Historic Gold Medal Reception Gala', category: 'Ceremonies & Awards', image: 16 },
  { title: 'Welcome Ceremony - Three Gold Medals from USA', category: 'Ceremonies & Awards', image: 50 },
  { title: 'USA Championship Medalists Honor Ceremony', category: 'Ceremonies & Awards', image: 51 },
  {
    title: 'Welcome Ceremony - 8th Heroes Cup Thailand & MBW Cup Malaysia',
    category: 'Ceremonies & Awards',
    image: 52,
  },
  { title: 'Thailand & Malaysia International Medalists Banquet', category: 'Ceremonies & Awards', image: 53 },
  { title: 'Team Kabirians Official Belt Promotion Test', category: 'Training & Belt Tests', image: 28 },
  { title: 'Black & Color Belt Demonstration & Sparring Exam', category: 'Training & Belt Tests', image: 29 },
  { title: 'Cadet Tigers & Junior Grading Assembly', category: 'Training & Belt Tests', image: 30 },
  { title: 'Muhammad Ali Shehki Performing in Belt Test', category: 'Training & Belt Tests', image: 19 },
  { title: 'World Taekwondo Partnership Coaching Course', category: 'Training & Belt Tests', image: 55 },
  { title: 'World Taekwondo Technical Standards Seminar', category: 'Training & Belt Tests', image: 54 },
  { title: 'ICECP Taekwondo Refresher Coaching Course Level 2', category: 'Training & Belt Tests', image: 17 },
  { title: 'Team Kabirian Motivation & Mindset Training System', category: 'Training & Belt Tests', image: 27 },
  { title: 'Team Kabirians Since 1995 - Foundation Archive', category: 'Community & History', image: 31 },
  { title: 'Pioneer Black Belts & Masters Gathering', category: 'Community & History', image: 32 },
  { title: 'Green Pakistan Environmental Tree Planting Drive', category: 'Community & History', image: 44 },
  { title: 'Youth Athletes Tree Planting & Community Service', category: 'Community & History', image: 45 },
  { title: 'Pakistan Independence Day Celebration with Dojang Athletes', category: 'Community & History', image: 18 },
  { title: 'Team Kabirians Family Eid Milan & Social Gala', category: 'Community & History', image: 14 },
];

/** Photos of the home page carousel, in order. */
export const MOMENTS: Photo[] = [
  48, 22, 13, 46, 23, 24, 5, 52, 30, 10, 11, 47, 29, 50, 54, 4, 28, 7, 15, 51, 3, 53, 18, 12, 14, 27,
]
  .map((n) => PHOTOS.find((p) => p.image === n))
  .filter((p): p is Photo => Boolean(p));

/** Every title here is listed in the athletes’ own profiles. */
export const MEDALS: Array<{ mark: string; title: string; name: string; image?: number }> = [
  { mark: 'Gold', title: 'Dallas Open', name: 'Tahleel Bashi', image: 41 },
  { mark: 'Silver', title: 'USA Open', name: 'Muhammad Akif Ali', image: 37 },
  { mark: '2×', title: 'USA State champion', name: 'Muhammad Atik Ali', image: 39 },
  { mark: '1st', title: 'Showtime Rumble, New York', name: 'Muhammad Atik Ali', image: 39 },
  { mark: '15×', title: 'Punjab champion', name: 'Muhammad Atik Ali', image: 39 },
  { mark: '6×', title: 'Punjab champion', name: 'Bilawal Shehzad', image: 35 },
  { mark: '4×', title: 'Inter-university champion', name: 'Adeel Tabassum', image: 61 },
  { mark: 'Silver', title: 'AAU USA Nationals', name: 'Tahleel Bashi', image: 41 },
];

export const VALUES = [
  ['Discipline', 'Build focus, consistency, and strong habits through practice.'],
  ['Respect', 'Treat instructors, teammates, opponents, and the art with respect.'],
  ['Confidence', 'Help students grow through steady effort and encouragement.'],
  ['Opportunity', 'Make training accessible to young people from rural and under-served communities.'],
  ['Sportsmanship', 'Compete fairly and support one another on and off the mat.'],
] as const;

export const SERVICES = [
  {
    title: 'Taekwondo academy and athlete training',
    text: 'Structured physical and mental martial arts curriculum for youth and adults, focusing on Olympic sparring (Kyorugi), forms (Poomsae), speed, discipline, and endurance.',
    points: ['Beginner to advanced ranks', 'Physical fitness and conditioning', 'Olympic rules training'],
    image: 5,
    alt: 'Students practising forms together in the training hall',
  },
  {
    title: 'Championship and event management',
    text: 'End-to-end tournament planning, digital registration systems, scoring oversight, and verified result compilation for local, provincial, and national competitions.',
    points: ['Digital accreditation and entry slips', 'Online video submissions', 'Published standings and medals'],
    image: 7,
    alt: 'Trophies and medals laid out before a championship',
  },
  {
    title: 'Belt tests and official certification',
    text: 'Official promotion examinations and rank certification following national and World Taekwondo standards, supervised by certified master instructors.',
    points: ['Recognized belt test diplomas', 'Examiner evaluations', 'Official verification stamps'],
    image: 29,
    alt: 'Students of different belt ranks lined up on the mat',
  },
  {
    title: 'Self-defense workshops and seminars',
    text: 'Practical self-defense courses, school safety training, and specialized workshops designed to instill confidence, awareness, and real-world reaction skills.',
    points: ['Youth and women safety', 'Refresher coaching clinics', 'Community outreach programs'],
    image: 47,
    alt: 'Three women athletes at the Unity Cup',
  },
];
