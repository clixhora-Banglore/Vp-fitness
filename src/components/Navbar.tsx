import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS, STUDIO_INFO } from '../data/studioData';
import { navigateTo, ROUTES } from '../lib/router';
import { GlowButton } from './GlowButton';

interface NavbarProps {
  variant?: 'hero' | 'solid';
}

export function Navbar({ variant = 'hero' }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isSolid = variant === 'solid';

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMenuOpen(false);
    if (isSolid && href.startsWith('#')) {
      navigateTo(`/${href}`);
      return;
    }
    navigateTo(href);
  };

  return (
    <header
      id="site-nav"
      className={
        isSolid
          ? 'sticky top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-xl border-b border-outline/15 text-on-surface'
          : 'absolute top-0 inset-x-0 z-50 bg-transparent text-white md:text-on-surface'
      }
    >
      <div className="max-w-7xl mx-auto p-4 md:px-8 lg:px-12 lg:py-4 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <a
          href={ROUTES.home}
          onClick={(e) => handleLinkClick(e, ROUTES.home)}
          className={
            isSolid
              ? 'inline-flex items-center shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary'
              : 'inline-flex items-center shrink-0 rounded-xl bg-white/95 md:bg-transparent px-2.5 py-1 md:p-0 shadow-sm md:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary'
          }
          aria-label={`${STUDIO_INFO.name} Home`}
        >
          <img
            src="/images/logo.png"
            alt={STUDIO_INFO.name}
            className="h-8 md:h-11 w-auto object-contain mix-blend-multiply"
          />
        </a>

        {/* Desktop Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1 rounded-full bg-white/75 backdrop-blur-md border border-outline/15 px-3 py-1.5 shadow-sm"
        >
          {NAV_LINKS.map((link) => {
            const resolvedHref = isSolid ? `/${link.href}` : link.href;
            return (
              <a
                key={link.href}
                href={resolvedHref}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="px-3.5 py-1.5 rounded-full font-label text-label-sm text-on-surface-variant hover:text-primary hover:bg-surface-container/70 transition-colors"
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={isSolid ? '/#book-slot' : '#book-slot'}
            onClick={(e) => handleLinkClick(e, '#book-slot')}
            className={
              isSolid
                ? 'md:hidden inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-4 py-2 font-label text-[12px] font-semibold shadow-sm whitespace-nowrap'
                : 'md:hidden inline-flex items-center justify-center rounded-full bg-white text-on-surface px-4 py-2 font-label text-[12px] font-semibold shadow-sm whitespace-nowrap'
            }
          >
            Book ₹29 Demo
          </a>

          <GlowButton
            href={isSolid ? '/#book-slot' : '#book-slot'}
            onClick={() => {
              navigateTo(isSolid ? '/#book-slot' : '#book-slot');
            }}
            className="hidden md:inline-flex px-5 py-2.5 text-label-sm"
          >
            <span>Book ₹29 Demo</span>
          </GlowButton>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/95 text-on-surface border border-outline/15 shadow-sm"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            aria-label="Mobile Navigation"
            className="lg:hidden mx-4 mb-3 mt-1 rounded-2xl bg-white/95 backdrop-blur-xl border border-outline/15 shadow-lg p-3 flex flex-col gap-1"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={isSolid ? `/${link.href}` : link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="px-4 py-2.5 rounded-xl font-label text-label-lg text-on-surface hover:bg-surface-container/70 hover:text-primary transition-colors"
              >
                {link.label}
              </a>
            ))}
            <a
              href={isSolid ? '/#book-slot' : '#book-slot'}
              onClick={(e) => handleLinkClick(e, '#book-slot')}
              className="mt-1 inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-5 py-3 font-label text-label-lg"
            >
              Lock My ₹29 Demo Spot
            </a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
