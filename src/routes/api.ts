import { Router, type Request, type Response } from 'express';
import { ADDON_CATEGORIES, ADDONS_INTRO } from '../data/addons.js';
import { ABOUT_CONTENT, TERMS_INTRO, TERMS_SECTIONS, TESTIMONIALS } from '../data/content.js';
import { MENU_CATEGORIES } from '../data/menu.js';
import { PHOTOSHOOT_HERO } from '../data/photoshoots.js';
import { requireAdminApi } from '../lib/auth.js';
import {
  getEffectiveBusinessInfo,
  getEffectiveGallery,
  getEffectivePackages,
  getEffectiveTheaters,
} from '../lib/siteConfig.js';
import { addBooking, addContact, addNewsletter, listBookings } from '../lib/store.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: getEffectiveBusinessInfo().name,
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/business', (_req: Request, res: Response) => {
  res.json(getEffectiveBusinessInfo());
});

apiRouter.get('/theaters', (_req: Request, res: Response) => {
  res.json({ theaters: getEffectiveTheaters() });
});

apiRouter.get('/theaters/:slug', (req: Request, res: Response) => {
  const theater = getEffectiveTheaters().find((t) => t.slug === req.params.slug);
  if (!theater) {
    res.status(404).json({ error: 'Theater not found.' });
    return;
  }
  res.json(theater);
});

apiRouter.get('/photoshoot-packages', (_req: Request, res: Response) => {
  res.json({
    hero: PHOTOSHOOT_HERO,
    packages: getEffectivePackages(),
    gallery: getEffectiveGallery(),
  });
});

apiRouter.get('/add-ons', (_req: Request, res: Response) => {
  res.json({
    intro: ADDONS_INTRO,
    categories: ADDON_CATEGORIES,
  });
});

apiRouter.get('/menu', (_req: Request, res: Response) => {
  res.json({
    menuPdfUrl: getEffectiveBusinessInfo().assets.menuPdfUrl,
    categories: MENU_CATEGORIES,
  });
});

apiRouter.get('/about', (_req: Request, res: Response) => {
  res.json(ABOUT_CONTENT);
});

apiRouter.get('/testimonials', (_req: Request, res: Response) => {
  res.json({ testimonials: TESTIMONIALS });
});

apiRouter.get('/terms', (_req: Request, res: Response) => {
  res.json({
    intro: TERMS_INTRO,
    sections: TERMS_SECTIONS,
  });
});

apiRouter.get('/bookings', requireAdminApi, (_req: Request, res: Response) => {
  res.json({ bookings: listBookings() });
});

apiRouter.post('/bookings', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const bookingType = body.bookingType === 'photoshoot' ? 'photoshoot' : body.bookingType === 'theater' ? 'theater' : null;
  const itemSlug = typeof body.itemSlug === 'string' ? body.itemSlug.trim() : '';
  const preferredDate = typeof body.preferredDate === 'string' ? body.preferredDate.trim() : '';
  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';

  if (!bookingType || !itemSlug || !preferredDate || !customerName || !phone || !email) {
    res.status(400).json({
      error: 'bookingType, itemSlug, preferredDate, customerName, phone, and email are required.',
    });
    return;
  }

  let itemName = '';
  let estimatedTotalInr = 0;

  if (bookingType === 'theater') {
    const theater = getEffectiveTheaters().find((t) => t.slug === itemSlug);
    if (!theater) {
      res.status(404).json({ error: 'Selected theater was not found.' });
      return;
    }
    itemName = theater.name;
    estimatedTotalInr = theater.priceInr;
  } else {
    const pkg = getEffectivePackages().find((p) => p.slug === itemSlug);
    if (!pkg) {
      res.status(404).json({ error: 'Selected photoshoot package was not found.' });
      return;
    }
    itemName = pkg.name;
    estimatedTotalInr = pkg.priceInr;
  }

  const slotType =
    body.slotType === 'combo' || body.slotType === '90mins' || body.slotType === '180mins'
      ? body.slotType
      : undefined;
  const timeSlot = typeof body.timeSlot === 'string' ? body.timeSlot.trim() : undefined;
  const guests = typeof body.guests === 'number' && Number.isFinite(body.guests) ? body.guests : undefined;
  const addons = Array.isArray(body.addons)
    ? body.addons.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];
  const occasion = typeof body.occasion === 'string' ? body.occasion.trim() : undefined;
  const notes = typeof body.notes === 'string' ? body.notes.trim() : undefined;

  const booking = addBooking({
    bookingType,
    itemSlug,
    itemName,
    slotType,
    timeSlot,
    preferredDate,
    guests,
    addons,
    customerName,
    phone,
    email,
    occasion,
    notes,
    estimatedTotalInr,
  });

  res.status(201).json({
    message: 'Booking request received. Our team will confirm availability shortly.',
    booking,
  });
});

apiRouter.post('/contact', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!name || !phone || !email || !message) {
    res.status(400).json({ error: 'name, phone, email, and message are required.' });
    return;
  }

  const contact = addContact({ name, phone, email, message });
  res.status(201).json({
    message: 'Thank you for reaching out to The Cine Haven. We will get back to you soon.',
    contact,
  });
});

apiRouter.post('/newsletter', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  const { record, alreadySubscribed } = addNewsletter(email);
  res.status(alreadySubscribed ? 200 : 201).json({
    message: alreadySubscribed
      ? 'This email is already subscribed to The Cine Haven updates.'
      : 'Subscribed to The Cine Haven offers and updates!',
    subscription: record,
  });
});
