import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BookingRequest,
  BookingStatus,
  ContactSubmission,
  NewsletterSubscription,
} from '../types/cineHaven.js';

interface SubmissionsStore {
  bookings: BookingRequest[];
  contacts: ContactSubmission[];
  newsletter: NewsletterSubscription[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'submissions.json');

function ensureStore(): SubmissionsStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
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
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

export function addBooking(input: Omit<BookingRequest, 'id' | 'createdAt' | 'status'>): BookingRequest {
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

export function listBookings(): BookingRequest[] {
  return ensureStore().bookings;
}

export function updateBookingStatus(id: string, status: BookingStatus): BookingRequest | null {
  const store = ensureStore();
  const found = store.bookings.find((b) => b.id === id);
  if (!found) return null;
  found.status = status;
  saveStore(store);
  return found;
}

export function deleteBooking(id: string): boolean {
  const store = ensureStore();
  const before = store.bookings.length;
  store.bookings = store.bookings.filter((b) => b.id !== id);
  if (store.bookings.length === before) return false;
  saveStore(store);
  return true;
}

export function addContact(input: Omit<ContactSubmission, 'id' | 'createdAt'>): ContactSubmission {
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

export function listContacts(): ContactSubmission[] {
  return ensureStore().contacts;
}

export function deleteContact(id: string): boolean {
  const store = ensureStore();
  const before = store.contacts.length;
  store.contacts = store.contacts.filter((c) => c.id !== id);
  if (store.contacts.length === before) return false;
  saveStore(store);
  return true;
}

export function addNewsletter(email: string): { record: NewsletterSubscription; alreadySubscribed: boolean } {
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

export function listNewsletter(): NewsletterSubscription[] {
  return ensureStore().newsletter;
}

export function deleteNewsletter(id: string): boolean {
  const store = ensureStore();
  const before = store.newsletter.length;
  store.newsletter = store.newsletter.filter((n) => n.id !== id);
  if (store.newsletter.length === before) return false;
  saveStore(store);
  return true;
}
