import { ArrowLeft, ChevronRight, FileText, MapPin, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { LEGAL_BUSINESS_INFO, type LegalSection } from '../data/legalData';
import { navigateTo, ROUTES } from '../lib/router';
import { Backdrop } from './Backdrop';
import { FloatingWhatsApp } from './FloatingWhatsApp';
import { Navbar } from './Navbar';
import { SiteFooter } from './SiteFooter';

interface LegalPageLayoutProps {
  title: string;
  eyebrow: string;
  summary: string;
  sections: LegalSection[];
}

export function LegalPageLayout({
  title,
  eyebrow,
  summary,
  sections,
}: LegalPageLayoutProps) {
  const handleHomeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigateTo(ROUTES.home);
  };

  const handleSectionClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden">
      <Backdrop />
      <Navbar variant="solid" />

      <main className="flex-1 px-5 sm:px-8 py-8 md:py-12">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">
          {/* Breadcrumb & Back to Home */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-label-sm text-on-surface-variant">
              <a
                href={ROUTES.home}
                onClick={handleHomeClick}
                className="hover:text-primary transition-colors"
              >
                Home
              </a>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className="text-on-surface font-semibold">{title}</span>
            </nav>

            <a
              href={ROUTES.home}
              onClick={handleHomeClick}
              className="inline-flex items-center gap-2 rounded-full bg-white/90 hover:bg-primary hover:text-on-primary text-on-surface border border-outline/20 px-4 py-2 font-label text-label-sm shadow-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </a>
          </div>

          {/* Header Card */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
            className="rounded-xl glass-card shadow-sm p-6 sm:p-10 md:p-12 flex flex-col gap-5"
          >
            <span className="inline-flex self-start items-center gap-2 rounded-full bg-accent text-on-accent px-3.5 py-1 font-label text-label-sm uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5" />
              <span>{eyebrow}</span>
            </span>

            <h1 className="font-headline text-headline-lg-mobile md:text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              {title}
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant max-w-3xl text-pretty">
              {summary}
            </p>

            {/* Metadata Strip */}
            <div className="pt-4 border-t border-outline/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-label-sm text-on-surface-variant">
              <span>
                <strong className="text-on-surface">Business:</strong>{' '}
                {LEGAL_BUSINESS_INFO.businessName}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span>{LEGAL_BUSINESS_INFO.location}</span>
              </span>
              <span>
                <strong className="text-on-surface">Type:</strong>{' '}
                {LEGAL_BUSINESS_INFO.businessType}
              </span>
              <span>
                <strong className="text-on-surface">Last Updated:</strong>{' '}
                {LEGAL_BUSINESS_INFO.lastUpdated}
              </span>
            </div>

            {/* Owner Review Notice */}
            <div className="rounded-lg bg-surface-container/70 border border-outline/20 p-4 flex items-start gap-3 text-body-md text-on-surface">
              <AlertCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <p className="text-[13px] leading-relaxed">
                <strong>Owner Verification Notice:</strong> Bracketed placeholders (e.g.,{' '}
                <code className="bg-white/80 px-1 py-0.5 rounded text-[12px]">[To Be Completed]</code>)
                must be replaced with your verified legal entity name, street address, official email,
                phone number, dates, and final policy timelines before submitting this website for
                Razorpay onboarding verification.
              </p>
            </div>
          </motion.section>

          {/* Content Grid: Table of Contents + Legal Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Desktop Sticky Table of Contents */}
            <aside className="hidden lg:block lg:col-span-4 sticky top-24">
              <div className="rounded-xl glass-card shadow-sm p-6 flex flex-col gap-3">
                <h2 className="font-title text-title-md text-on-surface pb-2 border-b border-outline/15">
                  On This Page
                </h2>
                <ul className="flex flex-col gap-1.5 max-h-[65vh] overflow-y-auto pr-1">
                  {sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        onClick={(e) => handleSectionClick(e, section.id)}
                        className="block rounded-lg px-2.5 py-1.5 text-[13px] leading-snug text-on-surface-variant hover:bg-surface-container/70 hover:text-primary transition-colors"
                      >
                        <span className="font-semibold text-on-surface tabular-nums mr-1.5">
                          {section.number}.
                        </span>
                        {section.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            {/* Legal Sections */}
            <div className="lg:col-span-8 flex flex-col gap-5">
              {sections.map((section) => (
                <article
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-xl glass-card shadow-sm p-6 sm:p-8 flex flex-col gap-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="inline-flex items-center justify-center min-w-[32px] h-8 px-2 rounded-full bg-primary text-on-primary font-label text-label-sm tabular-nums shrink-0 mt-0.5">
                      {section.number}
                    </span>
                    <h2 className="font-headline text-title-lg sm:text-[22px] font-semibold text-on-surface leading-snug">
                      {section.title}
                    </h2>
                  </div>

                  <div className="flex flex-col gap-3 pl-0 sm:pl-11 font-body text-[15px] leading-[1.7] text-on-surface-variant">
                    {section.paragraphs.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}

                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="list-disc pl-5 flex flex-col gap-1.5">
                        {section.bullets.map((bullet, idx) => (
                          <li key={idx}>{bullet}</li>
                        ))}
                      </ul>
                    )}

                    {section.note && (
                      <p className="mt-1 rounded-lg bg-surface-container/60 border border-outline/15 px-4 py-3 text-[13px] text-on-surface">
                        {section.note}
                      </p>
                    )}
                  </div>
                </article>
              ))}

              {/* Bottom Navigation Card */}
              <div className="rounded-xl bg-white/85 border border-outline/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="font-body text-body-md text-on-surface-variant">
                  Have questions about this policy? Reach out before booking your session.
                </p>
                <a
                  href={ROUTES.home}
                  onClick={handleHomeClick}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-on-primary px-6 py-3 font-label text-label-sm transition-colors shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Home</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}

