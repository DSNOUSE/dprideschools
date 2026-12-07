"use client";
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Logo from './Logo';
import HamburgerButton from './HamburgerButton';
import NavLinks from './NavLinks';
import MobileMenu from './MobileMenu';
import { LinkButton } from './Button';
import { AdminPanelSettings } from '@mui/icons-material';
import { socialLinkList } from '@/lib/social-links';

const links = [
  { 
    href: '/our-school', 
    label: 'Our School',
    children: [
      { href: '/our-school', label: 'About Us' },
      { href: '/nursery', label: 'Our Nursery' },
      { href: '/teaching', label: 'Teaching' },
      { href: '/calendar', label: 'Calendar' },
      { href: '/signin', label: 'Results' },
    ]
  },
  { href: '/parents', label: 'Parents' },
  {
    href: '/admin',
    label: 'Admin',
    icon: <AdminPanelSettings sx={{ fontSize: 18 }} />,
  },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const onHome = pathname === "/";

  // No scroll-based color changes: nav appearance is constant

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      {/* Top Contact Bar */}
      <div className="bg-blue-900 text-white py-1 sm:py-2 px-3 sm:px-4 lg:px-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm bg-[#FF6D1C] px-3 sm:px-4 py-1 rounded-full">
            <a href="tel:+256123456789" className="flex items-center gap-1 sm:gap-2 hover:text-yellow-300 transition-colors">
              <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"/>
              </svg>
              <span className="hidden sm:inline">09037512828, 08135967785</span>
              <span className="sm:hidden">Call Us</span>
            </a>
            <a href="mailto:info@dprideschools.com" className="flex items-center gap-1 sm:gap-2 hover:text-yellow-300 transition-colors">
              <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
              </svg>
              <span className="hidden sm:inline">info@dprideschools.com</span>
              <span className="sm:hidden">Email</span>
            </a>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {socialLinkList.map((link) => (
              <a
                key={link.platform}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="w-6 h-6 sm:w-8 sm:h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-all hover:scale-110"
                aria-label={`Visit DPRIDE on ${link.label}`}
              >
                <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={link.iconPath} />
                </svg>
              </a>
            ))}
          </div>
        </div>
      </div>

      <header className="top-0 z-40 w-full border-b border-transparent bg-white">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 min-h-[80px] sm:min-h-[90px] lg:min-h-[100px] flex items-center justify-between">
          <div className="flex items-center">
            <Logo size="xl" variant={onHome ? 'light' : 'dark'} />
          </div>

          {/* Desktop Navigation - hidden on mobile */}
          <div className="hidden lg:flex items-center gap-6 xl:gap-8">
            <NavLinks links={links} className="flex items-center gap-4 xl:gap-6" />
            <LinkButton 
              href="/contact" 
              size="md" 
              shape="pill"
              variant="blue-pill"
              className="ml-2 xl:ml-4"
            >
              Contact Us
            </LinkButton>
          </div>

          {/* Hamburger (mobile/tablet) */}
          <div className="lg:hidden ml-2 sm:ml-4">
            <HamburgerButton open={open} onClick={() => setOpen(!open)} variant="blue" />
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <MobileMenu open={open} links={links} onClose={() => setOpen(false)} />
    </>
  );
}
