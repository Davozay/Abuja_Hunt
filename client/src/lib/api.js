const API = '/api';
let csrfToken = null;

async function getCsrfToken(force = false) {
  if (csrfToken && !force) return csrfToken;
  const res = await fetch(`${API}/csrf-token`, { credentials: 'include' });
  if (!res.ok) throw new Error('Could not start a secure session');
  const data = await res.json();
  csrfToken = data.csrfToken;
  return csrfToken;
}

export async function apiGet(path) {
  const res = await fetch(`${API}${path}`, { credentials: 'include' });
  if (!res.ok) {
    const err = new Error('Request failed');
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function apiMutate(method, path, body, retried = false) {
  const token = await getCsrfToken(retried);
  const res = await fetch(`${API}${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': token },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 403 && !retried) return apiMutate(method, path, body, true);
  if (res.status === 204) return { ok: true };
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.fields = data.fields;
    err.data = data;
    throw err;
  }
  return data;
}

export const apiPost = (path, body) => apiMutate('POST', path, body);
export const apiPatch = (path, body) => apiMutate('PATCH', path, body);
export const apiDelete = (path) => apiMutate('DELETE', path);

export const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop';

export function imgFallback(e) {
  e.currentTarget.onerror = null;
  e.currentTarget.src = FALLBACK_IMG;
}

export const getSpots = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v != null) q.set(k, v);
  });
  return apiGet(`/spots?${q.toString()}`);
};
export const getSpot = (slug) => apiGet(`/spots/${encodeURIComponent(slug)}`);
export const getTours = () => apiGet('/tours');
export const getCategories = () => apiGet('/categories');
export const getAreas = () => apiGet('/areas');
export const submitInquiry = (payload) => apiPost('/inquiries', payload);

// ---------- Admin ----------
export const adminLogin = (username, password) => apiPost('/admin/login', { username, password });
export const adminLogout = () => apiPost('/admin/logout', {});
export const adminMe = () => apiGet('/admin/me');
export const adminVerifyMfa = (mfaToken, code) => apiPost('/admin/verify-mfa', { mfaToken, code });
export const adminChangePassword = (current, next) => apiPatch('/admin/password', { current, next });
export const getStats = () => apiGet('/admin/stats');
export const getAdminInquiries = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== '' && v != null) q.set(k, v);
  });
  return apiGet(`/admin/inquiries?${q.toString()}`);
};
export const setInquiryStatus = (id, status) => apiPatch(`/admin/inquiries/${id}`, { status });
export const getAdminSpots = () => apiGet('/admin/spots');
export const getAdminSpot = (slug) => apiGet(`/admin/spots/${encodeURIComponent(slug)}`);
export const createSpot = (payload) => apiPost('/admin/spots', payload);
export const updateSpot = (slug, payload) => apiPatch(`/admin/spots/${encodeURIComponent(slug)}`, payload);
export const deleteSpot = (slug) => apiDelete(`/admin/spots/${encodeURIComponent(slug)}`);
export const getAdminTours = () => apiGet('/admin/tours');
export const getAdminTour = (slug) => apiGet(`/admin/tours/${encodeURIComponent(slug)}`);
export const createTour = (payload) => apiPost('/admin/tours', payload);
export const updateTour = (slug, payload) => apiPatch(`/admin/tours/${encodeURIComponent(slug)}`, payload);
export const deleteTour = (slug) => apiDelete(`/admin/tours/${encodeURIComponent(slug)}`);

export const CATEGORY_LABELS = {
  restaurants: 'Restaurants',
  'street-food': 'Street Food',
  cafes: 'Cafés',
  hotels: 'Hotels & Shortlets',
  experiences: 'Experiences',
  places: 'Places',
  nightlife: 'Nightlife',
};

export const categoryLabel = (slug) => CATEGORY_LABELS[slug] || slug;
