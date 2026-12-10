const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const store = require('../lib/store');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('../lib/auth');
const { validatePassword } = require('../lib/password');
const { sendMfaCode } = require('../lib/mail');
const { doubleCsrfProtection, first } = require('../middleware/security');

const router = express.Router();
const isProd = process.env.NODE_ENV === 'production';
const JWT_SECRET = () => process.env.ADMIN_SECRET || 'dev-only-admin-secret-change-me!!';
const COOKIE = 'ah_admin';
const SESSION_TTL = 12 * 3600;
const MFA_CODE_TTL_MS = 10 * 60 * 1000;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many login attempts, try again later.' },
});

const mfaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many code attempts, try again later.' },
});

// Pending email-code challenges: jti -> { username, codeHash, expiresAt, attempts }
const challenges = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of challenges) if (v.expiresAt < now) challenges.delete(k);
}, 5 * 60 * 1000).unref?.();

function sha256hex(s) {
  return crypto.createHash('sha256').update(String(s)).digest('hex');
}

function safeEqualHex(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function maskEmail(email) {
  const [local, domain] = String(email).split('@');
  if (!local || !domain) return null;
  return `${local[0]}***@${domain}`;
}

function setSession(res, admin) {
  const token = signToken(
    { sub: String(admin._id || admin.username), username: admin.username },
    JWT_SECRET(),
    SESSION_TTL
  );
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: SESSION_TTL * 1000,
  });
}

function requireAdmin(req, res, next) {
  const payload = verifyToken(req.cookies && req.cookies[COOKIE], JWT_SECRET());
  // MFA tokens are step-up tokens, never sessions — reject them outright.
  if (!payload || !payload.sub || payload.purpose === 'mfa') {
    return res.status(401).json({ error: 'Not signed in.' });
  }
  // Forced-change tokens can only check identity and change the password.
  if (payload.mustChange && req.route?.path !== '/me' && req.route?.path !== '/password') {
    return res.status(403).json({ error: 'You must set a new password first.', mustChange: true });
  }
  req.admin = { id: payload.sub, username: payload.username, mustChange: !!payload.mustChange };
  next();
}

function check(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ error: 'Please check the highlighted fields.', fields: errors.mapped() });
  }
  next();
}

// ---------- Auth ----------
// Step 1: password. Inside the MFA grace window this signs straight in;
// otherwise it issues an email-code challenge (step 2).
router.post(
  '/login',
  loginLimiter,
  doubleCsrfProtection,
  [body('username').trim().isLength({ min: 2, max: 60 }), body('password').isLength({ min: 1, max: 200 })],
  check,
  async (req, res, next) => {
    try {
      const admin = await store.findAdmin(req.body.username);
      const ok = admin && (await verifyPassword(req.body.password, admin.passwordHash));
      if (!ok) return res.status(401).json({ error: 'Wrong username or password.' });

      if (admin.mustChangePassword) {
        const token = signToken(
          { sub: String(admin._id || admin.username), username: admin.username, mustChange: true },
          JWT_SECRET(),
          10 * 60
        );
        res.cookie(COOKIE, token, {
          httpOnly: true,
          sameSite: 'lax',
          secure: isProd,
          path: '/',
          maxAge: 10 * 60 * 1000,
        });
        return res.status(403).json({ error: 'You must set a new password first.', mustChange: true });
      }

      const g = parseInt(process.env.MFA_GRACE_MINUTES || '30', 10);
      const graceMs = (Number.isFinite(g) && g > 0 ? g : 30) * 60 * 1000;
      const lastMfa = admin.lastMfaAt ? new Date(admin.lastMfaAt).getTime() : 0;
      if (lastMfa && Date.now() - lastMfa < graceMs) {
        await store.setAdminFields(admin.username, { lastLoginAt: new Date(), lastMfaAt: new Date() });
        setSession(res, admin);
        return res.json({ ok: true, username: admin.username });
      }

      const code = String(crypto.randomInt(100000, 1000000));
      const jti = crypto.randomUUID();
      challenges.set(jti, {
        username: admin.username,
        codeHash: sha256hex(code),
        expiresAt: Date.now() + MFA_CODE_TTL_MS,
        attempts: 0,
      });
      const mfaToken = signToken(
        { sub: String(admin._id || admin.username), username: admin.username, purpose: 'mfa', jti },
        JWT_SECRET(),
        10 * 60
      );
      const emailTo = admin.email || process.env.ADMIN_EMAIL || '';
      const sent = emailTo ? (await sendMfaCode(emailTo, code)).sent : false;
      if (!sent) {
        console.log(`\n ── Abuja Hunt admin sign-in code: ${code} ──\n    (valid 10 min — set EMAIL_* + ADMIN_EMAIL in .env to email codes)\n`);
      }
      return res.json({
        mfaRequired: true,
        mfaToken,
        email: emailTo ? maskEmail(emailTo) : null,
        devMode: !sent,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Step 2: email code.
router.post(
  '/verify-mfa',
  mfaLimiter,
  doubleCsrfProtection,
  [body('mfaToken').isLength({ min: 10, max: 2000 }), body('code').trim().matches(/^[0-9]{6}$/)],
  check,
  async (req, res, next) => {
    try {
      const payload = verifyToken(req.body.mfaToken, JWT_SECRET());
      if (!payload || payload.purpose !== 'mfa' || !payload.jti) {
        return res.status(410).json({ error: 'Code expired. Log in again.' });
      }
      const ch = challenges.get(payload.jti);
      if (!ch || ch.expiresAt < Date.now()) {
        challenges.delete(payload.jti);
        return res.status(410).json({ error: 'Code expired. Log in again.' });
      }
      if (ch.attempts >= 5) {
        challenges.delete(payload.jti);
        return res.status(429).json({ error: 'Too many wrong codes. Log in again.' });
      }
      if (!safeEqualHex(sha256hex(req.body.code), ch.codeHash)) {
        ch.attempts += 1;
        if (ch.attempts >= 5) {
          challenges.delete(payload.jti);
          return res.status(429).json({ error: 'Too many wrong codes. Log in again.' });
        }
        return res.status(401).json({ error: 'Wrong code.', remaining: 5 - ch.attempts });
      }
      challenges.delete(payload.jti);
      const admin = await store.findAdmin(ch.username);
      if (!admin) return res.status(401).json({ error: 'Account not found.' });
      await store.setAdminFields(admin.username, { lastLoginAt: new Date(), lastMfaAt: new Date() });
      setSession(res, admin);
      res.json({ ok: true, username: admin.username });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/logout', doubleCsrfProtection, (_req, res) => {
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ username: req.admin.username, mustChange: req.admin.mustChange });
});

// Password change (also the forced-change escape hatch).
router.patch(
  '/password',
  requireAdmin,
  doubleCsrfProtection,
  [body('current').isLength({ min: 1, max: 200 }), body('next').isLength({ min: 1, max: 200 })],
  check,
  async (req, res, next) => {
    try {
      const admin = await store.findAdmin(req.admin.username);
      if (!admin) return res.status(401).json({ error: 'Account not found.' });
      const ok = await verifyPassword(req.body.current, admin.passwordHash);
      if (!ok) return res.status(401).json({ error: 'Current password is wrong.' });
      const reasons = validatePassword(req.body.next, admin.username);
      if (reasons.length) {
        return res.status(422).json({ error: 'Password does not meet the policy.', reasons });
      }
      if (await verifyPassword(req.body.next, admin.passwordHash)) {
        return res.status(422).json({ error: 'New password must be different.' });
      }
      await store.setAdminFields(admin.username, {
        passwordHash: await hashPassword(req.body.next),
        mustChangePassword: false,
        lastLoginAt: new Date(),
        lastMfaAt: new Date(),
      });
      const fresh = await store.findAdmin(admin.username);
      setSession(res, fresh || admin);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Stats + inquiries ----------
router.get('/stats', requireAdmin, async (_req, res, next) => {
  try {
    res.json(await store.stats());
  } catch (err) {
    next(err);
  }
});

router.get('/inquiries', requireAdmin, async (req, res, next) => {
  try {
    res.json(
      await store.listInquiries({
        status: first(req.query.status) || '',
        type: first(req.query.type) || '',
        limit: first(req.query.limit) || 100,
      })
    );
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/inquiries/:id',
  requireAdmin,
  doubleCsrfProtection,
  [body('status').isIn(['new', 'read', 'done'])],
  check,
  async (req, res, next) => {
    try {
      const updated = await store.updateInquiryStatus(String(req.params.id).slice(0, 60), req.body.status);
      if (!updated) return res.status(404).json({ error: 'Inquiry not found.' });
      res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Validation builders ----------
const CATS = ['restaurants', 'street-food', 'cafes', 'hotels', 'experiences', 'places', 'nightlife'];
const req = (isUpdate, field) => (isUpdate ? body(field).optional() : body(field));
const opt = (field) => body(field).optional({ values: 'falsy' });

const listRule = (v) =>
  (Array.isArray(v) ? v : String(v || '').split(','))
    .map((s) => String(s).trim())
    .filter(Boolean)
    .slice(0, 12);

const spotValidators = (isUpdate) => [
  req(isUpdate, 'name').trim().isLength({ min: 2, max: 120 }).escape(),
  opt('slug').trim().matches(/^[a-z0-9-]+$/).isLength({ max: 120 }),
  req(isUpdate, 'category').isIn(CATS),
  req(isUpdate, 'area').trim().isLength({ min: 2, max: 80 }).escape(),
  req(isUpdate, 'address').trim().isLength({ max: 200 }).escape(),
  req(isUpdate, 'description').trim().isLength({ min: 10, max: 5000 }).escape(),
  req(isUpdate, 'verdict').trim().isLength({ max: 500 }).escape(),
  req(isUpdate, 'rating').isFloat({ min: 0, max: 10 }).toFloat(),
  req(isUpdate, 'priceNote').trim().isLength({ max: 60 }).escape(),
  opt('priceLevel').isInt({ min: 1, max: 4 }).toInt(),
  req(isUpdate, 'tags').customSanitizer(listRule),
  opt('image').trim().isURL({ require_protocol: true, protocols: ['http', 'https'] }).isLength({ max: 500 }),
  body('featured').optional().isBoolean().toBoolean(),
  req(isUpdate, 'status').isIn(['published', 'draft']),
];

const tourValidators = (isUpdate) => [
  req(isUpdate, 'title').trim().isLength({ min: 2, max: 120 }).escape(),
  opt('slug').trim().matches(/^[a-z0-9-]+$/).isLength({ max: 120 }),
  req(isUpdate, 'tagline').trim().isLength({ max: 200 }).escape(),
  req(isUpdate, 'description').trim().isLength({ min: 10, max: 5000 }).escape(),
  req(isUpdate, 'duration').trim().isLength({ max: 60 }).escape(),
  req(isUpdate, 'groupSize').trim().isLength({ max: 60 }).escape(),
  req(isUpdate, 'price').trim().isLength({ max: 60 }).escape(),
  req(isUpdate, 'includes').customSanitizer(listRule),
  req(isUpdate, 'stops').customSanitizer(listRule),
  opt('image').trim().isURL({ require_protocol: true, protocols: ['http', 'https'] }).isLength({ max: 500 }),
  body('featured').optional().isBoolean().toBoolean(),
];

function pick(body, keys) {
  const out = {};
  keys.forEach((k) => {
    if (body[k] !== undefined) out[k] = body[k];
  });
  return out;
}

const SPOT_KEYS = ['name', 'slug', 'category', 'area', 'address', 'description', 'verdict', 'rating', 'priceNote', 'priceLevel', 'tags', 'image', 'featured', 'status'];
const TOUR_KEYS = ['title', 'slug', 'tagline', 'description', 'duration', 'groupSize', 'price', 'includes', 'stops', 'image', 'featured'];

// ---------- Spots ----------
router.get('/spots', requireAdmin, async (_req, res, next) => {
  try {
    res.json(await store.adminListSpots());
  } catch (err) {
    next(err);
  }
});

router.get('/spots/:slug', requireAdmin, async (req, res, next) => {
  try {
    const spot = await store.getSpotAny(String(req.params.slug).slice(0, 120));
    if (!spot) return res.status(404).json({ error: 'Spot not found.' });
    res.json(spot);
  } catch (err) {
    next(err);
  }
});

router.post('/spots', requireAdmin, doubleCsrfProtection, spotValidators(false), check, async (req, res, next) => {
  try {
    const created = await store.createSpot(pick(req.body, SPOT_KEYS));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/spots/:slug', requireAdmin, doubleCsrfProtection, spotValidators(true), check, async (req, res, next) => {
  try {
    const updated = await store.updateSpot(String(req.params.slug).slice(0, 120), pick(req.body, SPOT_KEYS));
    if (!updated) return res.status(404).json({ error: 'Spot not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/spots/:slug', requireAdmin, doubleCsrfProtection, async (req, res, next) => {
  try {
    const ok = await store.deleteSpot(String(req.params.slug).slice(0, 120));
    if (!ok) return res.status(404).json({ error: 'Spot not found.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ---------- Tours ----------
router.get('/tours', requireAdmin, async (_req, res, next) => {
  try {
    res.json(await store.adminListTours());
  } catch (err) {
    next(err);
  }
});

router.get('/tours/:slug', requireAdmin, async (req, res, next) => {
  try {
    const tour = await store.getTourAny(String(req.params.slug).slice(0, 120));
    if (!tour) return res.status(404).json({ error: 'Tour not found.' });
    res.json(tour);
  } catch (err) {
    next(err);
  }
});

router.post('/tours', requireAdmin, doubleCsrfProtection, tourValidators(false), check, async (req, res, next) => {
  try {
    const created = await store.createTour(pick(req.body, TOUR_KEYS));
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/tours/:slug', requireAdmin, doubleCsrfProtection, tourValidators(true), check, async (req, res, next) => {
  try {
    const updated = await store.updateTour(String(req.params.slug).slice(0, 120), pick(req.body, TOUR_KEYS));
    if (!updated) return res.status(404).json({ error: 'Tour not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/tours/:slug', requireAdmin, doubleCsrfProtection, async (req, res, next) => {
  try {
    const ok = await store.deleteTour(String(req.params.slug).slice(0, 120));
    if (!ok) return res.status(404).json({ error: 'Tour not found.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
