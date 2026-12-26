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
    googleMapsEmbedUrl:
      'https://maps.google.com/maps?q=THE%20CINE%20HAVEN%2C%20H%20NO.6-127%2F1%2F1%2C%20SY%20NO.6%2C%20BESIDE%20FAT%20BOY%20BUSINESS%20CLUB%2C%20POCHARAM%2C%20ANNOJIGUDA%2CSEC%C2%A0BAD%C2%A0.&t=m&z=14&output=embed&iwloc=near',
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
