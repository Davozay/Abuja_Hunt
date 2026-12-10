const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const store = require('../lib/store');
const { verifyPassword, signToken, verifyToken } = require('../lib/auth');
const { doubleCsrfProtection, first } = require('../middleware/security');

const router = express.Router();
const isProd = process.env.NODE_ENV === 'production';
const JWT_SECRET = () => process.env.ADMIN_SECRET || 'dev-only-admin-secret-change-me!!';
const COOKIE = 'ah_admin';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many login attempts, try again later.' },
});

function requireAdmin(req, res, next) {
  const payload = verifyToken(req.cookies && req.cookies[COOKIE], JWT_SECRET());
  if (!payload || !payload.sub) return res.status(401).json({ error: 'Not signed in.' });
  req.admin = { id: payload.sub, username: payload.username };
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
      const token = signToken(
        { sub: String(admin._id || admin.username), username: admin.username },
        JWT_SECRET(),
        12 * 3600
      );
      res.cookie(COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        path: '/',
        maxAge: 12 * 3600 * 1000,
      });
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
  res.json({ username: req.admin.username });
});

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
