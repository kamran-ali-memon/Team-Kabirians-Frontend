'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Pic from './Pic';
import { NAV } from '@/lib/site/content';
import { isOpen, sortEvents } from '@/lib/site/events';
import { usePublicData } from '@/lib/site/store';

let noteClosed = false; // stays closed while the visitor moves between pages

function Announcement() {
  const { events } = usePublicData();
  const [closed, setClosed] = useState(noteClosed);
  const event = sortEvents(events ?? []).find(isOpen);
  if (!event || closed) return null;
  return (
    <div className="note">
      <span>{event.title}: registration is open</span>
      <Link href="/events">View event</Link>
      <button type="button" aria-label="Close announcement" onClick={() => setClosed((noteClosed = true))}>
        ×
      </button>
    </div>
  );
}

export default function Header() {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const portal = useRef<HTMLDetailsElement>(null);
  const burger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const shut = () => portal.current?.removeAttribute('open');
    const onClick = (e: MouseEvent) => {
      if (!portal.current?.contains(e.target as Node)) shut();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      shut();
      setMenu((open) => {
        if (open) burger.current?.focus();
        return false;
      });
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const current = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
      <a className="skip" href="#main-content">
        Skip to main content
      </a>
      <Announcement />
      <header className="nav">
        <Link className="logo" href="/" aria-label="Team Kabirians Taekwondo, home">
          <Pic n={59} width={168} height={175} eager />
          <span>
            Team Kabirians<small>Taekwondo</small>
          </span>
        </Link>
        <nav className={menu ? 'links open' : 'links'} id="site-links" aria-label="Main">
          {NAV.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={current(href) ? 'page' : undefined}
              onClick={() => setMenu(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <details className="portal" ref={portal}>
          <summary>Team Portal</summary>
          <div>
            <Link href="/login">
              Team Head login<small>Manage athletes and registrations</small>
            </Link>
            <Link href="/register">
              Register your team<small>Create a Team Head account</small>
            </Link>
          </div>
        </details>
        <button
          className="burger"
          ref={burger}
          type="button"
          aria-expanded={menu}
          aria-controls="site-links"
          onClick={() => setMenu((m) => !m)}
        >
          {menu ? 'Close' : 'Menu'}
        </button>
      </header>
    </>
  );
}
