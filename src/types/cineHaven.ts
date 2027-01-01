export interface NavItem {
  label: string;
  href: string;
}

export interface BusinessInfo {
  name: string;
  displayName: string;
  subtitle: string;
  tagline: string;
  secondaryTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  phone: string;
  phoneFormatted: string;
  email: string;
  socialHandle: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    twitter: string;
  };
  address: {
    full: string;
    lines: string[];
    menuShortAddress: string;
    city: string;
    state: string;
    pincode: string;
    googleMapsUrl?: string;
    googleMapsPlaceUrl?: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
    googleMapsEmbedUrl: string;
  };
  assets: {
    logoLight: string;
    logoAlt: string;
    menuPdfUrl: string;
    heroVideoUrl: string;
    aboutImageUrl: string;
  };
  brandNotes: {
    wpThemeColors: {
      primary: string;
      secondary: string;
      goldAccent: string;
      limeAccent: string;
      coralAccent: string;
      skyAccent: string;
      creamAccent: string;
    };
    wpFonts: string[];
  };
  sourceSiteUrl: string;
}

export interface TimeSlot {
  label: string;
  durationMinutes: 90 | 180;
  start: string;
  end: string;
}

export interface Theater {
  id: string;
  wpProductId: number;
  name: string;
  slug: string;
  priceInr: number;
  capacity: number;
  capacityLabel: string;
  menuAvailable: boolean;
  includes: string[];
  slotDurationsMinutes: Array<90 | 180>;
  slots90Mins: TimeSlot[];
  slots180Mins: TimeSlot[];
  latePointServiceIds: {
    fullCombo: number;
    mins90: number;
    mins180: number;
  };
  images: string[];
  videoUrl?: string;
  notes?: string;
}

export interface PhotoshootPackage {
  id: string;
  wpProductId?: number;
  name: string;
  slug: string;
  priceInr: number;
  durationHours: number;
  durationLabel: string;
  themesCount: string;
  familyPortraits: string;
  extraHourPriceInr: number;
  extras: string[];
  image?: string;
}

export interface AddonCategory {
  id: string;
  title: string;
  description?: string;
  items: {
    name: string;
    priceInr?: number;
  }[];
}

export interface MenuItem {
  name: string;
  priceInr?: number;
  variants?: { label: string; priceInr: number }[];
  note?: string;
}

export interface MenuCategory {
  id: string;
  title: string;
  items: MenuItem[];
}

export interface Testimonial {
  name: string;
  location: string;
  quote: string;
  rating?: number;
  relativeTime?: string;
  avatarUrl?: string;
  source?: 'google' | 'site';
}

export interface GoogleReviewsSnapshot {
  source: 'google' | 'fallback';
  rating: number;
  reviewCountLabel: string;
  reviews: Testimonial[];
  mapsUrl: string;
}

export interface TermsSection {
  title: string;
  points: string[];
}

export interface AboutContent {
  headline: string;
  subheadline: string;
  historyTitle: string;
  paragraphs: string[];
  valuesTitle: string;
  valuesSubtitle: string;
  valuesDetail: string;
  vision: string;
  mission: string;
  highlights: string[];
  whyTitle: string;
  whySubtitle: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface BookingRequest {
  id: string;
  createdAt: string;
  bookingType: 'theater' | 'photoshoot';
  itemSlug: string;
  itemName: string;
  slotType?: 'combo' | '90mins' | '180mins';
  timeSlot?: string;
  preferredDate: string;
  guests?: number;
  addons: string[];
  customerName: string;
  phone: string;
  email: string;
  occasion?: string;
  notes?: string;
  estimatedTotalInr: number;
  status: BookingStatus;
}

export interface SiteMediaConfig {
  heroImageUrl: string;
  aboutImageUrl: string;
  theaterImages: Record<string, string[]>;
  theaterVideos: Record<string, string>;
  photoshootPackageImages: Record<string, string>;
  galleryImages: string[];
  updatedAt: string;
}

export interface ContactSubmission {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email: string;
  message: string;
}

export interface NewsletterSubscription {
  id: string;
  createdAt: string;
  email: string;
}
