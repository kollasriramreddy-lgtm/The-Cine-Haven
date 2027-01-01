import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BookingRequest,
  ContactSubmission,
  NewsletterSubscription,
} from '../types/cineHaven.js';
import { SHARED_DATA_DIR } from './siteConfig.js';
import { parseTimeRangeToMinutes, rangesOverlap, type MinuteRange } from './timeSlots.js';
import { ensureTursoSchema, isTursoConfigured, queryTurso } from './turso.js';

interface SubmissionsStore {
  bookings: BookingRequest[];
  contacts: ContactSubmission[];
  newsletter: NewsletterSubscription[];
}

const STORE_PATH = path.join(SHARED_DATA_DIR, 'submissions.json');

function getAdminApiBase(): string {
  return (process.env.ADMIN_API_URL || '').replace(/\/+$/, '');
}

function getSyncHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.SHARED_API_SECRET) {
    headers['x-shared-secret'] = process.env.SHARED_API_SECRET;
  }
  return headers;
}

function ensureStore(): SubmissionsStore {
  try {
    if (!fs.existsSync(SHARED_DATA_DIR)) {
      fs.mkdirSync(SHARED_DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const empty: SubmissionsStore = { bookings: [], contacts: [], newsletter: [] };
      fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
      return empty;
    }
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<SubmissionsStore>;
    return {
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EROFS' || code === 'EACCES') {
      throw new Error(
        'Database not connected yet on this deployment. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel Environment Variables and redeploy.'
      );
    }
    return { bookings: [], contacts: [], newsletter: [] };
  }
}

function saveStore(store: SubmissionsStore): void {
  try {
    if (!fs.existsSync(SHARED_DATA_DIR)) {
      fs.mkdirSync(SHARED_DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EROFS' || code === 'EACCES') {
      throw new Error(
        'Database not connected yet on this deployment. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel Environment Variables and redeploy.'
      );
    }
    throw err;
  }
}

export async function getBookedRangesForItemDate(
  itemSlug: string,
  preferredDate: string
): Promise<MinuteRange[]> {
  if (!itemSlug || !preferredDate) return [];

  if (isTursoConfigured()) {
    await ensureTursoSchema();
    const res = await queryTurso(
      `SELECT time_slot FROM bookings WHERE item_slug = ? AND preferred_date = ? AND status != 'cancelled'`,
      [itemSlug, preferredDate]
    );
    const ranges: MinuteRange[] = [];
    for (const row of res.rows) {
      const parsed = parseTimeRangeToMinutes(row.time_slot ? String(row.time_slot) : null);
      if (parsed) ranges.push(parsed);
    }
    return ranges;
  }

  const adminBase = getAdminApiBase();
  if (adminBase) {
    try {
      const url = `${adminBase}/api/public/availability?itemSlug=${encodeURIComponent(itemSlug)}&date=${encodeURIComponent(preferredDate)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = (await res.json()) as { bookedRanges?: MinuteRange[] };
        if (Array.isArray(data.bookedRanges)) return data.bookedRanges;
      }
    } catch {
      return [];
    }
  }

  const store = ensureStore();
  const ranges: MinuteRange[] = [];
  for (const b of store.bookings) {
    if (b.itemSlug === itemSlug && b.preferredDate === preferredDate && b.status !== 'cancelled') {
      const parsed = parseTimeRangeToMinutes(b.timeSlot);
      if (parsed) ranges.push(parsed);
    }
  }
  return ranges;
}

export async function addBooking(
  input: Omit<BookingRequest, 'id' | 'createdAt' | 'status'>
): Promise<BookingRequest> {
  // Block overlapping time slots for the same theatre/package & date
  const requestedRange = parseTimeRangeToMinutes(input.timeSlot);
  if (requestedRange) {
    const existingRanges = await getBookedRangesForItemDate(input.itemSlug, input.preferredDate);
    if (existingRanges.some((booked) => rangesOverlap(requestedRange, booked))) {
      const conflictErr = new Error(
        'This time slot is already booked for the selected theatre and date. Please choose another available slot.'
      ) as Error & { statusCode?: number };
      conflictErr.statusCode = 409;
      throw conflictErr;
    }
  }

  if (isTursoConfigured()) {
    await ensureTursoSchema();
    const record: BookingRequest = {
      ...input,
      id: `TCH-${randomUUID().slice(0, 8).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      status: 'confirmed',
    };
    await queryTurso(
      `INSERT INTO bookings (
        id, created_at, booking_type, item_slug, item_name, slot_type, time_slot,
        preferred_date, guests, addons_json, customer_name, phone, email, occasion,
        notes, estimated_total_inr, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.createdAt,
        record.bookingType,
        record.itemSlug,
        record.itemName,
        record.slotType ?? null,
        record.timeSlot ?? null,
        record.preferredDate,
        record.guests ?? null,
        JSON.stringify(record.addons || []),
        record.customerName,
        record.phone,
        record.email,
        record.occasion ?? null,
        record.notes ?? null,
        record.estimatedTotalInr,
        record.status,
      ]
    );
    return record;
  }

  const adminBase = getAdminApiBase();
  if (adminBase) {
    const res = await fetch(`${adminBase}/api/public/bookings`, {
      method: 'POST',
      headers: getSyncHeaders(),
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Failed to sync booking with admin server.');
    }
    const data = (await res.json()) as { booking: BookingRequest };
    return data.booking;
  }

  const store = ensureStore();
  const record: BookingRequest = {
    ...input,
    id: `TCH-${randomUUID().slice(0, 8).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    status: 'confirmed',
  };
  store.bookings.unshift(record);
  saveStore(store);
  return record;
}

export async function addContact(
  input: Omit<ContactSubmission, 'id' | 'createdAt'>
): Promise<ContactSubmission> {
  if (isTursoConfigured()) {
    await ensureTursoSchema();
    const record: ContactSubmission = {
      ...input,
      id: `MSG-${randomUUID().slice(0, 8).toUpperCase()}`,
      createdAt: new Date().toISOString(),
    };
    await queryTurso(
      `INSERT INTO contacts (id, created_at, name, phone, email, message) VALUES (?, ?, ?, ?, ?, ?)`,
      [record.id, record.createdAt, record.name, record.phone, record.email, record.message]
    );
    return record;
  }

  const adminBase = getAdminApiBase();
  if (adminBase) {
    const res = await fetch(`${adminBase}/api/public/contact`, {
      method: 'POST',
      headers: getSyncHeaders(),
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Failed to send message to admin server.');
    }
    const data = (await res.json()) as { contact: ContactSubmission };
    return data.contact;
  }

  const store = ensureStore();
  const record: ContactSubmission = {
    ...input,
    id: `MSG-${randomUUID().slice(0, 8).toUpperCase()}`,
    createdAt: new Date().toISOString(),
  };
  store.contacts.unshift(record);
  saveStore(store);
  return record;
}

export async function addNewsletter(
  email: string
): Promise<{ record: NewsletterSubscription; alreadySubscribed: boolean }> {
  const normalized = email.trim().toLowerCase();

  if (isTursoConfigured()) {
    await ensureTursoSchema();
    const existing = await queryTurso(
      `SELECT id, created_at, email FROM newsletter WHERE lower(email) = ? LIMIT 1`,
      [normalized]
    );
    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      return {
        record: {
          id: String(row.id),
          createdAt: String(row.created_at),
          email: String(row.email),
        },
        alreadySubscribed: true,
      };
    }
    const record: NewsletterSubscription = {
      id: `SUB-${randomUUID().slice(0, 8).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      email: normalized,
    };
    await queryTurso(
      `INSERT INTO newsletter (id, created_at, email) VALUES (?, ?, ?)`,
      [record.id, record.createdAt, record.email]
    );
    return { record, alreadySubscribed: false };
  }

  const adminBase = getAdminApiBase();
  if (adminBase) {
    const res = await fetch(`${adminBase}/api/public/newsletter`, {
      method: 'POST',
      headers: getSyncHeaders(),
      body: JSON.stringify({ email: normalized }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Failed to subscribe on admin server.');
    }
    return (await res.json()) as { record: NewsletterSubscription; alreadySubscribed: boolean };
  }

  const store = ensureStore();
  const existing = store.newsletter.find((item) => item.email.toLowerCase() === normalized);
  if (existing) {
    return { record: existing, alreadySubscribed: true };
  }
  const record: NewsletterSubscription = {
    id: `SUB-${randomUUID().slice(0, 8).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    email: normalized,
  };
  store.newsletter.unshift(record);
  saveStore(store);
  return { record, alreadySubscribed: false };
}
