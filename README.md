# The Cine Haven — User Website

Public customer-facing website for **The Cine Haven** (Private Party Theatre, Baby & Maternity Photoshoot, Add-Ons, Menu, About, Contact, Terms, and automated duration-based Booking).

## Stack
- Node.js + TypeScript + Express 5 + EJS
- Luxury Obsidian & Warm-Gold Glassmorphism UI
- Scroll-responsive Cine Haven background logo watermark
- Automated 90 / 180 min (and package-duration) time slot calculator
- Vercel Serverless ready (`api/index.ts` + `vercel.json`)

## Local Run
```bash
npm install
npm run build
npm start
```
Runs at `http://localhost:3000` (links to Admin Portal at `ADMIN_URL`, default `http://localhost:3001`).

## Interconnection with Admin Repo
Linked repository: [The-Cine-Haven-Admin](https://github.com/kollasriramreddy-lgtm/The-Cine-Haven-Admin)

### Environment Variables (Vercel / Production)
| Variable | Value |
| --- | --- |
| `ADMIN_URL` | Deployed Admin URL (e.g. `https://the-cine-haven-admin.vercel.app`) |
| `ADMIN_API_URL` | Same deployed Admin URL — syncs bookings, messages, newsletter & live media |
| `SHARED_API_SECRET` | Must match `SHARED_API_SECRET` in Admin |
| `GOOGLE_CLIENT_ID` | Google Cloud OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth 2.0 Client Secret |
| `SESSION_SECRET` | Random 64-char hex secret for signed user session cookies |
| `PORT` | `3000` (local/VPS only) |

### Google Sign-In Setup
1. Open [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add **Authorized redirect URIs**:
   - Local: `http://localhost:3000/auth/google/callback`
   - Vercel: `https://<your-user-domain>.vercel.app/auth/google/callback`
4. Paste `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` into `.env` (local) or Vercel Environment Variables.

Locally (when `ADMIN_API_URL` is empty), both sibling folders automatically share `../data/` for instant live sync.
