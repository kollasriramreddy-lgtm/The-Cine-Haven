import type { PhotoshootPackage } from '../types/cineHaven.js';

export const PHOTOSHOOT_HERO = {
  title: 'Capture Your Moments, Create Your Story',
  subtitle:
    'Premium photoshoots with custom themes, family portraits & newborn sessions beautifully crafted for your special moments.',
};

export const PHOTOSHOOT_PACKAGES: PhotoshootPackage[] = [
  {
    id: 'package-1',
    wpProductId: 5554,
    name: 'Package 1',
    slug: 'package-1',
    priceInr: 4999,
    durationHours: 3,
    durationLabel: '3 Hours Photoshoot',
    themesCount: '4 Themes',
    familyPortraits: '10 Family Portraits',
    extraHourPriceInr: 1000,
    extras: [],
    image:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/11/DSC_6626-scaled-e1764170500131.jpg',
  },
  {
    id: 'package-2',
    wpProductId: 5555,
    name: 'Package 2',
    slug: 'package-2',
    priceInr: 5999,
    durationHours: 4,
    durationLabel: '4 Hours Photoshoot',
    themesCount: '6 Themes',
    familyPortraits: '10 Family Portraits',
    extraHourPriceInr: 1000,
    extras: ['1 Premium Frame'],
    image:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/11/DSC_3232-scaled.jpg',
  },
  {
    id: 'package-3',
    wpProductId: 5556,
    name: 'Package 3',
    slug: 'package-3',
    priceInr: 6999,
    durationHours: 5,
    durationLabel: '5 Hours Photoshoot',
    themesCount: '9 Themes',
    familyPortraits: '10+ Family Portraits',
    extraHourPriceInr: 1000,
    extras: ['Light Frames'],
    image:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/11/DSC_3234-scaled.jpg',
  },
  {
    id: 'newborn-baby',
    wpProductId: 5557,
    name: 'Newborn Baby',
    slug: 'newborn-baby',
    priceInr: 7999,
    durationHours: 4,
    durationLabel: '4 Hours Newborn Session',
    themesCount: '8 Themes',
    familyPortraits: '10 Family Portraits',
    extraHourPriceInr: 1000,
    extras: ['1 Photo Frame'],
    image:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/11/DSC_3809-1-scaled.jpg',
  },
  {
    id: 'maternity',
    name: 'Maternity',
    slug: 'maternity',
    priceInr: 7999,
    durationHours: 4,
    durationLabel: '4 Hours Session',
    themesCount: '8 Themes',
    familyPortraits: '10 Family Portraits',
    extraHourPriceInr: 1000,
    extras: ['1 Photo Frame'],
    image:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/11/DSC_3279-1-scaled-e1763530663208-1024x986.jpg',
  },
];

export const PHOTOSHOOT_GALLERY_URLS: string[] = [
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC01005-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC01006-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC00932-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC00696-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC00692-2-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC00705-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC00520-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC00593-2-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/DSC00625-2-scaled.jpg',
  'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/12/733A5346-scaled.jpeg',
];
