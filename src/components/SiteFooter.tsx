import { Instagram, MapPin, MessageCircle, Phone } from 'lucide-react';
import { STUDIO_INFO } from '../data/studioData';
import { navigateTo, ROUTES } from '../lib/router';
import { buildWhatsAppInquiryUrl } from '../lib/whatsapp';

const POLICY_LINKS = [
  { label: 'Privacy Policy', href: ROUTES.privacyPolicy },
  { label: 'Terms & Conditions', href: ROUTES.termsAndConditions },
  { label: 'Refund & Cancellation Policy', href: ROUTES.refundPolicy },
  { label: 'Watch Demo', href: ROUTES.watchDemo },
  { label: 'Contact Us', href: '/#book-slot' },
];

export function SiteFooter() {
  const whatsappUrl = buildWhatsAppInquiryUrl();

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    navigateTo(href);
  };

  return (
    <footer className="bg-white/75 backdrop-blur-md text-on-surface py-10 px-5 sm:px-8 border-t border-outline/15 mt-4">
      <div className="max-w-7xl mx-auto flex flex-col gap-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex flex-col gap-2.5 max-w-xl">
            <a
              href="/"
              onClick={(e) => handleNavClick(e, ROUTES.home)}
              className="inline-flex items-center w-fit"
            >
              <img
                src="/images/logo.png"
                alt={STUDIO_INFO.name}
                className="h-11 w-auto object-contain mix-blend-multiply"
              />
            </a>
            <span className="font-body text-label-sm text-on-surface-variant">
              {STUDIO_INFO.tagline}
            </span>
            <div className="flex flex-col gap-1.5 text-[12px] text-on-surface-variant">
              <span className="inline-flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                <span>{STUDIO_INFO.address}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                <a
                  href={`tel:+91${STUDIO_INFO.phoneDisplay}`}
                  className="hover:text-primary transition-colors tabular-nums"
                >
                  {STUDIO_INFO.contactPerson} • {STUDIO_INFO.phoneDisplay}
                </a>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a
              href={STUDIO_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant hover:text-primary transition-colors"
            >
              <Instagram className="w-4 h-4" />
              <span>Instagram</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant hover:text-primary transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Legal & Policy Links (Razorpay Verification Footer Row) */}
        <div className="pt-6 border-t border-outline/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <nav
            aria-label="Legal and policy links"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {POLICY_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="font-label text-label-sm text-on-surface-variant hover:text-primary underline-offset-4 hover:underline transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <span className="font-body text-label-sm text-on-surface-variant shrink-0">
            © {new Date().getFullYear()} {STUDIO_INFO.name}. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}
