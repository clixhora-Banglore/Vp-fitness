export const LEGAL_BUSINESS_INFO = {
  businessName: 'VP Fitness Studio',
  businessType: 'Fitness Studio / Zumba Classes',
  contactPerson: 'Vaishnavi Pradeep',
  location: 'Bengaluru, Karnataka, India',
  address:
    'Vara Vasundhara Apartment, Banashankari Stage 6, Bengaluru, Karnataka – 560061, India',
  phone: '9291430354',
  whatsapp: '9291430354',
  lastUpdated: '[Insert Last Updated Date, e.g., 31 December 2026]',
  effectiveDate: '[Insert Effective Date]',
  placeholders: {
    legalEntity: 'VP Fitness Studio (Vaishnavi Pradeep)',
    streetAddress:
      'Vara Vasundhara Apartment, Banashankari Stage 6, Bengaluru, Karnataka – 560061, India',
    email: '[Configured via Admin Settings — Official Business Email]',
    phone: '9291430354',
    grievanceOfficer: 'Vaishnavi Pradeep',
    refundWindow: '[Insert Refund Processing Timeline, e.g., 5–7 Business Days]',
    cancellationNotice: '[Insert Cancellation Cutoff Notice, e.g., 24 Hours Before Session]',
    rescheduleNotice: '[Insert Rescheduling Notice Window, e.g., 12–24 Hours Before Session]',
  },
};

export function getWebsiteDomain(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return '[Existing Website Domain]';
}

export interface LegalSection {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  note?: string;
}
