import fs from 'node:fs';
import path from 'node:path';
import { BUSINESS_INFO } from '../data/business.js';
import { PHOTOSHOOT_GALLERY_URLS, PHOTOSHOOT_PACKAGES } from '../data/photoshoots.js';
import { THEATERS } from '../data/theaters.js';
import type { BusinessInfo, PhotoshootPackage, SiteMediaConfig, Theater } from '../types/cineHaven.js';

// Locally both user/ and admin/ share ../data so changes appear immediately.
export const SHARED_DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), '..', 'data');
export const SHARED_UPLOADS_DIR = path.join(SHARED_DATA_DIR, 'uploads');
const MEDIA_CONFIG_PATH = path.join(SHARED_DATA_DIR, 'site-media.json');

let remoteCache: { data: SiteMediaConfig; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 10_000;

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
    photoshootPackageImages: mergedPackages,
    galleryImages: Array.isArray(parsed.galleryImages)
      ? parsed.galleryImages.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      : defaults.galleryImages,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
  };
}

export function resolveMediaUrl(url: string): string {
  const adminBase = getAdminApiBase();
  if (adminBase && url.startsWith('/uploads/')) {
    return `${adminBase}${url}`;
  }
  return url;
}

export async function getMediaConfig(): Promise<SiteMediaConfig> {
  const adminBase = getAdminApiBase();
  if (adminBase) {
    if (remoteCache && Date.now() - remoteCache.fetchedAt < CACHE_TTL_MS) {
      return remoteCache.data;
    }
    try {
      const res = await fetch(`${adminBase}/api/public/media`, {
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const json = (await res.json()) as { media?: Partial<SiteMediaConfig> };
        const normalized = normalizeConfig(json.media);
        remoteCache = { data: normalized, fetchedAt: Date.now() };
        return normalized;
      }
    } catch {
      // Fall back to cached or local defaults
      if (remoteCache) return remoteCache.data;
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
  return THEATERS.map((theater) => ({
    ...theater,
    images: (config.theaterImages[theater.slug] ?? [...theater.images]).map(resolveMediaUrl),
  }));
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
