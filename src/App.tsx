import { useCallback, useMemo, useState } from 'react';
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

export function App() {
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

export default App;

