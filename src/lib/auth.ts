import crypto from 'node:crypto';
import type { Request, Response } from 'express';

export interface GoogleUser {
  id: string;
  email: string;
  name: string;
  givenName: string;
  picture: string;
}

const USER_COOKIE_NAME = 'tch_user_session';
const STATE_COOKIE_NAME = 'tch_oauth_state';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const seed = `${process.env.VERCEL_PROJECT_ID || 'the-cine-haven-user'}::${process.env.GOOGLE_CLIENT_SECRET || 'dev-user-secret'}`;
  return crypto.createHash('sha256').update(seed).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signToken(payload: string): string {
  return crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function getGoogleRedirectUri(req: Request): string {
  if (process.env.GOOGLE_CALLBACK_URL?.trim()) {
    return process.env.GOOGLE_CALLBACK_URL.trim();
  }
  if (process.env.PUBLIC_BASE_URL?.trim()) {
    return `${process.env.PUBLIC_BASE_URL.trim().replace(/\/+$/, '')}/auth/google/callback`;
  }
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const protocol = forwardedProto || req.protocol || 'http';
  const host = req.get('host') || 'localhost:3000';
  return `${protocol}://${host}/auth/google/callback`;
}

export function sanitizeNextPath(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  return trimmed;
}

export function createOAuthStateCookie(res: Response, nextPath: string): string {
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = Buffer.from(JSON.stringify({ n: nonce, next: sanitizeNextPath(nextPath) }), 'utf8').toString('base64url');
  const sig = signToken(payload);
  const stateValue = `${payload}.${sig}`;
  res.cookie(STATE_COOKIE_NAME, stateValue, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.FORCE_SECURE_COOKIES === 'true',
    maxAge: STATE_TTL_MS,
    path: '/',
  });
  return stateValue;
}

export function verifyOAuthState(req: Request, returnedState: string): { next: string } | null {
  const cookies = parseCookies(req.headers.cookie);
  const stored = cookies[STATE_COOKIE_NAME];
  if (!stored || !returnedState || !safeEqual(stored, returnedState)) return null;

  const [payload, sig] = stored.split('.');
  if (!payload || !sig || !safeEqual(sig, signToken(payload))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { next?: string };
    return { next: sanitizeNextPath(parsed.next) };
  } catch {
    return null;
  }
}

export function clearOAuthStateCookie(res: Response): void {
  res.clearCookie(STATE_COOKIE_NAME, { path: '/' });
}

export function setUserSessionCookie(res: Response, user: GoogleUser): void {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ user, exp }), 'utf8').toString('base64url');
  const sig = signToken(payload);
  res.cookie(USER_COOKIE_NAME, `${payload}.${sig}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.FORCE_SECURE_COOKIES === 'true',
    maxAge: SESSION_TTL_MS,
    path: '/',
  });
}

export function getUserSession(req: Request): GoogleUser | null {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[USER_COOKIE_NAME];
  if (!token) return null;

  const [payload, sig] = token.split('.');
  if (!payload || !sig || !safeEqual(sig, signToken(payload))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      user?: GoogleUser;
      exp?: number;
    };
    if (!parsed.user?.email || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.user;
  } catch {
    return null;
  }
}

export function clearUserSessionCookie(res: Response): void {
  res.clearCookie(USER_COOKIE_NAME, { path: '/' });
}
