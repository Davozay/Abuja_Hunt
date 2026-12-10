// Data layer: uses MongoDB when connected, otherwise in-memory seed data
// so the app always runs (even before Mongo is installed).
const seedSpots = require('../../data/seedSpots');
const seedTours = require('../../data/seedTours');
const { isDbConnected } = require('../config/db');
const Spot = require('../models/Spot');
const Tour = require('../models/Tour');
const Inquiry = require('../models/Inquiry');

const memSpots = [...seedSpots];
const memTours = [...seedTours];
const memInquiries = [];

function matchSpot(s, { category, area, q, minRating, featured }) {
  if (s.status && s.status !== 'published') return false;
  if (category && s.category !== category) return false;
  if (area && s.area !== area) return false;
  if (featured && !s.featured) return false;
  if (minRating && Number(s.rating) < Number(minRating)) return false;
  if (q) {
    const hay = `${s.name} ${s.description} ${s.area} ${(s.tags || []).join(' ')}`.toLowerCase();
    if (!hay.includes(String(q).toLowerCase())) return false;
  }
  return true;
}

async function listSpots(filters = {}) {
  const limit = Math.min(Math.max(parseInt(filters.limit, 10) || 50, 1), 100);
  if (isDbConnected()) {
    const query = { status: 'published' };
    if (filters.category) query.category = filters.category;
    if (filters.area) query.area = filters.area;
    if (filters.featured) query.featured = true;
    if (filters.minRating) query.rating = { $gte: Number(filters.minRating) };
    if (filters.q) {
      const rx = new RegExp(String(filters.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: rx }, { description: rx }, { area: rx }, { tags: rx }];
    }
    return Spot.find(query).sort({ featured: -1, rating: -1 }).limit(limit).lean();
  }
  return memSpots.filter((s) => matchSpot(s, filters)).slice(0, limit);
}

async function getSpot(slug) {
  if (isDbConnected()) return Spot.findOne({ slug, status: 'published' }).lean();
  return memSpots.find((s) => s.slug === slug) || null;
}

async function listTours() {
  if (isDbConnected()) return Tour.find({}).sort({ featured: -1 }).lean();
  return [...memTours];
}

async function getTour(slug) {
  if (isDbConnected()) return Tour.findOne({ slug }).lean();
  return memTours.find((t) => t.slug === slug) || null;
}

async function categoryCounts() {
  const spots = isDbConnected() ? await Spot.find({ status: 'published' }).lean() : memSpots;
  const counts = {};
  for (const s of spots) counts[s.category] = (counts[s.category] || 0) + 1;
  return counts;
}

async function areaList() {
  const spots = isDbConnected() ? await Spot.find({ status: 'published' }).lean() : memSpots;
  return [...new Set(spots.map((s) => s.area))].sort();
}

async function createInquiry(doc) {
  if (isDbConnected()) {
    const saved = await Inquiry.create(doc);
    return saved.toObject();
  }
  const record = { _id: `mem-${Date.now()}`, ...doc, status: 'new', createdAt: new Date() };
  memInquiries.push(record);
  return record;
}

// ---------------- Admin ----------------
const Admin = require('../models/Admin');
const { hashPassword } = require('./auth');
const { validatePassword } = require('./password');

const memAdmins = [];

async function ensureAdmin(username, plainPassword, email = '') {
  if (!username || !plainPassword) return null;
  if (isDbConnected()) {
    const existing = await Admin.findOne({ username }).lean();
    if (existing) return existing;
    const weak = validatePassword(plainPassword, username).length > 0;
    if (weak) console.warn(`[admin] Initial password for "${username}" is weak — a change will be required at first login.`);
    return Admin.create({
      username,
      passwordHash: await hashPassword(plainPassword),
      email,
      mustChangePassword: weak,
    });
  }
  let admin = memAdmins.find((a) => a.username === username);
  if (!admin) {
    const weak = validatePassword(plainPassword, username).length > 0;
    if (weak) console.warn(`[admin] Initial password for "${username}" is weak — a change will be required at first login.`);
    admin = {
      _id: `admin-${username}`,
      username,
      passwordHash: await hashPassword(plainPassword),
      email,
      mustChangePassword: weak,
      lastLoginAt: null,
      lastMfaAt: null,
    };
    memAdmins.push(admin);
  }
  return admin;
}

async function findAdmin(username) {
  if (isDbConnected()) return Admin.findOne({ username }).lean();
  return memAdmins.find((a) => a.username === username) || null;
}

async function setAdminFields(username, fields) {
  if (isDbConnected()) {
    return Admin.findOneAndUpdate({ username }, { $set: fields }, { new: true }).lean();
  }
  const admin = memAdmins.find((a) => a.username === username);
  if (!admin) return null;
  Object.assign(admin, fields);
  return admin;
}

function slugify(text) {
  return (
    String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) ||
    'item'
  );
}

async function spotSlugTaken(slug) {
  if (isDbConnected()) return !!(await Spot.findOne({ slug }).lean());
  return memSpots.some((s) => s.slug === slug);
}

async function tourSlugTaken(slug) {
  if (isDbConnected()) return !!(await Tour.findOne({ slug }).lean());
  return memTours.some((t) => t.slug === slug);
}

async function uniqueSlug(base, takenFn) {
  const root = slugify(base);
  let slug = root;
  let i = 2;
  while (await takenFn(slug)) slug = `${root}-${i++}`;
  return slug;
}

function conflict(message) {
  const err = new Error(message);
  err.status = 409;
  return err;
}

async function adminListSpots() {
  if (isDbConnected()) return Spot.find({}).sort({ updatedAt: -1 }).lean();
  return [...memSpots];
}

async function getSpotAny(slug) {
  if (isDbConnected()) return Spot.findOne({ slug }).lean();
  return memSpots.find((s) => s.slug === slug) || null;
}

async function createSpot(data) {
  const slug = data.slug ? slugify(data.slug) : await uniqueSlug(data.name, spotSlugTaken);
  if (await spotSlugTaken(slug)) throw conflict('That slug is already taken.');
  const doc = { ...data, slug };
  if (isDbConnected()) return (await Spot.create(doc)).toObject();
  const rec = { ...doc, createdAt: new Date(), updatedAt: new Date() };
  memSpots.unshift(rec);
  return rec;
}

async function updateSpot(slug, patch) {
  const { slug: _ignored, ...rest } = patch;
  if (isDbConnected()) return Spot.findOneAndUpdate({ slug }, rest, { new: true }).lean();
  const rec = memSpots.find((s) => s.slug === slug);
  if (!rec) return null;
  Object.assign(rec, rest, { updatedAt: new Date() });
  return rec;
}

async function deleteSpot(slug) {
  if (isDbConnected()) return (await Spot.deleteOne({ slug })).deletedCount > 0;
  const i = memSpots.findIndex((s) => s.slug === slug);
  if (i === -1) return false;
  memSpots.splice(i, 1);
  return true;
}

async function adminListTours() {
  if (isDbConnected()) return Tour.find({}).sort({ updatedAt: -1 }).lean();
  return [...memTours];
}

async function getTourAny(slug) {
  if (isDbConnected()) return Tour.findOne({ slug }).lean();
  return memTours.find((t) => t.slug === slug) || null;
}

async function createTour(data) {
  const slug = data.slug ? slugify(data.slug) : await uniqueSlug(data.title, tourSlugTaken);
  if (await tourSlugTaken(slug)) throw conflict('That slug is already taken.');
  const doc = { ...data, slug };
  if (isDbConnected()) return (await Tour.create(doc)).toObject();
  const rec = { ...doc, createdAt: new Date(), updatedAt: new Date() };
  memTours.unshift(rec);
  return rec;
}

async function updateTour(slug, patch) {
  const { slug: _ignored, ...rest } = patch;
  if (isDbConnected()) return Tour.findOneAndUpdate({ slug }, rest, { new: true }).lean();
  const rec = memTours.find((t) => t.slug === slug);
  if (!rec) return null;
  Object.assign(rec, rest, { updatedAt: new Date() });
  return rec;
}

async function deleteTour(slug) {
  if (isDbConnected()) return (await Tour.deleteOne({ slug })).deletedCount > 0;
  const i = memTours.findIndex((t) => t.slug === slug);
  if (i === -1) return false;
  memTours.splice(i, 1);
  return true;
}

async function listInquiries({ status, type, limit } = {}) {
  const lim = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 200);
  if (isDbConnected()) {
    const q = {};
    if (status) q.status = status;
    if (type) q.type = type;
    return Inquiry.find(q).sort({ createdAt: -1 }).limit(lim).lean();
  }
  return memInquiries
    .filter((x) => (!status || x.status === status) && (!type || x.type === type))
    .slice(0, lim);
}

async function updateInquiryStatus(id, status) {
  if (isDbConnected()) {
    try {
      return await Inquiry.findByIdAndUpdate(id, { status }, { new: true }).lean();
    } catch {
      return null;
    }
  }
  const rec = memInquiries.find((x) => x._id === id);
  if (!rec) return null;
  rec.status = status;
  return rec;
}

async function stats() {
  const spots = isDbConnected() ? await Spot.find({}).lean() : memSpots;
  const tours = isDbConnected() ? await Tour.find({}).lean() : memTours;
  const inquiries = isDbConnected() ? await Inquiry.find({}).lean() : memInquiries;
  const byCategory = {};
  spots.forEach((s) => {
    byCategory[s.category] = (byCategory[s.category] || 0) + 1;
  });
  return {
    spots: spots.length,
    published: spots.filter((s) => !s.status || s.status === 'published').length,
    tours: tours.length,
    inquiries: inquiries.length,
    newInquiries: inquiries.filter((i) => i.status === 'new').length,
    byCategory,
  };
}

module.exports = {
  listSpots,
  getSpot,
  listTours,
  getTour,
  categoryCounts,
  areaList,
  createInquiry,
  ensureAdmin,
  findAdmin,
  setAdminFields,
  adminListSpots,
  getSpotAny,
  createSpot,
  updateSpot,
  deleteSpot,
  adminListTours,
  getTourAny,
  createTour,
  updateTour,
  deleteTour,
  listInquiries,
  updateInquiryStatus,
  stats,
};
