import { Calendar, Instagram, Mail, MapPin, MessageCircle } from 'lucide-react';
import { STUDIO_INFO } from '../data/studioData';
import { buildWhatsAppInquiryUrl } from '../lib/whatsapp';
import { GlowButton } from './GlowButton';

export function FooterCtaSection() {
  const whatsappUrl = buildWhatsAppInquiryUrl();

  return (
    <>
      {/* Final CTA Banner */}
      <section className="py-8 md:py-12 px-5 sm:px-8">
        <div className="max-w-4xl mx-auto rounded-xl glass-card shadow-sm py-14 px-6 text-center flex flex-col items-center gap-6">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            Ready to Hit the Floor for ₹29?
          </h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-lg text-pretty">
            Reserve your spot in seconds. Zero online payment required—pay directly when you step into the studio.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <GlowButton href="#book-slot" className="px-8 py-4 text-label-lg">
              <Calendar className="w-4 h-4" />
              <span>Pick Your Date</span>
            </GlowButton>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-primary text-primary hover:bg-primary hover:text-on-primary px-6 py-3.5 font-label text-label-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white/65 backdrop-blur-md text-on-surface py-10 px-5 sm:px-8 border-t border-outline/15 mt-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex flex-col gap-2.5">
            <a href="#hero" className="inline-flex items-center w-fit">
              <img
                src="/images/logo.png"
                alt={STUDIO_INFO.name}
                className="h-11 w-auto object-contain mix-blend-multiply"
              />
            </a>
            <span className="font-body text-label-sm text-on-surface-variant">
              {STUDIO_INFO.tagline}
            </span>
            <div className="flex flex-wrap items-center gap-4 text-[12px] text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span>{STUDIO_INFO.city}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-primary" />
                <span>{STUDIO_INFO.emailDisplay}</span>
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
            <span className="font-body text-label-sm text-on-surface-variant">
              © {new Date().getFullYear()} {STUDIO_INFO.name}. All rights reserved.
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}

