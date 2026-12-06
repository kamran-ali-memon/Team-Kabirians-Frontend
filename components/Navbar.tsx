'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ChevronDown, User, Menu, X, UserPlus,
  Trophy, Calendar, Phone, Info, Users, Image as ImageIcon, Home, Briefcase,
} from 'lucide-react';

const navLinks = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'About Us', href: '/about', icon: Info },
  { label: 'Team', href: '/team', icon: Users },
  { label: 'Services', href: '/services', icon: Briefcase },
  { label: 'Portfolio', href: '/portfolio', icon: ImageIcon },
  { label: 'Events', href: '/events', icon: Calendar },
  { label: 'Results', href: '/results', icon: Trophy },
  { label: 'Contact', href: '/contact', icon: Phone },
];

export default function Navbar() {
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Close menus on route change
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMobileMenuOpen(false);
      setDropdownOpen(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  // Escape closes any open menu; clicking outside closes the dropdown
  useEffect(() => {
    if (!dropdownOpen && !mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (mobileMenuOpen) menuButtonRef.current?.focus();
      setDropdownOpen(false);
      setMobileMenuOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [dropdownOpen, mobileMenuOpen]);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs print:hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#1E3A8A] focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
        <div className="flex items-center min-w-0">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group shrink-0 min-h-11" aria-label="Team Kabirians Taekwondo, home">
            <Image
              src="/assets/team-kabirians-logo.png"
              alt=""
              width={240}
              height={55}
              className="h-10 sm:h-12 w-auto max-w-[170px] sm:max-w-none object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              priority
            />
          </Link>
          <div className="hidden min-[380px]:flex items-center gap-2.5 border-l border-slate-200 ml-2.5 pl-2.5 sm:ml-3 sm:pl-4 shrink-0">
            <div className="w-11 h-11 relative rounded-2xl overflow-hidden bg-white flex items-center justify-center p-1 border border-slate-200 shadow-sm shrink-0">
              <Image src="/assets/logo tlp.png" alt="Pakistan Taekwondo Lovers logo" width={44} height={44} className="w-full h-full object-contain p-0.5" />
            </div>
            <span className="hidden max-w-28 text-[11px] leading-tight font-bold uppercase tracking-wide text-slate-600 2xl:block">
              Associated with Pakistan Taekwondo Lovers
            </span>
          </div>
        </div>

        {/* Center Nav Links (Desktop) */}
        <nav aria-label="Main" className="hidden xl:flex items-center gap-1 2xl:gap-2 text-[13px] font-bold text-slate-600">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`relative inline-flex min-h-11 items-center px-2.5 rounded-lg transition ${
                  active ? 'text-[#1E3A8A] font-black' : 'hover:text-[#1E3A8A] hover:bg-slate-50'
                }`}
              >
                {link.label}
                {active && <span aria-hidden="true" className="absolute bottom-1.5 left-2.5 right-2.5 h-0.5 bg-[#DC2626] rounded-full" />}
              </Link>
            );
          })}
        </nav>

        {/* Right: Portal dropdown & mobile hamburger */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative hidden sm:block" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              aria-expanded={dropdownOpen}
              aria-haspopup="true"
              aria-controls="portal-menu"
              className="flex min-h-11 items-center gap-2 px-4 bg-[#1E3A8A] hover:bg-blue-900 text-white text-[13px] font-bold rounded-xl transition shadow-sm cursor-pointer"
            >
              <span>Team Portal</span>
              <ChevronDown aria-hidden="true" className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && (
              <div id="portal-menu" className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 z-50 text-sm">
                <Link
                  href="/login"
                  className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-slate-800 font-bold border-b border-slate-100"
                >
                  <span aria-hidden="true" className="w-9 h-9 rounded-lg bg-blue-50 text-[#1E3A8A] flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </span>
                  <span>
                    <span className="block">Team Head Login</span>
                    <span className="block text-xs text-slate-600 font-normal">Manage athletes &amp; registrations</span>
                  </span>
                </Link>
                <Link href="/register" className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition text-slate-800 font-bold">
                  <span aria-hidden="true" className="w-9 h-9 rounded-lg bg-red-50 text-[#C81E2C] flex items-center justify-center">
                    <UserPlus className="w-4 h-4" />
                  </span>
                  <span>
                    <span className="block">Register Your Team</span>
                    <span className="block text-xs text-slate-600 font-normal">Create a Team Head account</span>
                  </span>
                </Link>
              </div>
            )}
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="xl:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            {mobileMenuOpen ? <X aria-hidden="true" className="w-5 h-5" /> : <Menu aria-hidden="true" className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div id="mobile-menu" className="xl:hidden max-h-[calc(100dvh-5rem)] overflow-y-auto bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-3 animate-in fade-in slide-in-from-top-2 shadow-xl">
          <nav aria-label="Mobile" className="flex flex-col space-y-1">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-12 items-center gap-3 px-3.5 rounded-xl text-sm font-bold transition ${
                    active ? 'bg-blue-50 text-[#1E3A8A]' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon aria-hidden="true" className={`w-4 h-4 ${active ? 'text-[#C81E2C]' : 'text-slate-500'}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider px-1">Team Portal</p>
            <Link
              href="/login"
              className="flex min-h-12 items-center justify-between px-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-[#1E3A8A] text-sm font-bold"
            >
              <span className="flex items-center gap-2.5">
                <User aria-hidden="true" className="w-4 h-4" />
                Team Head Login
              </span>
            </Link>
            <Link
              href="/register"
              className="flex min-h-12 items-center justify-between px-3.5 rounded-xl bg-red-50/70 border border-red-100 text-[#C81E2C] text-sm font-bold"
            >
              <span className="flex items-center gap-2.5">
                <UserPlus aria-hidden="true" className="w-4 h-4" />
                Register Your Team
              </span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
