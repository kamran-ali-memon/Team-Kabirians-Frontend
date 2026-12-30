import Link from 'next/link';
import Pic from './Pic';
import { NAV } from '@/lib/site/content';

export default function Footer() {
  return (
    <div className="band dark foot">
      <div className="in">
        <footer className="f">
          <div>
            <Link className="plate" href="/">
              <Pic n={60} alt="Team Kabirians Taekwondo" />
            </Link>
            <p>
              Promoting Olympic Taekwondo, character-building, youth athletic excellence, and championship pathways
              since 1995.
            </p>
            <p className="aff">
              <Pic n={57} /> Affiliated with Pakistan Taekwondo Lovers
            </p>
          </div>
          <nav aria-label="Footer">
            <h2>Explore</h2>
            <ul>
              {NAV.map(([href, label]) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2>Get in touch</h2>
            <p style={{ marginBottom: 20 }}>
              For admissions, tournament participation, or general inquiries, contact our management.
            </p>
            <Link className="btn" href="/contact">
              Contact us
            </Link>
          </div>
        </footer>
        <div className="legalbar">
          © {new Date().getFullYear()} Team Kabirians Taekwondo. All rights reserved.
          <span>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms-of-service">Terms of Service</Link>
          </span>
        </div>
      </div>
    </div>
  );
}
