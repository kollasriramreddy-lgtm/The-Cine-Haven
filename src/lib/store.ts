import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BookingRequest,
  ContactSubmission,
  NewsletterSubscription,
} from '../types/cineHaven.js';
import { SHARED_DATA_DIR } from './siteConfig.js';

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
  if (!fs.existsSync(SHARED_DATA_DIR)) {
    fs.mkdirSync(SHARED_DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const empty: SubmissionsStore = { bookings: [], contacts: [], newsletter: [] };
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<SubmissionsStore>;
    return {
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
    };
  } catch {
    return { bookings: [], contacts: [], newsletter: [] };
  }
}

function saveStore(store: SubmissionsStore): void {
  if (!fs.existsSync(SHARED_DATA_DIR)) {
    fs.mkdirSync(SHARED_DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

export async function addBooking(
  input: Omit<BookingRequest, 'id' | 'createdAt' | 'status'>
): Promise<BookingRequest> {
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
    status: 'pending',
  };
  store.bookings.unshift(record);
  saveStore(store);
  return record;
}

export async function addContact(
  input: Omit<ContactSubmission, 'id' | 'createdAt'>
): Promise<ContactSubmission> {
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
  const adminBase = getAdminApiBase();
  if (adminBase) {
    const res = await fetch(`${adminBase}/api/public/newsletter`, {
      method: 'POST',
      headers: getSyncHeaders(),
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Failed to subscribe on admin server.');
    }
    return (await res.json()) as { record: NewsletterSubscription; alreadySubscribed: boolean };
  }

  const store = ensureStore();
  const normalized = email.trim().toLowerCase();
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
