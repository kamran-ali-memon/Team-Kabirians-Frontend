import Link from 'next/link';
import Image from 'next/image';

const links = [
  ['Home', '/'],
  ['About', '/about'],
  ['Team', '/team'],
  ['Portfolio', '/portfolio'],
  ['Events', '/events'],
  ['Results', '/results'],
  ['Contact Us', '/contact'],
] as const;

export default function Footer() {
  return (
    <footer className="bg-[#0b0d10] text-white border-t border-white/10">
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
                <p className="text-[9px] uppercase font-bold tracking-wider text-red-400 leading-tight">Affiliated With</p>
                <p className="text-xs font-bold text-white leading-tight">Taekwondo Lovers</p>
              </div>
            </div>
          </div>

          <p className="mt-5 max-w-md text-sm leading-6 text-white/60">
            Team Kabirians Taekwondo Lovers — promoting Olympic Taekwondo, character-building, youth athletic excellence, and championship pathways since 1995.
          </p>
        </div>

        <nav aria-label="Footer navigation">
          <h2 className="text-xs font-bold uppercase tracking-[.2em] text-white/50">Explore</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {links.map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="text-white/75 transition hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-xs font-bold uppercase tracking-[.2em] text-white/50">Get in touch</h2>
          <p className="mt-4 text-sm leading-6 text-white/70">
            For admissions, tournament participation, or general inquiries, contact our management.
          </p>
          <Link
            href="/contact"
            className="mt-4 inline-flex rounded-full bg-[#d51e2b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 shadow-sm"
          >
            Contact Us
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-white/45">
        © {new Date().getFullYear()} Team Kabirians Taekwondo. All rights reserved.
      </div>
    </footer>
  );
}
