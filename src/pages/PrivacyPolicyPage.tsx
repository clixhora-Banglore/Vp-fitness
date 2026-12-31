import { LegalPageLayout } from '../components/LegalPageLayout';
import { getWebsiteDomain, LEGAL_BUSINESS_INFO, type LegalSection } from '../data/legalData';

export function PrivacyPolicyPage() {
  const domain = getWebsiteDomain();
  const { businessName, businessType, location, placeholders, effectiveDate, lastUpdated } =
    LEGAL_BUSINESS_INFO;

  const sections: LegalSection[] = [
    {
      id: 'introduction',
      number: '1',
      title: 'Introduction and Purpose',
      paragraphs: [
        `Welcome to ${businessName} (${businessType}, located in ${location}). This Privacy Policy explains how we collect, use, store, protect, and disclose personal information when you visit our website (${domain}), submit a Zumba demo session booking request, or communicate with us via WhatsApp or email.`,
        `By accessing this website or submitting your details through our booking form, you acknowledge that you have read and understood this Privacy Policy. This policy is effective from ${effectiveDate} and was last updated on ${lastUpdated}.`,
      ],
    },
    {
      id: 'information-collected',
      number: '2',
      title: 'Information We Collect',
      paragraphs: [
        'We collect personal information that you voluntarily provide when requesting a demo class booking or contacting our studio. Depending on how you interact with our website, this may include:',
      ],
      bullets: [
        'Full name.',
        'Phone / WhatsApp number.',
        'Email address (optional during demo booking, used to send booking confirmation emails if provided).',
        'Booking details, including preferred demo session date and preferred batch time slot.',
        'Any messages or inquiries you voluntarily send to us over WhatsApp, email, or social media.',
        'Basic technical data automatically processed by web hosting servers (such as browser type, device category, IP address, and page request timestamps) to maintain site reliability and security.',
      ],
    },
    {
      id: 'how-we-use-info',
      number: '3',
      title: 'How Customer Information Is Used',
      paragraphs: ['We use the information collected for legitimate business purposes, including:'],
      bullets: [
        'Processing, scheduling, and responding to your Zumba demo session booking requests.',
        'Confirming batch availability, studio timings, location instructions, or schedule updates.',
        'Sending booking notifications to our studio team and confirmation messages to customers.',
        'Responding to questions, feedback, rescheduling requests, or support inquiries.',
        'Improving website performance, usability, and customer experience.',
        'Complying with applicable Indian laws, tax/accounting rules, or regulatory obligations.',
      ],
    },
    {
      id: 'whatsapp-email',
      number: '4',
      title: 'WhatsApp Communication and Email Notifications',
      paragraphs: [
        'When you submit the booking form on our website, our site generates a pre-filled WhatsApp Click-to-Chat message containing your name, WhatsApp number, optional email, preferred date, and preferred time slot. Opening and sending that message connects you directly with our studio on WhatsApp.',
        'If you submit the form, we also use transactional email delivery to send booking request alerts to our studio administrator and, where you have entered an email address, a booking request confirmation email to you.',
        'By contacting us on WhatsApp or submitting your contact details, you consent to receiving session-related replies regarding your booking. You may ask us to stop sending non-essential messages at any time by replying to our email or WhatsApp contact listed below.',
      ],
    },
    {
      id: 'data-storage-security',
      number: '5',
      title: 'Data Storage and Security',
      paragraphs: [
        'We take reasonable administrative and technical measures to protect personal information submitted through our website against unauthorized access, alteration, disclosure, or accidental loss.',
        'Our email notification integration operates via a server-side endpoint so that API credentials are not exposed in frontend browser code. Website traffic is served over HTTPS encryption in production.',
        'Please note that no method of electronic transmission or storage over the internet is completely immune from risk. While we strive to safeguard your data, we cannot guarantee absolute security.',
      ],
    },
    {
      id: 'third-party-services',
      number: '6',
      title: 'Third-Party Services and Integrations',
      paragraphs: [
        'Our website integrates with or links to trusted third-party platforms solely to deliver our services:',
      ],
      bullets: [
        'WhatsApp (Meta Platforms): For direct customer-initiated Click-to-Chat booking communication and support.',
        'Resend: Transactional email API service used to deliver booking notifications and confirmation emails.',
        'Instagram: External social profile links where visitors may view studio updates.',
        'Web Hosting / Cloud Infrastructure Provider (e.g., Vercel): For serving website files and running serverless API endpoints.',
        'Payment Gateways (if enabled in the future): At present, this website does not process online payments. If online payments via Razorpay or another authorized provider are enabled in the future, payment data will be processed directly on the payment gateway’s PCI-DSS compliant servers and governed by their privacy policy.',
      ],
    },
    {
      id: 'information-sharing',
      number: '7',
      title: 'Information Sharing and Disclosure',
      paragraphs: [
        'We do not sell, rent, or trade your personal information to third-party marketers.',
        'We may share limited personal information only:',
      ],
      bullets: [
        'With service providers listed above solely to facilitate booking communications and website operations.',
        'With instructors or staff members of VP Fitness Studio who need booking details to conduct scheduled classes.',
        'When required by applicable Indian law, court order, legal process, or government authority.',
        'To protect the rights, safety, or property of VP Fitness Studio, our participants, or the public.',
      ],
    },
    {
      id: 'cookies-analytics',
      number: '8',
      title: 'Cookies and Website Analytics',
      paragraphs: [
        'At the time of publishing, this website does not deploy invasive third-party advertising trackers or login/session cookies. Essential technical storage or hosting logs may be used by the web host to ensure site availability and performance.',
        'If privacy-friendly analytics or advertising cookies are added in the future (for example, to measure booking conversions or site traffic), this Privacy Policy will be updated to explain what data is collected and how you can manage preferences in your browser.',
      ],
    },
    {
      id: 'customer-rights',
      number: '9',
      title: 'Customer Rights and Data Deletion Requests',
      paragraphs: [
        'You have the right to request access to, correction of, or deletion of the personal information you have provided to VP Fitness Studio, subject to applicable legal or record-keeping obligations.',
      ],
      bullets: [
        'Access & Correction: Request a copy of the contact details we hold for you or ask us to update inaccurate details.',
        'Deletion: Request removal of your personal information from our email/communication records when no longer required for an active booking or legal purpose.',
        'Withdraw Consent: Opt out of future promotional or follow-up messages at any time.',
      ],
      note: `To submit a privacy or data deletion request, please email ${placeholders.email} or contact us via ${placeholders.phone} with your full name and booking date so we can verify and process your request.`,
    },
    {
      id: 'contact-privacy',
      number: '10',
      title: 'Contact Information for Privacy Queries',
      paragraphs: [
        'For any questions, concerns, or requests regarding this Privacy Policy or how your personal information is handled, please contact:',
      ],
      bullets: [
        `Business Name: ${businessName}`,
        `Legal Entity / Owner: ${placeholders.legalEntity}`,
        `Privacy / Grievance Contact: ${placeholders.grievanceOfficer}`,
        `Address: ${placeholders.streetAddress}`,
        `Email: ${placeholders.email}`,
        `Phone / WhatsApp: ${placeholders.phone}`,
      ],
    },
    {
      id: 'policy-updates',
      number: '11',
      title: 'Policy Updates',
      paragraphs: [
        'VP Fitness Studio may update this Privacy Policy periodically to reflect changes in our services, communication tools, payment methods, or applicable legal requirements in India. Any revised version will be posted on this page with an updated “Last Updated” date.',
        'Continued use of our website or submission of booking requests after an update constitutes acknowledgment of the revised Privacy Policy.',
      ],
    },
  ];

  return (
    <LegalPageLayout
      title="Privacy Policy"
      eyebrow="Legal & Data Protection"
      summary={`This Privacy Policy outlines how ${businessName} collects, uses, stores, and protects your personal information when you visit our website and request Zumba demo sessions.`}
      sections={sections}
    />
  );
}

