import Link from 'next/link';
import Image from 'next/image';

const links = [
  ['Home', '/'],
  ['About', '/about'],
  ['Team', '/team'],
  ['Services', '/services'],
  ['Portfolio', '/portfolio'],
  ['Events', '/events'],
  ['Results', '/results'],
  ['Contact Us', '/contact'],
] as const;

export default function Footer() {
  return (
    <footer className="bg-[#0b0d10] text-white border-t border-white/10 print:hidden">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          {/* Official Brand Logo Badge */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <Link href="/" className="inline-flex items-center rounded-2xl bg-white px-4 py-3 shadow-md shrink-0 w-fit transition hover:opacity-95">
              <Image
                src="/assets/team-kabirians-logo.png"
                alt="Team Kabirians Taekwondo"
                width={260}
                height={60}
                className="h-11 sm:h-12 w-auto object-contain"
              />
            </Link>
            
            <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5 w-fit">
              <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
                <Image
                  src="/assets/logo tlp.png"
                  alt="Pakistan Taekwondo Lovers logo"
                  width={40}
                  height={40}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-left pr-1">
                <p className="text-[11px] uppercase font-bold tracking-wider text-red-300 leading-tight">Affiliated With</p>
                <p className="text-sm font-bold text-white leading-tight">Pakistan Taekwondo Lovers</p>
              </div>
            </div>
          </div>

          <p className="mt-5 max-w-md text-sm leading-6 text-white/75">
            Team Kabirians Taekwondo, affiliated with Pakistan Taekwondo Lovers — promoting Olympic Taekwondo, character-building, youth athletic excellence, and championship pathways since 1995.
          </p>
        </div>

        <nav aria-label="Footer navigation">
          <h2 className="text-xs font-bold uppercase tracking-[.2em] text-white/70">Explore</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {links.map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="inline-flex min-h-10 items-center text-white/80 transition hover:text-white hover:underline underline-offset-4">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[.2em] text-white/70">Get in touch</h2>
          <p className="mt-4 text-sm leading-6 text-white/75">
            For admissions, tournament participation, or general inquiries, contact our management.
          </p>
          <Link
            href="/contact"
            className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#C81E2C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 shadow-sm"
          >
            Contact Us
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10 px-5 py-5 text-xs text-white/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
          <p>© {new Date().getFullYear()} Team Kabirians Taekwondo. All rights reserved.</p>
          <nav aria-label="Legal" className="flex gap-5">
            <Link href="/privacy" className="inline-flex min-h-10 items-center hover:text-white hover:underline underline-offset-4">Privacy Policy</Link>
            <Link href="/terms-of-service" className="inline-flex min-h-10 items-center hover:text-white hover:underline underline-offset-4">Terms of Service</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
