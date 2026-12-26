import type { MenuCategory } from '../types/cineHaven.js';

// Extracted verbatim from Menu.pdf on The Cine Haven WordPress site.
export const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'veg-starters',
    title: 'Veg – Starter',
    items: [
      {
        name: 'French Fries',
        variants: [
          { label: 'R', priceInr: 60 },
          { label: 'M', priceInr: 80 },
          { label: 'L', priceInr: 100 },
        ],
      },
      {
        name: 'Peri Peri French Fries',
        variants: [
          { label: 'R', priceInr: 70 },
          { label: 'M', priceInr: 80 },
          { label: 'L', priceInr: 100 },
        ],
      },
      { name: 'Veg Fingers', priceInr: 79 },
      { name: 'Corn Samosa', priceInr: 29 },
      { name: 'Veg Bites', priceInr: 69 },
      { name: 'Chilli Garlic Poppers', priceInr: 69 },
      { name: 'Veg Spring Rolls', priceInr: 99 },
    ],
  },
  {
    id: 'non-veg-starters',
    title: 'Non – Veg Starters',
    items: [
      { name: 'Chicken Meat Balls', priceInr: 89 },
      { name: 'Chicken Pop Corn', priceInr: 89 },
      { name: 'Chicken Nuggets', priceInr: 99 },
      { name: 'Chicken Fingers', priceInr: 99 },
      { name: 'Crispy Chicken Pop Corn', priceInr: 99 },
    ],
  },
  {
    id: 'momos',
    title: 'Momos',
    items: [
      { name: 'Paneer Momos', priceInr: 89 },
      { name: 'Schezwan Momos', priceInr: 79 },
      { name: 'Chicken Momos', priceInr: 79 },
      { name: 'Chicken Schezwan Momos', priceInr: 79 },
    ],
  },
  {
    id: 'tea-coffee',
    title: 'Tea / Coffee',
    items: [
      { name: 'Tea', priceInr: 10 },
      { name: 'Coffee', priceInr: 20 },
      { name: 'Lemon Tea', priceInr: 20 },
      { name: 'Boost', priceInr: 20 },
      { name: 'Green Tea', priceInr: 20 },
    ],
  },
  {
    id: 'ice-cream-cakes',
    title: 'Ice Cream / Ice Cream Cakes',
    items: [
      { name: 'Black Forest', note: 'Price on request' },
      { name: 'Mud Cake', note: 'Price on request' },
      { name: 'Red Velvet', note: 'Price on request' },
      { name: 'Golden Fantasy', note: 'Price on request' },
      { name: 'Chocolate Cake', note: 'Price on request' },
      { name: 'Butterscotch', note: 'Price on request' },
    ],
  },
  {
    id: 'milk-shakes',
    title: 'Milk Shakes',
    items: [
      { name: 'Strawberry', priceInr: 99 },
      { name: 'Oreo', priceInr: 99 },
      { name: 'Rasmalai', priceInr: 99 },
      { name: 'Kit Kat', priceInr: 99 },
      { name: 'Nutella', priceInr: 99 },
      { name: '5 Star', priceInr: 99 },
      { name: 'Oreo Nut', priceInr: 99 },
      { name: 'Pista', priceInr: 99 },
      { name: 'Dry Fruit', priceInr: 149 },
    ],
  },
  {
    id: 'thick-shakes',
    title: 'Thick Shakes',
    items: [
      { name: 'Dry Fruit', priceInr: 179 },
      { name: 'Oreo', priceInr: 129 },
      { name: 'Nutella', priceInr: 149 },
      { name: 'Pista', priceInr: 149 },
      { name: 'Kit Kat', priceInr: 149 },
      { name: 'Ferrero Rocher', priceInr: 180 },
    ],
  },
  {
    id: 'fruits',
    title: 'Fruits',
    items: [
      { name: 'Mosambi', priceInr: 49 },
      { name: 'Water Melon', priceInr: 49 },
      { name: 'Pine Apple', priceInr: 49 },
      { name: 'Papaya', priceInr: 49 },
    ],
  },
  {
    id: 'mocktails',
    title: 'Mocktails',
    items: [
      { name: 'Blue Berry Crush', priceInr: 59 },
      { name: 'Kiwi Crush', priceInr: 59 },
      { name: 'Mango Crush', priceInr: 59 },
      { name: 'Pista Crush', priceInr: 59 },
      { name: 'Rasmalai Crush', priceInr: 59 },
      { name: 'Strawberry Crush', priceInr: 59 },
      { name: 'Mint Syrup', priceInr: 59 },
      { name: 'Green Apple', priceInr: 59 },
      { name: 'Blue Curacao', priceInr: 59 },
    ],
  },
];
