import 'dotenv/config';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { PRIMARY_NAV } from './data/business.js';
import { getUserSession } from './lib/auth.js';
import {
  getEffectiveBusinessInfo,
  getUploadedImageFromTurso,
  SHARED_UPLOADS_DIR,
} from './lib/siteConfig.js';
import { apiRouter } from './routes/api.js';
import { authRouter } from './routes/auth.js';
import { pagesRouter } from './routes/pages.js';

const ROOT_DIR = process.cwd();
const app = express();

app.set('trust proxy', true);
app.set('view engine', 'ejs');
app.set('views', path.join(ROOT_DIR, 'views'));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(ROOT_DIR, 'public')));

// Serve uploaded images from Turso DB first, then local shared disk
app.get('/uploads/:filename', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stored = await getUploadedImageFromTurso(String(req.params.filename));
    if (stored) {
      res.setHeader('Content-Type', stored.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(stored.buffer);
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
});
app.use('/uploads', express.static(SHARED_UPLOADS_DIR));

app.use(async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.locals.business = await getEffectiveBusinessInfo();
    res.locals.navItems = PRIMARY_NAV;
    res.locals.currentPath = req.path;
    res.locals.year = new Date().getFullYear();
    res.locals.adminUrl = (process.env.ADMIN_URL || 'http://localhost:3001').replace(/\/+$/, '');
    res.locals.currentUser = getUserSession(req);
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api', apiRouter);
app.use('/', authRouter);
app.use('/', pagesRouter);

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

app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  console.error('[User Server Error]', err);
  if (req.path.startsWith('/api/')) {
    res.status(500).json({ error: 'Internal server error.' });
    return;
  }
  res.status(500).send('Something went wrong. Please try again later.');
});

export default app;
