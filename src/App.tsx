import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutGallerySection } from './components/AboutGallerySection';
import { Backdrop } from './components/Backdrop';
import { BookingSection } from './components/BookingSection';
import { FaqSection } from './components/FaqSection';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { FooterCtaSection } from './components/FooterCtaSection';
import { HeroSection } from './components/HeroSection';
import { MobileLeadCard } from './components/MobileLeadCard';
import { Navbar } from './components/Navbar';
import { PricingDemoSection } from './components/PricingDemoSection';
import { StudioPreviewSection } from './components/StudioPreviewSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { TrainerSection } from './components/TrainerSection';
import { WhyZumbaSection } from './components/WhyZumbaSection';
import { getBookingMonths, TIME_SLOTS } from './data/studioData';
import { ROUTES, usePathname } from './lib/router';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { RefundPolicyPage } from './pages/RefundPolicyPage';
import { TermsConditionsPage } from './pages/TermsConditionsPage';
import { WatchDemoPage } from './pages/WatchDemoPage';

const ROUTE_TITLES: Record<string, string> = {
  [ROUTES.home]: 'VP Fitness Studio — ₹29 Zumba Demo Class',
  [ROUTES.watchDemo]: 'Watch Your ₹29 Zumba Demo | VP Fitness Studio',
  [ROUTES.privacyPolicy]: 'Privacy Policy | VP Fitness Studio',
  [ROUTES.termsAndConditions]: 'Terms & Conditions | VP Fitness Studio',
  [ROUTES.refundPolicy]: 'Refund & Cancellation Policy | VP Fitness Studio',
  [ROUTES.adminLogin]: 'Admin Login | VP Fitness Studio',
  [ROUTES.adminDashboard]: 'Admin Dashboard | VP Fitness Studio',
};

function LandingPage() {
  const months = useMemo(() => getBookingMonths(), []);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState(0);
  const [selectedDay, setSelectedDay] = useState<number>(
    () => months[0]?.available[0] ?? 1
  );
  const [selectedSlot, setSelectedSlot] = useState<string>(TIME_SLOTS[0].value);
  const [prefillContact, setPrefillContact] = useState('');

  const handleQuickDateChange = useCallback((monthIdx: number, day: number) => {
    setSelectedMonthIdx(monthIdx);
    setSelectedDay(day);
  }, []);

  const handlePrefillConsumed = useCallback(() => {
    setPrefillContact('');
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <Backdrop />
      <Navbar />

      <main>
        <HeroSection
          months={months}
          selectedMonthIdx={selectedMonthIdx}
          selectedDay={selectedDay}
          selectedSlot={selectedSlot}
          onQuickDateChange={handleQuickDateChange}
          onQuickSlotChange={setSelectedSlot}
        />

        <MobileLeadCard onPrefillContact={setPrefillContact} />

        <StudioPreviewSection />

        <WhyZumbaSection />

        <PricingDemoSection />

        <BookingSection
          months={months}
          selectedMonthIdx={selectedMonthIdx}
          selectedDay={selectedDay}
          selectedSlot={selectedSlot}
          prefillContact={prefillContact}
          onSelectMonth={setSelectedMonthIdx}
          onSelectDay={setSelectedDay}
          onSelectSlot={setSelectedSlot}
          onPrefillConsumed={handlePrefillConsumed}
        />

        <AboutGallerySection />

        <TrainerSection />

        <TestimonialsSection />

        <FaqSection />

        <FooterCtaSection />
      </main>

      <FloatingWhatsApp />
    </div>
  );
}

export function App() {
  const pathname = usePathname();

  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] ?? ROUTE_TITLES[ROUTES.home];
  }, [pathname]);

  if (pathname === ROUTES.watchDemo) {
    return <WatchDemoPage />;
  }

  if (pathname === ROUTES.adminLogin) {
    return <AdminLoginPage />;
  }

  if (pathname === ROUTES.adminDashboard) {
    return <AdminDashboardPage />;
  }

  if (pathname === ROUTES.privacyPolicy) {
    return <PrivacyPolicyPage />;
  }

  if (pathname === ROUTES.termsAndConditions) {
    return <TermsConditionsPage />;
  }

  if (pathname === ROUTES.refundPolicy) {
    return <RefundPolicyPage />;
  }

  return <LandingPage />;
}

export default App;
