import { Router, type Request, type Response } from 'express';
import {
  clearOAuthStateCookie,
  clearUserSessionCookie,
  createOAuthStateCookie,
  getGoogleRedirectUri,
  getUserSession,
  isGoogleAuthConfigured,
  sanitizeNextPath,
  setUserSessionCookie,
  verifyOAuthState,
  type GoogleUser,
} from '../lib/auth.js';

export const authRouter = Router();

const ERROR_MESSAGES: Record<string, string> = {
  not_configured:
    'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your .env or Vercel Environment Variables.',
  cancelled: 'Google Sign-In was cancelled. Please try again.',
  invalid_state: 'Security verification failed (invalid OAuth state). Please try again.',
  token_failed: 'Could not complete Google authentication. Please try again.',
  profile_failed: 'Signed in with Google, but could not load your profile details.',
};

authRouter.get('/login', (req: Request, res: Response) => {
  const nextPath = sanitizeNextPath(req.query.next);
  if (getUserSession(req)) {
    res.redirect(nextPath);
    return;
  }
  const errorKey = typeof req.query.error === 'string' ? req.query.error : '';
  res.render('pages/login', {
    pageTitle: 'Sign In — The Cine Haven',
    currentPath: '/login',
    nextPath,
    googleConfigured: isGoogleAuthConfigured(),
    errorMessage: ERROR_MESSAGES[errorKey] || null,
  });
});

authRouter.get('/auth/google', (req: Request, res: Response) => {
  const nextPath = sanitizeNextPath(req.query.next);
  if (!isGoogleAuthConfigured()) {
    res.redirect(`/login?error=not_configured&next=${encodeURIComponent(nextPath)}`);
    return;
  }

  const state = createOAuthStateCookie(res, nextPath);
  const redirectUri = getGoogleRedirectUri(req);
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

authRouter.get('/auth/google/callback', async (req: Request, res: Response) => {
  const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
  if (oauthError) {
    clearOAuthStateCookie(res);
    res.redirect('/login?error=cancelled');
    return;
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const verifiedState = verifyOAuthState(req, state);
  clearOAuthStateCookie(res);

  if (!code || !verifiedState) {
    res.redirect('/login?error=invalid_state');
    return;
  }

  if (!isGoogleAuthConfigured()) {
    res.redirect('/login?error=not_configured');
    return;
  }

  try {
    const redirectUri = getGoogleRedirectUri(req);
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      res.redirect('/login?error=token_failed');
      return;
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      res.redirect('/login?error=token_failed');
      return;
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      res.redirect('/login?error=profile_failed');
      return;
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      given_name?: string;
      picture?: string;
    };

    if (!profile.email || !profile.sub) {
      res.redirect('/login?error=profile_failed');
      return;
    }

    const user: GoogleUser = {
      id: profile.sub,
      email: profile.email,
      name: profile.name || profile.email.split('@')[0],
      givenName: profile.given_name || (profile.name ? profile.name.split(' ')[0] : 'Guest'),
      picture: profile.picture || '',
    };

    setUserSessionCookie(res, user);
    res.redirect(verifiedState.next || '/');
  } catch (err) {
    console.error('[Google OAuth Error]', err);
    res.redirect('/login?error=token_failed');
  }
});

authRouter.post('/logout', (_req: Request, res: Response) => {
  clearUserSessionCookie(res);
  res.redirect('/');
});

authRouter.get('/logout', (_req: Request, res: Response) => {
  clearUserSessionCookie(res);
  res.redirect('/');
});

authRouter.get('/api/me', (req: Request, res: Response) => {
  const user = getUserSession(req);
  res.json({
    authenticated: Boolean(user),
    user,
    googleConfigured: isGoogleAuthConfigured(),
  });
});
