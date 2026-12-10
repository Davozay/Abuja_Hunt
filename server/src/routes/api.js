const express = require('express');
const { body, validationResult } = require('express-validator');
const { isDbConnected } = require('../config/db');
const store = require('../lib/store');
const {
  generateToken,
  doubleCsrfProtection,
  writeLimiter,
  first,
} = require('../middleware/security');

const router = express.Router();

const CATEGORIES = [
  { slug: 'restaurants', label: 'Restaurants' },
  { slug: 'street-food', label: 'Street Food' },
  { slug: 'cafes', label: 'Cafés' },
  { slug: 'hotels', label: 'Hotels & Shortlets' },
  { slug: 'experiences', label: 'Experiences' },
  { slug: 'places', label: 'Places' },
  { slug: 'nightlife', label: 'Nightlife' },
];

router.get('/health', (_req, res) => {
  res.json({ ok: true, db: isDbConnected() ? 'mongodb' : 'memory' });
});

// CSRF token for the SPA (sets the csrf cookie + session cookie).
router.get('/csrf-token', (req, res) => {
  res.json({ csrfToken: generateToken(req, res) });
});

router.get('/categories', async (_req, res, next) => {
  try {
    const counts = await store.categoryCounts();
    res.json(CATEGORIES.map((c) => ({ ...c, count: counts[c.slug] || 0 })));
  } catch (err) {
    next(err);
  }
});

router.get('/areas', async (_req, res, next) => {
  try {
    res.json(await store.areaList());
  } catch (err) {
    next(err);
  }
});

router.get('/spots', async (req, res, next) => {
  try {
    const spots = await store.listSpots({
      category: first(req.query.category) || '',
      area: first(req.query.area) || '',
      q: String(first(req.query.q) || '').slice(0, 80),
      minRating: first(req.query.minRating) || '',
      featured: first(req.query.featured) === '1' || first(req.query.featured) === 'true',
      limit: first(req.query.limit) || 50,
    });
    res.json(spots);
  } catch (err) {
    next(err);
  }
});

router.get('/spots/:slug', async (req, res, next) => {
  try {
    const spot = await store.getSpot(String(req.params.slug).slice(0, 120));
    if (!spot) return res.status(404).json({ error: 'Spot not found' });
    res.json(spot);
  } catch (err) {
    next(err);
  }
});

router.get('/tours', async (_req, res, next) => {
  try {
    res.json(await store.listTours());
  } catch (err) {
    next(err);
  }
});

router.get('/tours/:slug', async (req, res, next) => {
  try {
    const tour = await store.getTour(String(req.params.slug).slice(0, 120));
    if (!tour) return res.status(404).json({ error: 'Tour not found' });
    res.json(tour);
  } catch (err) {
    next(err);
  }
});

const inquiryValidation = [
  body('name').trim().isLength({ min: 2, max: 80 }).escape(),
  body('email').trim().isEmail().normalizeEmail().isLength({ max: 120 }),
  body('reachVia').optional().isIn(['email', 'whatsapp', 'both']),
  body('contact')
    .trim()
    .custom((value, { req }) => {
      const via = req.body.reachVia || 'both';
      if (via !== 'email' && (!value || value.length < 3)) {
        throw new Error('Add your WhatsApp number, or choose email only.');
      }
      if (value && value.length > 40) throw new Error('Phone number is too long.');
      return true;
    })
    .escape(),
  body('type').optional().isIn(['tour', 'business', 'general']),
  body('tourSlug').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).escape(),
  body('date').optional({ values: 'falsy' }).trim().isLength({ max: 40 }).escape(),
  body('partySize').optional({ values: 'falsy' }).isInt({ min: 1, max: 200 }).toInt(),
  body('message').trim().isLength({ min: 5, max: 2000 }).escape(),
];

router.post('/inquiries', writeLimiter, doubleCsrfProtection, inquiryValidation, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ error: 'Please check your details.', fields: errors.mapped() });
    }
    const { name, contact, email, reachVia, type, tourSlug, date, partySize, message } = req.body;
    const saved = await store.createInquiry({
      name,
      contact: contact || '',
      email,
      reachVia: reachVia || 'both',
      type: type || 'general',
      tourSlug: tourSlug || '',
      date: date || '',
      partySize: partySize || undefined,
      message,
    });
    res.status(201).json({ ok: true, id: saved._id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
