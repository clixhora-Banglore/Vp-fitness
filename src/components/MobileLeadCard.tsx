import { useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { GlowButton } from './GlowButton';

interface MobileLeadCardProps {
  onPrefillContact: (value: string) => void;
}

export function MobileLeadCard({ onPrefillContact }: MobileLeadCardProps) {
  const [contact, setContact] = useState('');

  const handleReserve = () => {
    const trimmed = contact.trim();
    if (trimmed) {
      onPrefillContact(trimmed);
    }
  };

  return (
    <section id="mobile-lead-form" className="md:hidden px-4 pt-1 pb-6">
      <div className="rounded-[20px] bg-white/95 border border-outline/15 shadow-md p-5 flex flex-col gap-3">
        <h2 className="font-headline text-[20px] font-bold text-on-surface">
          Grab your ₹29 spot
        </h2>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-container/50 border border-outline/20 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition">
            <MessageCircle className="w-5 h-5 text-on-surface-variant shrink-0" />
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Enter WhatsApp or Email"
              aria-label="Enter WhatsApp or Email"
              className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
            />
          </div>
          <GlowButton
            href="#book-slot"
            onClick={handleReserve}
            className="w-full px-6 py-3.5 text-label-lg"
          >
            <span>Book Your ₹29 Demo</span>
            <ArrowRight className="w-4 h-4" />
          </GlowButton>
        </div>
        <p className="font-body text-label-sm text-on-surface-variant">
          Instant WhatsApp confirmation • Pay ₹29 at the studio
        </p>
      </div>
    </section>
  );
}

