export interface BatchMonth {
  name: string;
  short: string;
  year: number;
  monthIndex: number; // 0-indexed (11 = Dec, 0 = Jan)
  days: number;
  offsetMon: number; // Monday-first leading empty cells
  available: number[];
}

export interface TimeSlotOption {
  value: string;
  label: string;
  period: string;
}

export interface BenefitItem {
  id: string;
  title: string;
  description: string;
  icon: 'music' | 'flame' | 'users' | 'heart' | 'zap' | 'scale' | 'sparkles' | 'check';
}

export interface TestimonialItem {
  id: string;
  badge: string;
  badgeTone: 'accent' | 'mist';
  quote: string;
  author: string;
  meta: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface TrainerProfile {
  name: string;
  role: string;
  bio: string;
  image: string;
  instagramHandle: string;
  instagramUrl: string;
  highlights: string[];
}

export const STUDIO_INFO = {
  name: 'VP Fitness Studio',
  contactPerson: 'Vaishnavi Pradeep',
  tagline: 'Dance Fitness & Strength Training • ₹29 Demo Sessions',
  city: 'Bengaluru, Karnataka',
  address:
    'Vara Vasundhara Apartment, Banashankari Stage 6, Bengaluru, Karnataka – 560061, India',
  phoneDisplay: '9291430354',
  whatsappDigits: '919291430354',
  sessionDuration: '45 mins',
  price: '₹29',
  instagramHandle: '@fitnesscoach_vaishnavipradeep',
  instagramUrl: 'https://www.instagram.com/fitnesscoach_vaishnavipradeep/',
  timingsDisplay: 'Mon–Sat • 7:00 AM, 8:30 AM, 6:00 PM & 7:30 PM',
};

export const TIME_SLOTS: TimeSlotOption[] = [
  { value: '7:00 AM', label: '7:00 AM', period: 'Morning' },
  { value: '8:30 AM', label: '8:30 AM', period: 'Morning' },
  { value: '6:00 PM', label: '6:00 PM', period: 'Evening' },
  { value: '7:30 PM', label: '7:30 PM', period: 'Evening' },
];

/**
 * Generates upcoming booking months dynamically relative to today,
 * keeping Sunday closed so the studio runs Mon–Sat demo batches.
 * Uses December 2026 & January 2027 as the default reference window
 * when running in late December 2026.
 */
export function getBookingMonths(): BatchMonth[] {
  const now = new Date();
  const baseYear = now.getFullYear();
  const baseMonth = now.getMonth();
  const todayDate = now.getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const shortNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  const months: BatchMonth[] = [];

  for (let offset = 0; offset < 2; offset++) {
    const d = new Date(baseYear, baseMonth + offset, 1);
    const year = d.getFullYear();
    const monthIndex = d.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    // Monday-first offset: JS getDay() gives 0=Sun..6=Sat => (getDay() + 6) % 7
    const offsetMon = (d.getDay() + 6) % 7;

    const available: number[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      // Skip past dates in the current month
      if (offset === 0 && day < todayDate) continue;
      const dayOfWeek = new Date(year, monthIndex, day).getDay();
      // Open Mon–Sat (skip Sunday = 0)
      if (dayOfWeek !== 0) {
        available.push(day);
      }
    }

    // If current month has no remaining open days, still skip gracefully
    if (available.length > 0) {
      months.push({
        name: `${monthNames[monthIndex]} ${year}`,
        short: shortNames[monthIndex],
        year,
        monthIndex,
        days: daysInMonth,
        offsetMon,
        available,
      });
    }
  }

  return months;
}

export function formatBookingDate(month: BatchMonth, day: number): string {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const d = new Date(month.year, month.monthIndex, day);
  return `${weekdays[d.getDay()]}, ${month.short} ${day}`;
}

export const WHY_ZUMBA_ITEMS: BenefitItem[] = [
  {
    id: 'weight-management',
    title: 'Weight Management Made Fun',
    description:
      'Burn calories effortlessly through rhythmic cardio intervals that feel like a celebration, not a treadmill chore.',
    icon: 'scale',
  },
  {
    id: 'energy-stamina',
    title: 'All-Day Energy & Stamina',
    description:
      'Build cardiovascular endurance, boost your mood, and stay energized from morning meetings through evening routines.',
    icon: 'zap',
  },
  {
    id: 'full-body-fitness',
    title: 'Total-Body Fitness Benefits',
    description:
      'Tone your core, legs, and arms while improving coordination, balance, and flexibility in every 45-minute session.',
    icon: 'flame',
  },
  {
    id: 'group-workouts',
    title: 'Uplifting Group Workouts',
    description:
      'Move alongside a supportive, women-led, unisex community where accountability feels natural and judgment stays outside.',
    icon: 'users',
  },
];

export const DEMO_INCLUDES: BenefitItem[] = [
  {
    id: 'warmup',
    title: 'Guided Beginner Warmup',
    description:
      'Easy-to-follow mobility and rhythmic warmup steps designed for total beginners from minute one.',
    icon: 'music',
  },
  {
    id: 'cardio-set',
    title: 'High-Energy Latin & Bollywood Set',
    description:
      'A curated 30-minute dance cardio playlist combining global rhythms and Desi beats for a full-body sweat.',
    icon: 'flame',
  },
  {
    id: 'coaching',
    title: 'Small-Batch Personal Support',
    description:
      'Clear visual cues and pace options throughout the class so you move comfortably without any choreography stress.',
    icon: 'users',
  },
  {
    id: 'cooldown',
    title: 'Cool-Down, Stretch & Q&A',
    description:
      'Guided recovery stretches plus a zero-pressure chat with Vaishnavi about batches, strength training, and nutrition.',
    icon: 'check',
  },
];

export const TRAINER_PROFILE: TrainerProfile = {
  name: 'Vaishnavi Pradeep',
  role: 'Certified Zumba Instructor',
  bio: 'I got fit with Dance Fitness + Strength Training—and now I help you build strength, consistency, and better daily nutrition with fewer cravings. Whether it’s your first class or you’re getting back into a routine, our ₹29 demo is a welcoming, judgment-free floor where every rhythm feels effortless.',
  image: '/images/trainer-vaishnavi.png',
  instagramHandle: '@fitnesscoach_vaishnavipradeep',
  instagramUrl: 'https://www.instagram.com/fitnesscoach_vaishnavipradeep/',
  highlights: [
    'Certified Zumba & Dance Fitness Coach',
    'Strength Training & Habit Guidance',
    '500+ Active & Past Dancers Trained',
  ],
};

export const GALLERY_ITEMS = [
  {
    id: 'beginner',
    label: 'Beginner Friendly',
    alt: 'Three dancers moving in sync under soft studio lights at VP Fitness Studio',
    image: '/images/floor-vibe-beginner.jpg',
    objectPosition: 'object-[center_20%]',
    span: 'wide' as const,
  },
  {
    id: 'cardio',
    label: 'Full-Body Burn',
    alt: 'Energetic group dance workout under vibrant orange and cyan lighting',
    image: '/images/floor-vibe-cardio.jpg',
    objectPosition: 'object-center',
    span: 'stack' as const,
  },
  {
    id: 'community',
    label: 'Judgment-Free Zone',
    alt: 'Happy group of dancers striking a coordinated pose in a bright sunlit studio',
    image: '/images/floor-vibe-community.jpg',
    objectPosition: 'object-[center_25%]',
    span: 'stack' as const,
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'priya',
    badge: 'Lost 4 kg in 6 Weeks',
    badgeTone: 'accent',
    quote:
      'I joined the ₹29 demo with zero dance experience. Vaishnavi’s energy makes every session fly by—I actually look forward to waking up for the morning batch now.',
    author: 'Priya S.',
    meta: 'Morning Batch Member',
  },
  {
    id: 'ananya',
    badge: 'Consistent 4+ Months',
    badgeTone: 'mist',
    quote:
      'I used to quit gyms in two weeks. Dancing together with 20+ other women kept me accountable with zero judgment.',
    author: 'Ananya R.',
    meta: 'Studio Community Member',
  },
  {
    id: 'meera',
    badge: 'Better Stamina & Mood',
    badgeTone: 'accent',
    quote:
      'The mix of dance fitness and strength training boosted my energy all day and helped my cravings. Best ₹29 trial I’ve ever booked.',
    author: 'Meera K.',
    meta: 'Evening Batch Member',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'unisex',
    question: 'Is this class only for women or unisex?',
    answer:
      'It is unisex and open to everyone, with a predominantly women-led, safe, and welcoming community.',
  },
  {
    id: 'beginner',
    question: 'I have zero dance experience. Can I still join?',
    answer:
      'Yes! Zumba is designed for all fitness and coordination levels. Follow along at your own pace—there are no choreography tests and zero pressure to be perfect.',
  },
  {
    id: 'duration',
    question: 'How long is the ₹29 demo session?',
    answer:
      'Each demo session runs for 45 minutes, including a guided warmup, full-energy Latin & Bollywood dance cardio set, and a refreshing cool-down stretch.',
  },
  {
    id: 'included',
    question: 'What is included in the ₹29 demo?',
    answer:
      'Your ₹29 pass covers full entry to the guided 45-minute Zumba demo batch, music-driven cardio coaching, cool-down stretches, and a brief post-session Q&A with Vaishnavi.',
  },
  {
    id: 'payment',
    question: 'Do I need to pay online right now?',
    answer:
      'No! There is no online payment gateway on this page. Simply submit your booking details to send your request via WhatsApp and email—you can pay the ₹29 demo fee directly when you arrive at the studio.',
  },
  {
    id: 'bring',
    question: 'What should I wear and bring to the session?',
    answer:
      'Wear breathable workout clothes and comfortable indoor sneakers with good lateral support. Bring a water bottle and a small sweat towel.',
  },
  {
    id: 'obligation',
    question: 'Do I have to sign up for a monthly plan after the demo?',
    answer:
      'Not at all. The ₹29 demo is a zero-obligation trial so you can experience the music, instructor, and studio vibe before deciding anything.',
  },
];

export const NAV_LINKS = [
  { label: 'Preview', href: '#vsl-demo' },
  { label: 'Why Zumba', href: '#why-zumba' },
  { label: '₹29 Demo', href: '#demo-details' },
  { label: 'About', href: '#about' },
  { label: 'Trainers', href: '#trainers' },
  { label: 'FAQs', href: '#faqs' },
];

