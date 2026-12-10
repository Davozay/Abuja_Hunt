const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const { doubleCsrf } = require('csrf-csrf');

const isProd = process.env.NODE_ENV === 'production';

// --- CSRF (double-submit cookie pattern) ---
const csrf = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET || 'dev-only-csrf-secret-change-me-32chars-min',
  getSessionIdentifier: (req) => (req.cookies && req.cookies.ah_sid) || '',
  cookieName: 'ah.csrf-token',
  cookieOptions: { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' },
  getCsrfTokenFromRequest: (req) => req.headers['x-csrf-token'],
});
// v4 renamed generateToken -> generateCsrfToken; accept both.
const generateToken = csrf.generateCsrfToken || csrf.generateToken;
const { doubleCsrfProtection } = csrf;
if (!generateToken || !doubleCsrfProtection) {
  throw new Error('csrf-csrf API mismatch: expected generateCsrfToken + doubleCsrfProtection');
}

// Every visitor gets a random, httpOnly session id that binds their CSRF token.
function ensureSessionId(req, res, next) {
  if (!req.cookies) req.cookies = {};
  if (!req.cookies.ah_sid) {
    const sid = crypto.randomBytes(32).toString('hex');
    req.cookies.ah_sid = sid; // make it visible to downstream middleware now
    res.cookie('ah_sid', sid, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
  }
  next();
}

// --- Rate limiters ---
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

// --- NoSQL injection sanitizer (body only; Express-5 safe).
// Route params are length-capped strings used in exact matches, and query
// values pass through the `first()` helper — neither can inject operators. ---
const DANGEROUS = /^\$|^.*\./;
function cleanse(value) {
  if (Array.isArray(value)) return value.map(cleanse);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) {
      if (DANGEROUS.test(key)) continue;
      out[key] = cleanse(value[key]);
    }
    return out;
  }
  return value;
}
function sanitizeMiddleware(req, _res, next) {
  if (req.body) req.body = cleanse(req.body);
  next();
}

// Take the first value when a query param is repeated (?a=1&a=2).
function first(v) {
  return Array.isArray(v) ? v[0] : v;
}

function applySecurity(app) {
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: isProd ? undefined : false,
      crossOriginEmbedderPolicy: false,
    })
  );
  const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
  app.use(cors({ origin: origins, credentials: true }));
  app.use(generalLimiter);
  app.use(sanitizeMiddleware);
  app.use(ensureSessionId);
}

function csrfErrorHandler(err, _req, res, next) {
  if (err && (err.code === 'EBADCSRFTOKEN' || /csrf/i.test(String((err && err.message) || '')))) {
    return res.status(403).json({ error: 'Invalid CSRF token. Please refresh and try again.' });
  }
  return next(err);
}

module.exports = {
  applySecurity,
  generateToken,
  doubleCsrfProtection,
  writeLimiter,
  csrfErrorHandler,
  first,
};
