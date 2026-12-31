import { LegalPageLayout } from '../components/LegalPageLayout';
import { LEGAL_BUSINESS_INFO, type LegalSection } from '../data/legalData';

export function RefundPolicyPage() {
  const { businessName, location, placeholders, effectiveDate, lastUpdated } =
    LEGAL_BUSINESS_INFO;

  const sections: LegalSection[] = [
    {
      id: 'overview',
      number: '1',
      title: 'Overview',
      paragraphs: [
        `This Refund and Cancellation Policy outlines the conditions governing cancellations, rescheduling, no-shows, and refunds for Zumba demo sessions and classes offered by ${businessName} (${location}).`,
        `This policy is effective from ${effectiveDate} and last updated on ${lastUpdated}. We do not offer unconditional refunds; eligibility depends strictly on the conditions stated below.`,
      ],
    },
    {
      id: 'refund-eligibility',
      number: '2',
      title: 'Refund Eligibility',
      paragraphs: [
        'Refunds are considered only where a payment has actually been received by VP Fitness Studio (for example, an online payment collected once payment gateway services are active, or an advance studio payment with valid proof of transaction).',
        'No refund is applicable if no payment was collected in advance (such as unpaid demo booking requests pending payment at the studio).',
        'Refunds may be considered under the following limited circumstances:',
      ],
      bullets: [
        'VP Fitness Studio cancels a confirmed paid session and you choose not to attend a rescheduled alternative slot.',
        'A duplicate or erroneous payment was successfully debited for the same booking (verified against transaction records).',
        'A cancellation request submitted within the studio’s approved cancellation notice window, subject to the owner’s final published policy.',
      ],
    },
    {
      id: 'customer-cancellation',
      number: '3',
      title: 'Cancellation by Customer',
      paragraphs: [
        `If you are unable to attend a confirmed session, please notify ${businessName} promptly via WhatsApp or email. Cancellation requests must be received at least ${placeholders.cancellationNotice} to be reviewed for rescheduling or refund eligibility.`,
        'Cancellations requested after the cutoff window or after a session has started are generally not eligible for a refund, as batch capacity is limited and reserved specifically for you.',
        'For unpaid demo booking requests, you may cancel at any time prior to the session by messaging us on WhatsApp so we can release the spot to another participant.',
      ],
    },
    {
      id: 'studio-cancellation',
      number: '4',
      title: 'Cancellation by VP Fitness Studio',
      paragraphs: [
        'In rare cases where VP Fitness Studio must cancel a confirmed session due to instructor illness, emergency maintenance, extreme weather, safety concerns, or unforeseen operational issues, we will notify affected participants as soon as possible via WhatsApp or email.',
      ],
    },
    {
      id: 'cancelled-session-refunds',
      number: '5',
      title: 'Refunds for Cancelled Sessions',
      paragraphs: [
        'When a paid session is cancelled by VP Fitness Studio, affected participants will be offered a choice between:',
      ],
      bullets: [
        'Transferring the booking to the next available suitable batch slot at no additional charge; or',
        'Requesting a refund of the actual fee paid for that cancelled session (where online or advance payment was completed).',
      ],
      note: 'No additional compensation beyond the fee paid for the affected session is owed.',
    },
    {
      id: 'rescheduling',
      number: '6',
      title: 'Rescheduling Conditions',
      paragraphs: [
        `Subject to batch availability, you may request to reschedule a confirmed session to another upcoming batch date/time by contacting us at least ${placeholders.rescheduleNotice}.`,
        'Rescheduling is permitted at VP Fitness Studio’s discretion based on open capacity in the requested batch. Requests made after the notice window may be treated as a missed session (no-show).',
      ],
    },
    {
      id: 'no-show',
      number: '7',
      title: 'No-Show Policy',
      paragraphs: [
        'If a participant fails to attend a confirmed session without prior notice before the cancellation/rescheduling cutoff, the booking will be treated as a no-show.',
        'For paid sessions, no-shows are generally non-refundable and non-transferable. Late arrivals who miss a significant portion of the guided warmup may be asked to reschedule for safety reasons.',
      ],
    },
    {
      id: 'processing-timeline',
      number: '8',
      title: 'Refund Processing Timeline',
      paragraphs: [
        `Once a refund request is reviewed and approved by ${businessName}, it will be initiated within ${placeholders.refundWindow}.`,
        'Please note that after initiation, actual credit to your bank account, card statement, or UPI handle depends on your bank, card issuer, or payment gateway settlement timelines.',
      ],
    },
    {
      id: 'refund-method',
      number: '9',
      title: 'Refund Method and Payment Reversal',
      paragraphs: [
        'All approved refunds for online or digital payments will be reversed strictly to the original payment method used at the time of transaction (e.g., original UPI ID, debit/credit card, or bank account via the payment gateway).',
        'For cash payments made directly at the studio (where applicable), approved refunds will be handled as agreed with the studio management with written confirmation or receipt.',
        'Third-party bank charges, if any imposed outside our control, may not be recoverable.',
      ],
    },
    {
      id: 'refund-contact',
      number: '10',
      title: 'Contact Details for Refund Requests',
      paragraphs: [
        'To request a cancellation, reschedule, or refund review, please share your full name, phone/WhatsApp number, booked session date and batch time, and payment reference ID (if paid) with:',
      ],
      bullets: [
        `Business Name: ${businessName}`,
        `Legal Entity / Owner: ${placeholders.legalEntity}`,
        `Address: ${placeholders.streetAddress}`,
        `Email: ${placeholders.email}`,
        `Phone / WhatsApp: ${placeholders.phone}`,
      ],
    },
  ];

  return (
    <LegalPageLayout
      title="Refund and Cancellation Policy"
      eyebrow="Booking & Cancellation Terms"
      summary={`Clear conditions covering cancellations, rescheduling, no-shows, and refund eligibility for Zumba demo sessions and classes at ${businessName}.`}
      sections={sections}
    />
  );
}

