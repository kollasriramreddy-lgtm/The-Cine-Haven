import { Router, type Request, type Response } from 'express';
import { ADDON_CATEGORIES, ADDONS_INTRO } from '../data/addons.js';
import { ABOUT_CONTENT, TERMS_INTRO, TERMS_SECTIONS, TESTIMONIALS } from '../data/content.js';
import { MENU_CATEGORIES } from '../data/menu.js';
import { PHOTOSHOOT_HERO } from '../data/photoshoots.js';
import { getUserSession } from '../lib/auth.js';
import { getGoogleReviewsSnapshot } from '../lib/googleReviews.js';
import {
  getEffectiveGallery,
  getEffectivePackages,
  getEffectiveTheaters,
  getMediaConfig,
  resolveMediaUrl,
} from '../lib/siteConfig.js';

export const pagesRouter = Router();

pagesRouter.get('/', async (_req: Request, res: Response) => {
  const [media, theaters, reviewsData] = await Promise.all([
    getMediaConfig(),
    getEffectiveTheaters(),
    getGoogleReviewsSnapshot(),
  ]);
  res.render('pages/home', {
    pageTitle: 'The Cine Haven — Private Party Theatre',
    currentPath: '/',
    heroImageUrl: resolveMediaUrl(media.heroImageUrl),
    theaters,
    about: ABOUT_CONTENT,
    testimonials: reviewsData.reviews,
    reviewsData,
  });
});

pagesRouter.get('/theater', async (_req: Request, res: Response) => {
  res.render('pages/theater', {
    pageTitle: 'Theaters — The Cine Haven',
    currentPath: '/theater',
    theaters: await getEffectiveTheaters(),
  });
});

pagesRouter.get('/theaters', (_req: Request, res: Response) => {
  res.redirect(301, '/theater');
});

pagesRouter.get('/photoshoot', async (_req: Request, res: Response) => {
  const [packages, gallery] = await Promise.all([getEffectivePackages(), getEffectiveGallery()]);
  res.render('pages/photoshoot', {
    pageTitle: 'Baby Photoshoot & Maternity — The Cine Haven',
    currentPath: '/photoshoot',
    hero: PHOTOSHOOT_HERO,
    packages,
    gallery,
  });
});

pagesRouter.get('/add-ons', (_req: Request, res: Response) => {
  res.render('pages/add-ons', {
    pageTitle: 'Add-Ons — The Cine Haven',
    currentPath: '/add-ons',
    intro: ADDONS_INTRO,
    categories: ADDON_CATEGORIES,
  });
});

pagesRouter.get('/menu', (_req: Request, res: Response) => {
  res.render('pages/menu', {
    pageTitle: 'Food & Beverage Menu — The Cine Haven',
    currentPath: '/menu',
    categories: MENU_CATEGORIES,
  });
});

pagesRouter.get('/about', (_req: Request, res: Response) => {
  res.render('pages/about', {
    pageTitle: 'About Us — The Cine Haven',
    currentPath: '/about',
    about: ABOUT_CONTENT,
  });
});

pagesRouter.get('/contact-us', (_req: Request, res: Response) => {
  res.render('pages/contact-us', {
    pageTitle: 'Contact Us — The Cine Haven',
    currentPath: '/contact-us',
  });
});

pagesRouter.get('/contact', (_req: Request, res: Response) => {
  res.redirect(301, '/contact-us');
});

pagesRouter.get('/terms-conditions', (_req: Request, res: Response) => {
  res.render('pages/terms-conditions', {
    pageTitle: 'Terms & Conditions — The Cine Haven',
    currentPath: '/terms-conditions',
    intro: TERMS_INTRO,
    sections: TERMS_SECTIONS,
  });
});

pagesRouter.get('/book', async (req: Request, res: Response) => {
  // Require Google login before accessing the booking page
  if (!getUserSession(req)) {
    const nextPath = encodeURIComponent(req.originalUrl || '/book');
    res.redirect(`/login?next=${nextPath}`);
    return;
  }

  const preselectedType = req.query.type === 'photoshoot' ? 'photoshoot' : 'theater';
  const preselectedItem = typeof req.query.item === 'string' ? req.query.item : '';
  const preselectedSlot = typeof req.query.slot === 'string' ? req.query.slot : '';
  const [theaters, packages] = await Promise.all([getEffectiveTheaters(), getEffectivePackages()]);

  res.render('pages/book', {
    pageTitle: 'Book Your Experience — The Cine Haven',
    currentPath: '/book',
    theaters,
    packages,
    addonCategories: ADDON_CATEGORIES,
    preselectedType,
    preselectedItem,
    preselectedSlot,
  });
});
