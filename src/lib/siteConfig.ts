import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BUSINESS_INFO } from '../data/business.js';
import { PHOTOSHOOT_GALLERY_URLS, PHOTOSHOOT_PACKAGES } from '../data/photoshoots.js';
import { THEATERS } from '../data/theaters.js';
import type { BusinessInfo, PhotoshootPackage, SiteMediaConfig, Theater } from '../types/cineHaven.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const MEDIA_CONFIG_PATH = path.join(DATA_DIR, 'site-media.json');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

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

export function getMediaConfig(): SiteMediaConfig {
  const defaults = buildDefaultMediaConfig();
  if (!fs.existsSync(MEDIA_CONFIG_PATH)) {
    return defaults;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(MEDIA_CONFIG_PATH, 'utf8')) as Partial<SiteMediaConfig>;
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
      heroImageUrl: typeof parsed.heroImageUrl === 'string' && parsed.heroImageUrl.trim()
        ? parsed.heroImageUrl.trim()
        : defaults.heroImageUrl,
      aboutImageUrl: typeof parsed.aboutImageUrl === 'string' && parsed.aboutImageUrl.trim()
        ? parsed.aboutImageUrl.trim()
        : defaults.aboutImageUrl,
      theaterImages: mergedTheaters,
      photoshootPackageImages: mergedPackages,
      galleryImages: Array.isArray(parsed.galleryImages)
        ? parsed.galleryImages.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        : defaults.galleryImages,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
    };
  } catch {
    return defaults;
  }
}

export function saveMediaConfig(next: SiteMediaConfig): SiteMediaConfig {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const updated: SiteMediaConfig = {
    ...next,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(MEDIA_CONFIG_PATH, JSON.stringify(updated, null, 2), 'utf8');
  return updated;
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/')) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function deleteUploadedFileIfUnused(url: string, config: SiteMediaConfig): void {
  if (!url.startsWith('/uploads/')) return;
  const stillReferenced =
    config.heroImageUrl === url ||
    config.aboutImageUrl === url ||
    config.galleryImages.includes(url) ||
    Object.values(config.theaterImages).some((arr) => arr.includes(url)) ||
    Object.values(config.photoshootPackageImages).includes(url);

  if (stillReferenced) return;

  const filename = path.basename(url);
  if (!filename || filename === '.' || filename === '..') return;
  const fullPath = path.join(UPLOADS_DIR, filename);
  if (fullPath.startsWith(UPLOADS_DIR) && fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // Ignore cleanup errors
    }
  }
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

export function saveUploadedDataUrl(dataUrl: string): { url: string; filename: string } {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('Only JPG, PNG, WebP, or GIF image files are supported.');
  }
  const mime = match[1];
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    throw new Error('Unsupported image format.');
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('Image size must be between 1 byte and 8 MB.');
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return { url: `/uploads/${filename}`, filename };
}

export function getEffectiveTheaters(): Theater[] {
  const config = getMediaConfig();
  return THEATERS.map((theater) => ({
    ...theater,
    images: config.theaterImages[theater.slug] ?? [...theater.images],
  }));
}

export function getEffectivePackages(): PhotoshootPackage[] {
  const config = getMediaConfig();
  return PHOTOSHOOT_PACKAGES.map((pkg) => ({
    ...pkg,
    image: config.photoshootPackageImages[pkg.slug] ?? pkg.image,
  }));
}

export function getEffectiveGallery(): string[] {
  return getMediaConfig().galleryImages;
}

export function getEffectiveBusinessInfo(): BusinessInfo {
  const config = getMediaConfig();
  return {
    ...BUSINESS_INFO,
    assets: {
      ...BUSINESS_INFO.assets,
      aboutImageUrl: config.aboutImageUrl,
    },
  };
}
