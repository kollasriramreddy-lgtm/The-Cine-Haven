import type { AboutContent, TermsSection, Testimonial } from '../types/cineHaven.js';

export const ABOUT_CONTENT: AboutContent = {
  headline: 'Where privacy meets the magic of movies.',
  subheadline: 'Bringing your moments to life, one private screening at a time.',
  historyTitle: 'The Cine Haven',
  paragraphs: [
    'Cine Haven offers an exclusive private theatre and celebration experience. Guests can book our theatres to enjoy their favourite movies and shows on a grand screen, or to celebrate special occasions like birthdays, anniversaries, romantic dates, and more. With Dolby Atmos–compliant sound systems and 4K ultra-high-definition video, every moment at Cine Haven is designed to impress.',
    'At Cine Haven, we go beyond just private screenings and exceptional event setups. We bring your celebrations to life with delicious food, custom cakes, beautiful flowers, and stunning themed decorations — all tailored to your occasion. Our passionate team ensures every detail is flawlessly handled, so you can relax, celebrate, and make memories that last a lifetime.',
  ],
  valuesTitle: 'Our Values',
  valuesSubtitle: 'Every moment, made uniquely yours.',
  valuesDetail: 'From sound to service, we deliver a truly cinematic experience in every detail.',
  vision: 'We envision a world where every special moment feels like a scene straight out of a movie.',
  mission: 'We aim to make every event — from birthdays to proposals — cinematic, seamless, and truly yours.',
  highlights: [
    'Full privacy',
    'Perfect for events',
    'Premium comfort',
    'Memorable',
    'Flexible',
    'Surprise factor',
    'All-in-one venue',
    'Easy booking',
  ],
  whyTitle: 'Your special day deserves the magic of the big screen.',
  whySubtitle:
    'We’re a team of film lovers, event planners, tech geeks — all focused on making your experience seamless, joyful, and unforgettable.',
};

export const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Ishita',
    location: 'Hyderabad',
    quote: 'Best birthday surprise ever private cinema + my favorite movie = 🔥',
  },
  {
    name: 'Kavya',
    location: 'Hyderabad',
    quote: 'We surprised our friends with a private screening such a unique memory!',
  },
  {
    name: 'Saanvi',
    location: 'Hyderabad',
    quote: 'Creating joyful experiences where every detail sparks a lasting memory.',
  },
];

export const TERMS_INTRO =
  'Welcome to The Cine Haven. By using our website or booking our private theater services, you agree to these Terms & Conditions. If you do not agree with any part, please do not use our services.';

export const TERMS_SECTIONS: TermsSection[] = [
  {
    title: 'Definitions & Parties',
    points: [
      '“We”, “Our”, “Us” refers to The Cine Haven (Private Theater).',
      '“You”, “Client”, or “User” refers to any person who visits the site, books, or uses our services.',
    ],
  },
  {
    title: 'Bookings, Payment & Cancellation',
    points: [
      'All bookings must be confirmed with the required deposit or full payment as per our booking policy.',
      'Payments may be accepted via online payment (Razorpay / UPI / bank transfer — update as needed).',
    ],
  },
  {
    title: 'Governing Law & Disputes',
    points: [
      'These Terms are governed by the laws of Telangana, India. Any dispute shall be handled in the competent courts of Hyderabad / Secunderabad.',
    ],
  },
  {
    title: 'Intellectual Property',
    points: [
      'All content on our website (texts, images, logos) belongs to us and is protected by copyright.',
      'You may not copy, reproduce, or distribute content without permission.',
    ],
  },
  {
    title: 'Use of Theater & Behavior',
    points: [
      'You and your guests must follow our house rules (e.g., no smoking, etc.).',
      'Damage to theater property caused by you or your guests will be charged to you.',
    ],
  },
  {
    title: 'Liability & Disclaimer',
    points: [
      'We provide the services “as is” and do not guarantee perfect performance at all times.',
      'We are not liable for any indirect or incidental damages.',
    ],
  },
];
