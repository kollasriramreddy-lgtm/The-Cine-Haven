import type { Theater } from '../types/cineHaven.js';

export const THEATERS: Theater[] = [
  {
    id: 'mini-theatre',
    wpProductId: 5415,
    name: 'Mini Theatre',
    slug: 'mini-theatre',
    priceInr: 2249,
    capacity: 4,
    capacityLabel: '4 People',
    menuAvailable: true,
    includes: ['Cake', 'Fog Entry', 'Neon Lights', 'Name Board', 'Decoration'],
    slotDurationsMinutes: [90, 180],
    slots90Mins: [
      { label: '11:00 AM – 12:30 PM', durationMinutes: 90, start: '11:00', end: '12:30' },
      { label: '11:30 PM – 01:00 AM', durationMinutes: 90, start: '23:30', end: '01:00' },
    ],
    slots180Mins: [
      { label: '01:00 PM – 04:00 PM', durationMinutes: 180, start: '13:00', end: '16:00' },
      { label: '04:30 PM – 07:30 PM', durationMinutes: 180, start: '16:30', end: '19:30' },
      { label: '08:00 PM – 11:00 PM', durationMinutes: 180, start: '20:00', end: '23:00' },
    ],
    latePointServiceIds: {
      fullCombo: 10,
      mins90: 4,
      mins180: 7,
    },
    images: [
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A5006-scaled.jpg',
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A5004-scaled.jpg',
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A4995-scaled.jpg',
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A5009-scaled.jpg',
    ],
  },
  {
    id: 'classic-theatre',
    wpProductId: 5425,
    name: 'Classic Theatre',
    slug: 'classic-theatre',
    priceInr: 2899,
    capacity: 4,
    capacityLabel: '4 People',
    menuAvailable: true,
    includes: ['Cake', 'Fog Entry', 'Neon Lights', 'Name Board', 'Decoration'],
    slotDurationsMinutes: [90, 180],
    slots90Mins: [
      { label: '10:30 AM – 12:00 PM', durationMinutes: 90, start: '10:30', end: '12:00' },
      { label: '04:00 PM – 05:30 PM', durationMinutes: 90, start: '16:00', end: '17:30' },
    ],
    slots180Mins: [
      { label: '12:30 PM – 03:30 PM', durationMinutes: 180, start: '12:30', end: '15:30' },
      { label: '06:00 PM – 09:00 PM', durationMinutes: 180, start: '18:00', end: '21:00' },
      { label: '09:00 PM – 12:30 AM', durationMinutes: 180, start: '21:00', end: '00:30' },
    ],
    latePointServiceIds: {
      fullCombo: 9,
      mins90: 1,
      mins180: 6,
    },
    images: [
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A4992-scaled.jpg',
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A4995-scaled.jpg',
    ],
    notes:
      'Theater page lists late slot 21:00 - 00:30 while WooCommerce product lists 9:30 PM - 12:30 AM. Confirm exact timing.',
  },
  {
    id: 'luxe-theatre',
    wpProductId: 5427,
    name: 'Luxe Theatre',
    slug: 'luxe-theatre',
    priceInr: 3499,
    capacity: 4,
    capacityLabel: '4 People',
    menuAvailable: true,
    includes: ['Cake', 'Fog Entry', 'Neon Lights', 'Name Board', 'Decoration'],
    slotDurationsMinutes: [90, 180],
    slots90Mins: [
      { label: '10:00 AM – 11:30 AM', durationMinutes: 90, start: '10:00', end: '11:30' },
      { label: '11:45 AM – 01:15 PM', durationMinutes: 90, start: '11:45', end: '13:15' },
    ],
    slots180Mins: [
      { label: '02:00 PM – 05:00 PM', durationMinutes: 180, start: '14:00', end: '17:00' },
      { label: '06:00 PM – 09:00 PM', durationMinutes: 180, start: '18:00', end: '21:00' },
      { label: '10:00 PM – 01:00 AM', durationMinutes: 180, start: '22:00', end: '01:00' },
    ],
    latePointServiceIds: {
      fullCombo: 11,
      mins90: 5,
      mins180: 8,
    },
    images: [
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A5015-scaled.jpg',
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A5009-scaled.jpg',
    ],
  },
];
