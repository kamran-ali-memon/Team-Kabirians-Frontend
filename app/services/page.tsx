import type { Metadata } from 'next';
import { OG_IMAGE } from '@/lib/siteConfig';
import Link from 'next/link';
import { ArrowRight, Award, Calendar, CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import PublicFrame from '@/components/PublicFrame';
import PublicPageHero from '@/components/PublicPageHero';

export const metadata: Metadata = {
  title: 'Services & Training Programs',
  description:
    'Professional Taekwondo training programs, tournament management, national belt grading certification, and self-defense courses by Team Kabirians in Pakistan.',
  alternates: {
    canonical: '/services',
  },
  openGraph: {
    title: 'Services & Training Programs | Team Kabirians Taekwondo',
    description:
      'Explore elite martial arts coaching, competition management, belt tests, and certification services in Pakistan.',
    url: 'https://www.tkdloverspak.com/services',
    images: [OG_IMAGE],
    type: 'website',
  },
};

const serviceList = [
  {
    icon: Award,
    title: 'Taekwondo Academy & Athlete Training',
    description:
      'Structured physical and mental martial arts curriculum for youth and adults, focusing on Olympic sparring (Kyorugi), forms (Poomsae), speed, discipline, and endurance.',
    features: ['Beginner to advanced ranks', 'Physical fitness & conditioning', 'Olympic rules training'],
  },
  {
    icon: Calendar,
    title: 'Championship & Event Management',
    description:
      'End-to-end tournament planning, digital registration systems, scoring oversight, and verified result compilation for local, provincial, and national competitions.',
    features: ['Digital accreditation & entry slips', 'Online video submissions', 'Published standings & medals'],
  },
  {
    icon: ShieldCheck,
    title: 'Belt Tests & Official Certification',
    description:
      'Official promotion examinations and rank certification following national and World Taekwondo standards, supervised by certified master instructors.',
    features: ['Recognized belt test diplomas', 'Examiner evaluations', 'Official verification stamps'],
  },
  {
    icon: Users,
    title: 'Self-Defense Workshops & Seminars',
    description:
      'Practical self-defense courses, school safety training, and specialized workshops designed to instill confidence, awareness, and real-world reaction skills.',
    features: ['Youth & women safety', 'Refresher coaching clinics', 'Community outreach programs'],
  },
];

export default function ServicesPage() {
  return (
    <PublicFrame>
      <PublicPageHero
        eyebrow="Team Kabirians Taekwondo"
        title="Our martial arts & event services"
        description="Comprehensive Taekwondo training, tournament organization, certification, and athlete empowerment across Pakistan."
        image="/assets/Unity Cup Taekwondo Lovers 2026/ada.jpeg"
        imageAlt="Team Kabirians Taekwondo training session"
      />

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
        <div className="grid gap-8 md:grid-cols-2">
          {serviceList.map((service) => {
            const Icon = service.icon;
            return (
              <article
                key={service.title}
                className="flex flex-col rounded-3xl border border-slate-200 bg-white p-7 shadow-xs transition hover:shadow-md sm:p-9"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                  <Icon className="h-7 w-7" />
                </div>
                <h2 className="mt-6 text-2xl font-black text-slate-900">{service.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{service.description}</p>
                <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-6 text-sm text-slate-700">
                  {service.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2.5 font-medium">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        {/* Call to action */}
        <div className="mt-14 rounded-3xl bg-[#111214] p-8 text-center text-white sm:p-12">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-red-400">Join the champions</p>
          <h2 className="mt-3 text-2xl font-black sm:text-4xl">Ready to start training with Team Kabirians?</h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/70">
            Whether you want to enroll in daily academy training or register your team for upcoming tournaments, get in touch with our coaches today.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full bg-[#C81E2C] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-red-700"
            >
              Contact academy <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
            >
              View open tournaments
            </Link>
          </div>
        </div>
      </section>
    </PublicFrame>
  );
}
