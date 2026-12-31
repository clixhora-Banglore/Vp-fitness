import { LegalPageLayout } from '../components/LegalPageLayout';
import { getWebsiteDomain, LEGAL_BUSINESS_INFO, type LegalSection } from '../data/legalData';

export function TermsConditionsPage() {
  const domain = getWebsiteDomain();
  const { businessName, businessType, location, placeholders, effectiveDate, lastUpdated } =
    LEGAL_BUSINESS_INFO;

  const sections: LegalSection[] = [
    {
      id: 'acceptance',
      number: '1',
      title: 'Introduction and Acceptance of Terms',
      paragraphs: [
        `These Terms and Conditions (“Terms”) govern your access to and use of the website (${domain}) and services offered by ${businessName} (${businessType}), located in ${location}.`,
        `By accessing this website, submitting a demo session booking request, or attending any class conducted by ${businessName}, you agree to be bound by these Terms. These Terms are effective from ${effectiveDate} and last updated on ${lastUpdated}.`,
      ],
    },
    {
      id: 'services',
      number: '2',
      title: 'Description of Services',
      paragraphs: [
        `${businessName} provides beginner-friendly and group-based dance fitness and Zumba workout sessions, including guided warmups, Latin and Bollywood cardio routines, cool-down stretches, and optional Q&A or fitness program information.`,
        'Sessions are designed as welcoming, women-led, unisex group fitness classes intended for general wellness and stamina building.',
      ],
    },
    {
      id: 'zumba-demo-pricing',
      number: '3',
      title: 'Zumba Demo Session Details and Pricing',
      paragraphs: [
        'We offer an introductory 45-minute Zumba Demo Session advertised at ₹29 (Indian Rupees Twenty-Nine) per participant, where applicable. The demo session allows first-time visitors to experience our coaching style, pacing, and studio environment without committing to a monthly membership.',
        'Demo session pricing, duration, promotional availability, and regular monthly class fees are subject to change for future bookings without prior notice, though confirmed bookings will be honored at the fee confirmed at the time of booking.',
      ],
    },
    {
      id: 'booking-registration',
      number: '4',
      title: 'Booking and Registration Process',
      paragraphs: [
        'To request a demo spot, visitors submit their full name, WhatsApp number, optional email address, preferred date, and preferred batch time slot through the booking form on our website.',
        'Submitting the form creates a booking request and opens a pre-filled WhatsApp message (and triggers an email notification when configured). A booking is treated as confirmed only once VP Fitness Studio acknowledges and confirms your requested date and batch slot.',
        'Slots are limited per batch and are allocated on a first-confirmed basis.',
      ],
    },
    {
      id: 'payment-terms',
      number: '5',
      title: 'Payment Terms and Payment Confirmation',
      paragraphs: [
        'Currently, this website does not collect online payments. Any applicable ₹29 demo session fee is payable directly at the studio (or via an approved payment method communicated by the studio upon confirmation).',
        'If online payment functionality (such as Razorpay) is enabled in the future, payments must be completed through the authorized payment gateway to receive automated payment confirmation. All fees are displayed in Indian Rupees (INR).',
      ],
    },
    {
      id: 'customer-responsibilities',
      number: '6',
      title: 'Customer Responsibilities',
      paragraphs: ['By booking or attending a session, you agree to:'],
      bullets: [
        'Provide accurate, current contact details when submitting your booking request.',
        'Arrive on time (recommended 5–10 minutes before your batch starts) so you do not miss the guided warmup.',
        'Wear breathable workout attire and clean indoor athletic shoes with proper lateral support.',
        'Bring your own water bottle and small towel for hydration and comfort.',
        'Follow instructor guidance and modify intensity to suit your personal fitness level.',
      ],
    },
    {
      id: 'studio-rules',
      number: '7',
      title: 'Studio Rules and Participant Conduct',
      paragraphs: [
        'VP Fitness Studio maintains a safe, respectful, and judgment-free environment for every participant. Participants must treat instructors, staff, and fellow members courteously.',
        'Disruptive behavior, harassment, unauthorized recording of other participants, or entry while visibly unwell or under the influence of alcohol/substances is strictly prohibited. VP Fitness Studio reserves the right to refuse entry or remove any participant who violates studio conduct rules.',
      ],
    },
    {
      id: 'health-disclaimer',
      number: '8',
      title: 'Health and Fitness Disclaimer',
      paragraphs: [
        'Zumba and group dance fitness classes involve physical exertion, cardiovascular movement, jumping, and directional changes. Participation is entirely voluntary and at your own risk.',
        'If you have any pre-existing medical condition, injury, heart condition, respiratory issue, joint limitation, or are pregnant, you should consult a qualified physician before participating. Please inform the instructor before the class begins about any relevant discomfort or physical limitations.',
        'Our instructors provide fitness guidance only—not medical advice, diagnosis, or treatment.',
      ],
    },
    {
      id: 'schedule-changes',
      number: '9',
      title: 'Changes to Classes, Schedules, and Availability',
      paragraphs: [
        'VP Fitness Studio reserves the right to modify batch timings, assign substitute instructors, adjust class capacity, or cancel/reschedule a session due to operational needs, instructor availability, maintenance, severe weather, or unforeseen circumstances.',
        'In such cases, confirmed participants will be notified promptly via WhatsApp or email using the contact information provided at booking.',
      ],
    },
    {
      id: 'cancellation-rescheduling',
      number: '10',
      title: 'Cancellation and Rescheduling Conditions',
      paragraphs: [
        'All cancellations, rescheduling requests, no-shows, and refund eligibility rules are governed by our Refund and Cancellation Policy, available at /refund-policy.',
      ],
    },
    {
      id: 'liability',
      number: '11',
      title: 'Limitation of Liability',
      paragraphs: [
        'To the fullest extent permitted by applicable law in India, VP Fitness Studio, its owners, instructors, and staff shall not be liable for any indirect, incidental, or consequential damages, personal injuries sustained due to ignoring safety instructions or undisclosed health conditions, or loss/damage to personal belongings brought into the studio.',
        'In any event where liability is established by law, our aggregate liability for a specific paid session shall not exceed the actual fee paid by you for that session.',
      ],
    },
    {
      id: 'intellectual-property',
      number: '12',
      title: 'Intellectual Property Rights',
      paragraphs: [
        'All brand logos, website design elements, text, graphics, photographs, choreography notes, and promotional materials displayed on this website are the property of VP Fitness Studio or used with permission and are protected under applicable intellectual property laws.',
        'You may not copy, reproduce, redistribute, or use any studio content for commercial purposes without prior written permission from VP Fitness Studio.',
      ],
    },
    {
      id: 'governing-law',
      number: '13',
      title: 'Governing Law and Jurisdiction',
      paragraphs: [
        'These Terms and Conditions shall be governed by and construed in accordance with the laws of India.',
        'Any disputes arising out of or relating to these Terms, our website, or our fitness services shall be subject to the exclusive jurisdiction of the competent courts in Bengaluru, Karnataka, India.',
      ],
    },
    {
      id: 'contact-terms',
      number: '14',
      title: 'Contact Information',
      paragraphs: [
        'For any questions regarding these Terms and Conditions, please reach out to us:',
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
      title="Terms and Conditions"
      eyebrow="Terms of Service"
      summary={`Please read these Terms and Conditions carefully before booking a Zumba demo session or using services provided by ${businessName} in ${location}.`}
      sections={sections}
    />
  );
}

