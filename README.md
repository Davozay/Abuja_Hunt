# Abuja Hunt — Discover Abuja's Best Spots

A full-stack discovery guide for Abuja: restaurants, street food, cafés, hotels,
experiences, places and nightlife — hunted, tasted and rated. Plus city tours and
trip planning. Inspired by [@abuja.hunt](https://instagram.com/abuja.hunt).

## Stack

- **Client:** React 18 + React Router + GSAP (Vite) — `client/`
- **Server:** Node + Express 5 — `server/`
- **Database:** MongoDB (Mongoose), with automatic in-memory fallback so the app
  runs even before Mongo is installed.

## Run it

```bash
# Terminal 1 — API (http://localhost:5000)
cd server
cp .env.example .env   # optional; sane dev defaults exist
npm install
npm run dev            # or: npm start

# Terminal 2 — web app (http://localhost:5173)
cd client
npm install
npm run dev
```

Open **http://localhost:5173** in a browser.

## Use MongoDB (optional but recommended)

1. Install MongoDB locally or create a free Atlas cluster.
2. Set `MONGO_URI` in `server/.env`.
3. Seed the database: `cd server && npm run seed`.
4. Restart the API. `/api/health` reports `"db": "mongodb"` when connected.

Without MongoDB the API serves the same data from memory and still accepts
inquiries (kept in memory).

## Security

- Helmet headers (+ strict CSP in production), CORS allowlist with credentials
- CSRF protection on all POST routes (double-submit cookie via `csrf-csrf`);
  the SPA fetches `/api/csrf-token` and sends `x-csrf-token`
- Rate limiting (general + stricter write limiter), NoSQL-injection sanitizer,
  query-pollution guards, 64kb JSON body limit
- Server-side validation + escaping on inquiries (`express-validator`),
  honeypot anti-spam field on the Plan form

## Admin dashboard

Visit **http://localhost:5173/admin** and sign in (dev default: `admin` /
`abuja-hunt-admin` — set `ADMIN_USER` / `ADMIN_PASS` in `server/.env`).

- Overview: spot / tour / inquiry stats, new-inquiry inbox preview
- Inquiries: filter by status + type, mark read / done / reopen
- Spots & Tours: create, edit, feature, publish/draft, delete
- Account: change password (forced when the current one is weak)

## Admin security

- Password policy: 12+ chars, upper + lower + number + symbol, no
  dictionary words or username, no 3+ repeats — enforced on every change,
  weak bootstrap passwords force a change at first login
- Email MFA: logins outside the grace window (`MFA_GRACE_MINUTES`, default
  30) require a 6-digit code emailed to `ADMIN_EMAIL` (10-min expiry,
  5 attempts max, hashed at rest, rate limited)
- Mail setup: set `EMAIL_HOST/PORT/USER/PASS/FROM` in `server/.env` (+
  `npm install` for nodemailer); without SMTP the code prints in the
  server terminal instead
- Idle lock: 10 minutes without mouse/keyboard activity signs out
  automatically; sessions live in httpOnly cookies with login rate
  limiting and CSRF on every mutation
