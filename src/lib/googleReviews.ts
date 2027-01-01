import { BUSINESS_INFO } from '../data/business.js';
import { TESTIMONIALS } from '../data/content.js';
import type { GoogleReviewsSnapshot, Testimonial } from '../types/cineHaven.js';

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
let cache: { data: GoogleReviewsSnapshot; fetchedAt: number } | null = null;
let cachedPlaceId = '';

const FALLBACK_SNAPSHOT: GoogleReviewsSnapshot = {
  source: 'fallback',
  rating: 4.9,
  reviewCountLabel: '100+ reviews',
  reviews: TESTIMONIALS.map((t) => ({ ...t, rating: 5, source: 'site' as const })),
  mapsUrl: BUSINESS_INFO.address.googleMapsUrl || 'https://maps.app.goo.gl/c2yNg9CWh8EJsv186',
};

async function resolvePlaceId(apiKey: string): Promise<string | null> {
  if (process.env.GOOGLE_PLACE_ID?.trim()) return process.env.GOOGLE_PLACE_ID.trim();
  if (cachedPlaceId) return cachedPlaceId;

  const coords = BUSINESS_INFO.address.coordinates || { lat: 17.4371039, lng: 78.6623448 };
  const searchRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.id,places.displayName',
    },
    body: JSON.stringify({
      textQuery: 'The Cine Haven Pocharam Annojiguda Hyderabad',
      locationBias: {
        circle: {
          center: { latitude: coords.lat, longitude: coords.lng },
          radius: 1500,
        },
      },
      maxResultCount: 1,
    }),
    signal: AbortSignal.timeout(5000),
  });

  if (!searchRes.ok) return null;
  const searchData = (await searchRes.json()) as { places?: Array<{ id?: string }> };
  const id = searchData.places?.[0]?.id;
  if (id) cachedPlaceId = id;
  return id || null;
}

export async function getGoogleReviewsSnapshot(): Promise<GoogleReviewsSnapshot> {
  const apiKey = (process.env.GOOGLE_PLACES_API_KEY || '').trim();
  if (!apiKey) {
    return FALLBACK_SNAPSHOT;
  }

  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.data;
  }

  try {
    const placeId = await resolvePlaceId(apiKey);
    if (!placeId) return FALLBACK_SNAPSHOT;

    const detailsRes = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!detailsRes.ok) return FALLBACK_SNAPSHOT;

    const details = (await detailsRes.json()) as {
      rating?: number;
      userRatingCount?: number;
      googleMapsUri?: string;
      reviews?: Array<{
        rating?: number;
        text?: { text?: string };
        relativePublishTimeDescription?: string;
        authorAttribution?: { displayName?: string; photoUri?: string };
      }>;
    };

    const mappedReviews: Testimonial[] = (details.reviews || [])
      .filter((r) => Boolean(r.text?.text))
      .slice(0, 6)
      .map((r) => ({
        name: r.authorAttribution?.displayName || 'Google Reviewer',
        location: r.relativePublishTimeDescription || 'Google Review',
        quote: String(r.text?.text || '').trim(),
        rating: typeof r.rating === 'number' ? Math.max(1, Math.min(5, Math.round(r.rating))) : 5,
        relativeTime: r.relativePublishTimeDescription || '',
        avatarUrl: r.authorAttribution?.photoUri || '',
        source: 'google' as const,
      }));

    if (mappedReviews.length === 0) return FALLBACK_SNAPSHOT;

    const snapshot: GoogleReviewsSnapshot = {
      source: 'google',
      rating: typeof details.rating === 'number' ? Number(details.rating.toFixed(1)) : 4.9,
      reviewCountLabel:
        typeof details.userRatingCount === 'number'
          ? `${details.userRatingCount} Google reviews`
          : '100+ reviews',
      reviews: mappedReviews,
      mapsUrl: details.googleMapsUri || FALLBACK_SNAPSHOT.mapsUrl,
    };

    cache = { data: snapshot, fetchedAt: Date.now() };
    return snapshot;
  } catch {
    return cache?.data || FALLBACK_SNAPSHOT;
  }
}
