import fs from 'node:fs';
import path from 'node:path';
import { BUSINESS_INFO } from '../data/business.js';
import { PHOTOSHOOT_GALLERY_URLS, PHOTOSHOOT_PACKAGES } from '../data/photoshoots.js';
import { THEATERS } from '../data/theaters.js';
import type { BusinessInfo, PhotoshootPackage, SiteMediaConfig, Theater } from '../types/cineHaven.js';
import { ensureTursoSchema, isTursoConfigured, queryTurso } from './turso.js';

export const SHARED_DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), '..', 'data');
export const SHARED_UPLOADS_DIR = path.join(SHARED_DATA_DIR, 'uploads');
const MEDIA_CONFIG_PATH = path.join(SHARED_DATA_DIR, 'site-media.json');

let cache: { data: SiteMediaConfig; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 5_000;

function getAdminApiBase(): string {
  return (process.env.ADMIN_API_URL || '').replace(/\/+$/, '');
}

function buildDefaultMediaConfig(): SiteMediaConfig {
  const theaterImages: Record<string, string[]> = {};
  for (const theater of THEATERS) {
    theaterImages[theater.slug] = [...theater.images];
  }

  const photoshootPackageImages: Record<string, string> = {};
  for (const pkg of PHOTOSHOOT_PACKAGES) {
    if (pkg.image) {
      photoshootPackageImages[pkg.slug] = pkg.image;
    }
  }

  return {
    heroImageUrl: THEATERS[0]?.images[0] || BUSINESS_INFO.assets.aboutImageUrl,
    aboutImageUrl: BUSINESS_INFO.assets.aboutImageUrl,
    theaterImages,
    theaterVideos: {},
    photoshootPackageImages,
    galleryImages: [...PHOTOSHOOT_GALLERY_URLS],
    updatedAt: new Date().toISOString(),
  };
}

function normalizeConfig(parsed: Partial<SiteMediaConfig> | null | undefined): SiteMediaConfig {
  const defaults = buildDefaultMediaConfig();
  if (!parsed || typeof parsed !== 'object') return defaults;

  const mergedTheaters: Record<string, string[]> = { ...defaults.theaterImages };
  if (parsed.theaterImages && typeof parsed.theaterImages === 'object') {
    for (const [slug, imgs] of Object.entries(parsed.theaterImages)) {
      if (Array.isArray(imgs)) {
        mergedTheaters[slug] = imgs.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
      }
    }
  }

  const mergedTheaterVideos: Record<string, string> = {};
  if (parsed.theaterVideos && typeof parsed.theaterVideos === 'object') {
    for (const [slug, v] of Object.entries(parsed.theaterVideos)) {
      if (typeof v === 'string' && v.trim().length > 0) {
        mergedTheaterVideos[slug] = v.trim();
      }
    }
  }

  const mergedPackages: Record<string, string> = { ...defaults.photoshootPackageImages };
  if (parsed.photoshootPackageImages && typeof parsed.photoshootPackageImages === 'object') {
    for (const [slug, img] of Object.entries(parsed.photoshootPackageImages)) {
      if (typeof img === 'string') {
        mergedPackages[slug] = img.trim();
      }
    }
  }

  return {
    heroImageUrl:
      typeof parsed.heroImageUrl === 'string' && parsed.heroImageUrl.trim()
        ? parsed.heroImageUrl.trim()
        : defaults.heroImageUrl,
    aboutImageUrl:
      typeof parsed.aboutImageUrl === 'string' && parsed.aboutImageUrl.trim()
        ? parsed.aboutImageUrl.trim()
        : defaults.aboutImageUrl,
    theaterImages: mergedTheaters,
    theaterVideos: mergedTheaterVideos,
    photoshootPackageImages: mergedPackages,
    galleryImages: Array.isArray(parsed.galleryImages)
      ? parsed.galleryImages.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      : defaults.galleryImages,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
  };
}

export function resolveMediaUrl(url: string): string {
  // With Turso configured, both user and admin serve /uploads/:filename directly from Turso.
  if (isTursoConfigured()) return url;
  const adminBase = getAdminApiBase();
  if (adminBase && url.startsWith('/uploads/')) {
    return `${adminBase}${url}`;
  }
  return url;
}

export async function getUploadedImageFromTurso(
  filename: string
): Promise<{ mimeType: string; buffer: Buffer } | null> {
  if (!isTursoConfigured()) return null;
  const safeName = path.basename(filename);
  if (!safeName || safeName === '.' || safeName === '..') return null;

  await ensureTursoSchema();
  const res = await queryTurso(
    `SELECT mime_type, data_base64 FROM media_uploads WHERE filename = ? LIMIT 1`,
    [safeName]
  );
  if (res.rows.length === 0) return null;
  const row = res.rows[0];
  if (!row.data_base64 || !row.mime_type) return null;
  return {
    mimeType: String(row.mime_type),
    buffer: Buffer.from(String(row.data_base64), 'base64'),
  };
}

export async function getMediaConfig(): Promise<SiteMediaConfig> {
  if (isTursoConfigured()) {
    if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
      return cache.data;
    }
    try {
      await ensureTursoSchema();
      const res = await queryTurso(
        `SELECT config_json FROM site_media WHERE id = 'default' LIMIT 1`
      );
      if (res.rows.length > 0 && res.rows[0].config_json) {
        const parsed = JSON.parse(String(res.rows[0].config_json)) as Partial<SiteMediaConfig>;
        const normalized = normalizeConfig(parsed);
        cache = { data: normalized, fetchedAt: Date.now() };
        return normalized;
      }
      const defaults = buildDefaultMediaConfig();
      cache = { data: defaults, fetchedAt: Date.now() };
      return defaults;
    } catch {
      if (cache) return cache.data;
    }
  }

  const adminBase = getAdminApiBase();
  if (adminBase) {
    if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
      return cache.data;
    }
    try {
      const res = await fetch(`${adminBase}/api/public/media`, {
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const json = (await res.json()) as { media?: Partial<SiteMediaConfig> };
        const normalized = normalizeConfig(json.media);
        cache = { data: normalized, fetchedAt: Date.now() };
        return normalized;
      }
    } catch {
      if (cache) return cache.data;
    }
  }

  if (fs.existsSync(MEDIA_CONFIG_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(MEDIA_CONFIG_PATH, 'utf8')) as Partial<SiteMediaConfig>;
      return normalizeConfig(parsed);
    } catch {
      return buildDefaultMediaConfig();
    }
  }
  return buildDefaultMediaConfig();
}

export async function getEffectiveTheaters(): Promise<Theater[]> {
  const config = await getMediaConfig();
  return THEATERS.map((theater) => {
    const rawVideo = config.theaterVideos[theater.slug];
    return {
      ...theater,
      images: (config.theaterImages[theater.slug] ?? [...theater.images]).map(resolveMediaUrl),
      videoUrl: rawVideo ? resolveMediaUrl(rawVideo) : undefined,
    };
  });
}

export async function getEffectivePackages(): Promise<PhotoshootPackage[]> {
  const config = await getMediaConfig();
  return PHOTOSHOOT_PACKAGES.map((pkg) => {
    const raw = config.photoshootPackageImages[pkg.slug] ?? pkg.image;
    return {
      ...pkg,
      image: raw ? resolveMediaUrl(raw) : undefined,
    };
  });
}

export async function getEffectiveGallery(): Promise<string[]> {
  const config = await getMediaConfig();
  return config.galleryImages.map(resolveMediaUrl);
}

export async function getEffectiveBusinessInfo(): Promise<BusinessInfo> {
  const config = await getMediaConfig();
  return {
    ...BUSINESS_INFO,
    assets: {
      ...BUSINESS_INFO.assets,
      aboutImageUrl: resolveMediaUrl(config.aboutImageUrl),
    },
  };
}
