import { Router, type Request, type Response } from 'express';
import { ADDON_CATEGORIES, ADDONS_INTRO } from '../data/addons.js';
import { ABOUT_CONTENT, TERMS_INTRO, TERMS_SECTIONS, TESTIMONIALS } from '../data/content.js';
import { MENU_CATEGORIES } from '../data/menu.js';
import { PHOTOSHOOT_HERO } from '../data/photoshoots.js';
import { getUserSession } from '../lib/auth.js';
import { getGoogleReviewsSnapshot } from '../lib/googleReviews.js';
import {
  getEffectiveBusinessInfo,
  getEffectiveGallery,
  getEffectivePackages,
  getEffectiveTheaters,
} from '../lib/siteConfig.js';
import { addBooking, addContact, addNewsletter, getBookedRangesForItemDate } from '../lib/store.js';
import { isTursoConfigured } from '../lib/turso.js';

export const apiRouter = Router();

apiRouter.get('/health', async (_req: Request, res: Response) => {
  const business = await getEffectiveBusinessInfo();
  res.json({
    status: 'ok',
    app: 'user',
    storage: isTursoConfigured() ? 'turso' : 'local',
    service: business.name,
    timestamp: new Date().toISOString(),
  });
});

// Public availability endpoint (zero PII — only booked time ranges for a theatre/package & date)
apiRouter.get('/availability', async (req: Request, res: Response) => {
  const itemSlug = typeof req.query.itemSlug === 'string' ? req.query.itemSlug.trim() : '';
  const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
  if (!itemSlug || !date) {
    res.json({ itemSlug, date, bookedRanges: [] });
    return;
  }
  try {
    const bookedRanges = await getBookedRangesForItemDate(itemSlug, date);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ itemSlug, date, bookedRanges });
  } catch (err) {
    console.error('[Availability Error]', err);
    res.status(500).json({ error: 'Unable to load availability.' });
  }
});

apiRouter.get('/business', async (_req: Request, res: Response) => {
  res.json(await getEffectiveBusinessInfo());
});

apiRouter.get('/theaters', async (_req: Request, res: Response) => {
  res.json({ theaters: await getEffectiveTheaters() });
});

apiRouter.get('/theaters/:slug', async (req: Request, res: Response) => {
  const theater = (await getEffectiveTheaters()).find((t) => t.slug === req.params.slug);
  if (!theater) {
    res.status(404).json({ error: 'Theater not found.' });
    return;
  }
  res.json(theater);
});

apiRouter.get('/photoshoot-packages', async (_req: Request, res: Response) => {
  const [packages, gallery] = await Promise.all([getEffectivePackages(), getEffectiveGallery()]);
  res.json({
    hero: PHOTOSHOOT_HERO,
    packages,
    gallery,
  });
});

apiRouter.get('/add-ons', (_req: Request, res: Response) => {
  res.json({
    intro: ADDONS_INTRO,
    categories: ADDON_CATEGORIES,
  });
});

apiRouter.get('/menu', async (_req: Request, res: Response) => {
  const business = await getEffectiveBusinessInfo();
  res.json({
    menuPdfUrl: business.assets.menuPdfUrl,
    categories: MENU_CATEGORIES,
  });
});

apiRouter.get('/about', (_req: Request, res: Response) => {
  res.json(ABOUT_CONTENT);
});

apiRouter.get('/testimonials', async (_req: Request, res: Response) => {
  const snapshot = await getGoogleReviewsSnapshot();
  res.json({ ...snapshot, testimonials: snapshot.reviews });
});

apiRouter.get('/terms', (_req: Request, res: Response) => {
  res.json({
    intro: TERMS_INTRO,
    sections: TERMS_SECTIONS,
  });
});

apiRouter.post('/bookings', async (req: Request, res: Response) => {
  const sessionUser = getUserSession(req);
  if (!sessionUser) {
    res.status(401).json({
      error: 'Please sign in with Google to book a theatre.',
      loginUrl: '/login?next=/book',
    });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const bookingType =
    body.bookingType === 'photoshoot' ? 'photoshoot' : body.bookingType === 'theater' ? 'theater' : null;
  const itemSlug = typeof body.itemSlug === 'string' ? body.itemSlug.trim() : '';
  const preferredDate = typeof body.preferredDate === 'string' ? body.preferredDate.trim() : '';
  const customerName =
    (typeof body.customerName === 'string' && body.customerName.trim()) || sessionUser.name;
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const email = sessionUser.email;

  if (!bookingType || !itemSlug || !preferredDate || !customerName || !phone || !email) {
    res.status(400).json({
      error: 'bookingType, itemSlug, preferredDate, customerName, phone, and email are required.',
    });
    return;
  }

  let itemName = '';
  let estimatedTotalInr = 0;

  if (bookingType === 'theater') {
    const theater = (await getEffectiveTheaters()).find((t) => t.slug === itemSlug);
    if (!theater) {
      res.status(404).json({ error: 'Selected theater was not found.' });
      return;
    }
    itemName = theater.name;
    estimatedTotalInr = theater.priceInr;
  } else {
    const pkg = (await getEffectivePackages()).find((p) => p.slug === itemSlug);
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

  try {
    const booking = await addBooking({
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
      message: 'Booking confirmed! Your time slot has been reserved.',
      booking,
    });
  } catch (err) {
    const statusCode = (err as { statusCode?: number })?.statusCode;
    res.status(statusCode === 409 ? 409 : 502).json({
      error: err instanceof Error ? err.message : 'Unable to save booking.',
    });
  }
});

apiRouter.post('/contact', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!name || !phone || !email || !message) {
    res.status(400).json({ error: 'name, phone, email, and message are required.' });
    return;
  }

  try {
    const contact = await addContact({ name, phone, email, message });
    res.status(201).json({
      message: 'Thank you for reaching out to The Cine Haven. We will get back to you soon.',
      contact,
    });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Unable to send message.' });
  }
});

apiRouter.post('/newsletter', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  try {
    const { record, alreadySubscribed } = await addNewsletter(email);
    res.status(alreadySubscribed ? 200 : 201).json({
      message: alreadySubscribed
        ? 'This email is already subscribed to The Cine Haven updates.'
        : 'Subscribed to The Cine Haven offers and updates!',
      subscription: record,
    });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'Unable to subscribe.' });
  }
});
