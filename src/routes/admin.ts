import { Router, type Request, type Response } from 'express';
import { PHOTOSHOOT_PACKAGES } from '../data/photoshoots.js';
import { THEATERS } from '../data/theaters.js';
import {
  clearAdminSessionCookie,
  getAdminSession,
  requireAdminApi,
  requireAdminPage,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from '../lib/auth.js';
import {
  deleteUploadedFileIfUnused,
  getMediaConfig,
  isValidImageUrl,
  saveMediaConfig,
  saveUploadedDataUrl,
} from '../lib/siteConfig.js';
import {
  deleteBooking,
  deleteContact,
  deleteNewsletter,
  listBookings,
  listContacts,
  listNewsletter,
  updateBookingStatus,
} from '../lib/store.js';
import type { BookingStatus } from '../types/cineHaven.js';

export const adminPagesRouter = Router();
export const adminApiRouter = Router();

const VALID_STATUSES: BookingStatus[] = ['pending', 'confirmed', 'completed', 'cancelled'];

/* --------------------------------------------------------------------------
   Admin Pages
   -------------------------------------------------------------------------- */

adminPagesRouter.get('/login', (req: Request, res: Response) => {
  if (getAdminSession(req)) {
    res.redirect('/admin');
    return;
  }
  res.render('admin/login', {
    pageTitle: 'Admin Login — The Cine Haven',
    currentPath: '/admin/login',
    error: null,
  });
});

adminPagesRouter.post('/login', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!verifyAdminCredentials(username, password)) {
    res.status(401).render('admin/login', {
      pageTitle: 'Admin Login — The Cine Haven',
      currentPath: '/admin/login',
      error: 'Invalid username or password.',
    });
    return;
  }

  setAdminSessionCookie(res, username.trim());
  res.redirect('/admin');
});

adminPagesRouter.post('/logout', (_req: Request, res: Response) => {
  clearAdminSessionCookie(res);
  res.redirect('/admin/login');
});

adminPagesRouter.get('/', requireAdminPage, (_req: Request, res: Response) => {
  const bookings = listBookings();
  const contacts = listContacts();
  const newsletter = listNewsletter();
  const media = getMediaConfig();

  res.render('admin/dashboard', {
    pageTitle: 'Admin Dashboard — The Cine Haven',
    currentPath: '/admin',
    bookings,
    contacts,
    newsletter,
    media,
    theaters: THEATERS,
    packages: PHOTOSHOOT_PACKAGES,
  });
});

/* --------------------------------------------------------------------------
   Admin API (protected)
   -------------------------------------------------------------------------- */

adminApiRouter.use(requireAdminApi);

// Dashboard snapshot
adminApiRouter.get('/overview', (_req: Request, res: Response) => {
  res.json({
    bookings: listBookings(),
    contacts: listContacts(),
    newsletter: listNewsletter(),
    media: getMediaConfig(),
  });
});

// Upload an image file (JSON { dataUrl }) into public/uploads/
adminApiRouter.post('/upload', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
  if (!dataUrl) {
    res.status(400).json({ error: 'dataUrl is required.' });
    return;
  }
  try {
    const saved = saveUploadedDataUrl(dataUrl);
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
  }
});

// Bookings
adminApiRouter.get('/bookings', (_req: Request, res: Response) => {
  res.json({ bookings: listBookings() });
});

adminApiRouter.patch('/bookings/:id', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const status = typeof body.status === 'string' ? (body.status as BookingStatus) : null;
  if (!status || !VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid booking status.' });
    return;
  }
  const updated = updateBookingStatus(id, status);
  if (!updated) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  res.json({ booking: updated });
});

adminApiRouter.delete('/bookings/:id', (req: Request, res: Response) => {
  const deleted = deleteBooking(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  res.json({ ok: true });
});

// Messages & Newsletter
adminApiRouter.delete('/contacts/:id', (req: Request, res: Response) => {
  const deleted = deleteContact(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  res.json({ ok: true });
});

adminApiRouter.delete('/newsletter/:id', (req: Request, res: Response) => {
  const deleted = deleteNewsletter(String(req.params.id));
  if (!deleted) {
    res.status(404).json({ error: 'Subscriber not found.' });
    return;
  }
  res.json({ ok: true });
});

// Site Media (preview pictures + gallery)
adminApiRouter.get('/media', (_req: Request, res: Response) => {
  res.json({ media: getMediaConfig() });
});

adminApiRouter.put('/media/preview', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const target = typeof body.target === 'string' ? body.target : '';
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';

  if (!isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Please provide a valid http(s) or /uploads/ image URL.' });
    return;
  }

  const config = getMediaConfig();
  let previousUrl = '';

  if (target === 'hero') {
    previousUrl = config.heroImageUrl;
    config.heroImageUrl = imageUrl;
  } else if (target === 'about') {
    previousUrl = config.aboutImageUrl;
    config.aboutImageUrl = imageUrl;
  } else if (target.startsWith('package:')) {
    const slug = target.slice('package:'.length);
    const exists = PHOTOSHOOT_PACKAGES.some((p) => p.slug === slug);
    if (!exists) {
      res.status(404).json({ error: 'Photoshoot package not found.' });
      return;
    }
    previousUrl = config.photoshootPackageImages[slug] || '';
    config.photoshootPackageImages[slug] = imageUrl;
  } else {
    res.status(400).json({ error: 'Invalid preview target.' });
    return;
  }

  const saved = saveMediaConfig(config);
  if (previousUrl && previousUrl !== imageUrl) {
    deleteUploadedFileIfUnused(previousUrl, saved);
  }
  res.json({ media: saved });
});

// Theater images: add, delete, or set as primary preview
adminApiRouter.post('/media/theater/:slug', (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  if (!THEATERS.some((t) => t.slug === slug)) {
    res.status(404).json({ error: 'Theater not found.' });
    return;
  }
  const body = (req.body ?? {}) as Record<string, unknown>;
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  const makePrimary = body.makePrimary === true;

  if (!isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Please provide a valid http(s) or /uploads/ image URL.' });
    return;
  }

  const config = getMediaConfig();
  const list = Array.isArray(config.theaterImages[slug]) ? [...config.theaterImages[slug]] : [];
  if (!list.includes(imageUrl)) {
    if (makePrimary) {
      list.unshift(imageUrl);
    } else {
      list.push(imageUrl);
    }
  } else if (makePrimary) {
    const idx = list.indexOf(imageUrl);
    list.splice(idx, 1);
    list.unshift(imageUrl);
  }
  config.theaterImages[slug] = list;
  const saved = saveMediaConfig(config);
  res.status(201).json({ media: saved, images: list });
});

adminApiRouter.put('/media/theater/:slug/primary', (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';

  const config = getMediaConfig();
  const list = config.theaterImages[slug];
  if (!list) {
    res.status(404).json({ error: 'Theater not found.' });
    return;
  }
  const idx = list.indexOf(imageUrl);
  if (idx === -1) {
    res.status(404).json({ error: 'Image not found in this theater.' });
    return;
  }
  list.splice(idx, 1);
  list.unshift(imageUrl);
  config.theaterImages[slug] = list;
  const saved = saveMediaConfig(config);
  res.json({ media: saved, images: list });
});

adminApiRouter.delete('/media/theater/:slug', (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';

  const config = getMediaConfig();
  const list = config.theaterImages[slug];
  if (!list) {
    res.status(404).json({ error: 'Theater not found.' });
    return;
  }
  const next = list.filter((u) => u !== imageUrl);
  if (next.length === list.length) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  config.theaterImages[slug] = next;
  const saved = saveMediaConfig(config);
  deleteUploadedFileIfUnused(imageUrl, saved);
  res.json({ media: saved, images: next });
});

// Gallery images: add, reorder, delete
adminApiRouter.post('/media/gallery', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  if (!isValidImageUrl(imageUrl)) {
    res.status(400).json({ error: 'Please provide a valid http(s) or /uploads/ image URL.' });
    return;
  }
  const config = getMediaConfig();
  if (!config.galleryImages.includes(imageUrl)) {
    config.galleryImages.unshift(imageUrl);
  }
  const saved = saveMediaConfig(config);
  res.status(201).json({ media: saved });
});

adminApiRouter.put('/media/gallery/move', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  const direction = body.direction === 'up' ? -1 : body.direction === 'down' ? 1 : 0;
  if (!direction) {
    res.status(400).json({ error: 'direction must be "up" or "down".' });
    return;
  }

  const config = getMediaConfig();
  const idx = config.galleryImages.indexOf(imageUrl);
  if (idx === -1) {
    res.status(404).json({ error: 'Gallery image not found.' });
    return;
  }
  const targetIdx = idx + direction;
  if (targetIdx >= 0 && targetIdx < config.galleryImages.length) {
    const temp = config.galleryImages[targetIdx];
    config.galleryImages[targetIdx] = config.galleryImages[idx];
    config.galleryImages[idx] = temp;
  }
  const saved = saveMediaConfig(config);
  res.json({ media: saved });
});

adminApiRouter.delete('/media/gallery', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  const config = getMediaConfig();
  const next = config.galleryImages.filter((u) => u !== imageUrl);
  if (next.length === config.galleryImages.length) {
    res.status(404).json({ error: 'Gallery image not found.' });
    return;
  }
  config.galleryImages = next;
  const saved = saveMediaConfig(config);
  deleteUploadedFileIfUnused(imageUrl, saved);
  res.json({ media: saved });
});
