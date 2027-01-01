import type { BusinessInfo, NavItem } from '../types/cineHaven.js';

export const BUSINESS_INFO: BusinessInfo = {
  name: 'The Cine Haven',
  displayName: 'THE CINE HAVEN',
  subtitle: 'Private Party Theater',
  tagline: 'Your Private Theatre, Your Celebration',
  secondaryTagline: 'Where privacy meets the magic of movies.',
  heroTitle: 'Your Private Theatre Your Celebration',
  heroSubtitle:
    'From birthdays to proposals and corporate events. Enjoy a private theater with full control of what plays.',
  // Note: Source WP site lists "+9100089839" and Menu PDF lists "+910-008-9839".
  // Verify whether country code +91 should be prepended (+91 91000 89839).
  phone: '+9100089839',
  phoneFormatted: '+910-008-9839',
  email: 'Thecinehaven@gmail.com',
  socialHandle: '@Thecinehaven',
  socialLinks: {
    facebook: '',
    instagram: '',
    twitter: '',
  },
  address: {
    full: 'THE CINE HAVEN, H NO.6-127/1/1, SY NO.6, BESIDE FAT BOY BUSINESS CLUB, POCHARAM, ANNOJIGUDA, SEC BAD.',
    lines: [
      'THE CINE HAVEN, H NO.6-127/1/1, SY NO.6,',
      'BESIDE FAT BOY BUSINESS CLUB,',
      'POCHARAM, ANNOJIGUDA, SEC BAD.',
    ],
    menuShortAddress: '138, Annojiguda, Hyderabad, Telangana 501301',
    city: 'Hyderabad / Secunderabad',
    state: 'Telangana',
    pincode: '501301',
    googleMapsUrl: 'https://maps.app.goo.gl/c2yNg9CWh8EJsv186',
    googleMapsPlaceUrl:
      'https://www.google.com/maps/place/The+Cine+Haven/@17.4371039,78.6623448,17z/data=!3m1!4b1!4m6!3m5!1s0x3bcb750002e5ab31:0x8227a5a518405912!8m2!3d17.4371039!4d78.6623448!16s%2Fg%2F11x6l5zpn0',
    coordinates: { lat: 17.4371039, lng: 78.6623448 },
    googleMapsEmbedUrl:
      'https://maps.google.com/maps?q=17.4371039,78.6623448+(The+Cine+Haven)&t=m&z=16&output=embed&iwloc=near',
  },
  assets: {
    logoLight:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/elementor/thumbs/Cine_Haven_High_Res-removebg-preview-rc4lsloj4ej8v5f9o983hdpymovohqtkvw96m4cb9c.png',
    logoAlt:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/elementor/thumbs/Cine_Haven_High_Res-removebg-preview-1-rcp6u51dqo2ltzmzuiaaimjrpmwol62s7pob7bfbpc.png',
    menuPdfUrl:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2026/02/Menu.pdf',
    heroVideoUrl:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A4986.mp4',
    aboutImageUrl:
      'https://dodgerblue-capybara-893892.hostingersite.com/wp-content/uploads/2025/09/733A5014-scaled.jpg',
  },
  brandNotes: {
    wpThemeColors: {
      primary: '#6C7272',
      secondary: '#141A1A',
      goldAccent: '#FEBF05',
      limeAccent: '#ABCE4E',
      coralAccent: '#F55D52',
      skyAccent: '#5B9ACF',
      creamAccent: '#FFECC6',
    },
    wpFonts: ['Fredoka One', 'Nunito', 'Nunito Sans', 'Poppins', 'Montserrat'],
  },
  sourceSiteUrl: 'https://dodgerblue-capybara-893892.hostingersite.com/',
};

export const PRIMARY_NAV: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Theaters', href: '/theater' },
  { label: 'Baby Photoshoot', href: '/photoshoot' },
  { label: 'Add-ons', href: '/add-ons' },
  { label: 'Menu', href: '/menu' },
  { label: 'About us', href: '/about' },
  { label: 'Contact us', href: '/contact-us' },
  { label: 'Terms & Conditions', href: '/terms-conditions' },
];
