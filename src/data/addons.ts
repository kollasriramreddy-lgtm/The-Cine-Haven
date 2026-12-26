import type { AddonCategory } from '../types/cineHaven.js';

export const ADDONS_INTRO =
  'Enhance your private theater experience with special add-ons designed to make your celebration extra memorable.';

// Individual add-on prices on the live WordPress site are still placeholders ("₹ Price Here").
export const ADDON_CATEGORIES: AddonCategory[] = [
  {
    id: 'food-and-beverages',
    title: 'Food & Beverages',
    items: [
      { name: 'Custom cake (flavor & design of your choice)' },
      { name: 'Snacks combo (popcorn, fries, nuggets, etc.)' },
      { name: 'Soft drinks & mocktails' },
      { name: 'Premium platter options' },
    ],
  },
  {
    id: 'experience-boosters',
    title: 'Experience Boosters',
    items: [
      { name: 'Fog entry or cold pyro effect' },
      { name: 'Neon light board with your name or message' },
      { name: 'Special music or movie playlist' },
      { name: 'Personalized surprise setup' },
      { name: 'Personalized Movie Trailer (custom video message played on the big screen before your movie starts)' },
    ],
  },
  {
    id: 'decor-and-ambience',
    title: 'Decor & Ambience',
    items: [
      { name: 'Candlelight setup' },
      { name: 'Fairy lights & LED decor' },
      { name: 'Themed balloons & backdrops' },
      { name: 'Rose petals & customized name boards' },
    ],
  },
  {
    id: 'memories',
    title: 'Memories',
    items: [
      { name: 'Photography / videography add-on' },
      { name: 'Instant photo printing' },
      { name: 'Short reel shoot package' },
    ],
  },
];
