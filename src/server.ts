import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { PRIMARY_NAV } from './data/business.js';
import { getEffectiveBusinessInfo } from './lib/siteConfig.js';
import { adminApiRouter, adminPagesRouter } from './routes/admin.js';
import { apiRouter } from './routes/api.js';
import { pagesRouter } from './routes/pages.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const app = express();

// Trust proxy headers when deployed behind Hostinger, Nginx, Cloudflare, Render, Railway, etc.
app.set('trust proxy', true);

// View engine setup (works identically from src/ in dev and dist/ in production)
app.set('view engine', 'ejs');
app.set('views', path.join(ROOT_DIR, 'views'));

// Core middleware (12mb limit supports admin image uploads up to 8MB binary)
app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(ROOT_DIR, 'public')));

// Shared locals injected into every page template
app.use((req: Request, res: Response, next: NextFunction) => {
  res.locals.business = getEffectiveBusinessInfo();
  res.locals.navItems = PRIMARY_NAV;
  res.locals.currentPath = req.path;
  res.locals.year = new Date().getFullYear();
  res.locals.publicBaseUrl = process.env.PUBLIC_BASE_URL || '';
  next();
});

// Routes
app.use('/api/admin', adminApiRouter);
app.use('/api', apiRouter);
app.use('/admin', adminPagesRouter);
app.use('/', pagesRouter);

// 404 handler (JSON for /api/*, rendered page for browser routes)
app.use((req: Request, res: Response) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.path}` });
    return;
  }
  res.status(404).render('pages/404', {
    pageTitle: 'Page Not Found — The Cine Haven',
    currentPath: req.path,
  });
});

// Global error handler
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  console.error('[Server Error]', err);
  if (req.path.startsWith('/api/')) {
    res.status(500).json({ error: 'Internal server error.' });
    return;
  }
  res.status(500).send('Something went wrong. Please try again later.');
});

// Bind to 0.0.0.0 so the site is reachable from other devices/hosts, not just localhost
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 3000);

app.listen(PORT, HOST, () => {
  console.log(`The Cine Haven server running at http://${HOST}:${PORT}`);
  if (process.env.PUBLIC_BASE_URL) {
    console.log(`Public URL: ${process.env.PUBLIC_BASE_URL}`);
  }
});
