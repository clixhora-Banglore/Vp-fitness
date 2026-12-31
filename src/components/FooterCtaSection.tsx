import { Calendar, MessageCircle } from 'lucide-react';
import { buildWhatsAppInquiryUrl } from '../lib/whatsapp';
import { GlowButton } from './GlowButton';
import { SiteFooter } from './SiteFooter';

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

      <SiteFooter />
    </>
  );
}
