export interface BookingPayload {
  name: string;
  phone: string;
  email?: string;
  date: string;
  timeSlot: string;
}

/**
 * Normalizes a phone/WhatsApp number to digits only for wa.me links.
 * Returns empty string if not configured.
 */
export function getStudioWhatsAppNumber(): string {
  const raw = import.meta.env.VITE_STUDIO_WHATSAPP_NUMBER ?? '919291430354';
  const digits = String(raw).replace(/\D/g, '');
  return digits || '919291430354';
}

/**
 * Builds a pre-filled WhatsApp Click-to-Chat URL containing all customer booking details.
 */
export function buildWhatsAppBookingUrl(booking: BookingPayload): string {
  const studioNumber = getStudioWhatsAppNumber();

  const lines = [
    'Hi VP Fitness Studio! 👋',
    'I would like to book the *₹29 Zumba Demo Class*.',
    '',
    `• *Name:* ${booking.name}`,
    `• *WhatsApp Number:* ${booking.phone}`,
    ...(booking.email ? [`• *Email:* ${booking.email}`] : []),
    `• *Preferred Date:* ${booking.date}`,
    `• *Preferred Batch:* ${booking.timeSlot}`,
    '',
    'Please confirm my demo spot. Looking forward to dancing!',
  ];

  const encodedMessage = encodeURIComponent(lines.join('\n'));
  if (studioNumber) {
    return `https://wa.me/${studioNumber}?text=${encodedMessage}`;
  }
  // Fallback opens WhatsApp share composer with the exact pre-filled message
  return `https://wa.me/?text=${encodedMessage}`;
}

/**
 * Builds a general WhatsApp inquiry link for header/footer CTAs.
 */
export function buildWhatsAppInquiryUrl(): string {
  const studioNumber = getStudioWhatsAppNumber();
  const message = encodeURIComponent(
    'Hi VP Fitness Studio! I have a question about the ₹29 Zumba Demo Class.'
  );
  if (studioNumber) {
    return `https://wa.me/${studioNumber}?text=${message}`;
  }
  return `https://wa.me/?text=${message}`;
}

