import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getAdminSpot, createSpot, updateSpot, getCategories, imgFallback } from '../../lib/api.js';

const EMPTY = {
  name: '', slug: '', category: 'restaurants', area: '', address: '',
  description: '', verdict: '', rating: '8', priceNote: '', priceLevel: '2',
  tags: '', image: '', featured: false, status: 'published',
};

export default function SpotForm() {
  const { slug } = useParams();
  const editing = Boolean(slug);
  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!editing) return;
    getAdminSpot(slug)
      .then((s) => setForm({
        name: s.name || '', slug: s.slug || '', category: s.category || 'restaurants',
        area: s.area || '', address: s.address || '', description: s.description || '',
        verdict: s.verdict || '', rating: String(s.rating ?? '8'), priceNote: s.priceNote || '',
        priceLevel: String(s.priceLevel ?? '2'), tags: (s.tags || []).join(', '),
        image: s.image || '', featured: !!s.featured, status: s.status || 'published',
      }))
      .catch(() => setServerError('Spot not found.'));
  }, [slug, editing]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setBusy(true);
    const payload = {
      ...form,
      slug: editing ? undefined : form.slug.trim() || undefined,
      rating: String(form.rating),
      priceLevel: String(form.priceLevel),
      featured: String(form.featured),
    };
    if (editing) delete payload.slug;
    try {
      if (editing) await updateSpot(slug, payload);
      else await createSpot(payload);
      navigate('/admin/spots');
    } catch (err) {
      setBusy(false);
      if (err.fields) {
        const mapped = {};
        Object.entries(err.fields).forEach(([k, v]) => { mapped[k] = v.msg || 'Check this field.'; });
        setErrors(mapped);
      } else {
        setServerError(err.message || 'Save failed.');
      }
    }
  };

  return (
    <div>
      <Link to="/admin/spots" className="back">← All spots</Link>
      <h1 className="admin-h">{editing ? 'Edit spot' : 'New spot'}</h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        <div className="form-grid">
          <label>Name*<input value={form.name} onChange={(e) => set('name', e.target.value)} />{errors.name && <em>{errors.name}</em>}</label>
          <label>Slug (blank = auto){editing ? <input value={form.slug} disabled /> : <input value={form.slug} onChange={(e) => set('slug', e.target.value)} placeholder="nephews-pizza" />}{errors.slug && <em>{errors.slug}</em>}</label>
        </div>
        <div className="form-grid">
          <label>Category*<select value={form.category} onChange={(e) => set('category', e.target.value)}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}</select>{errors.category && <em>{errors.category}</em>}</label>
          <label>Area*<input value={form.area} onChange={(e) => set('area', e.target.value)} placeholder="Wuse 2" />{errors.area && <em>{errors.area}</em>}</label>
        </div>
        <label>Address<input value={form.address} onChange={(e) => set('address', e.target.value)} />{errors.address && <em>{errors.address}</em>}</label>
        <label>Review / description*<textarea rows="4" value={form.description} onChange={(e) => set('description', e.target.value)} />{errors.description && <em>{errors.description}</em>}</label>
        <label>Hunt verdict<input value={form.verdict} onChange={(e) => set('verdict', e.target.value)} placeholder="One-line take…" />{errors.verdict && <em>{errors.verdict}</em>}</label>
        <div className="form-grid">
          <label>Rating (0–10)*<input type="number" min="0" max="10" step="0.5" value={form.rating} onChange={(e) => set('rating', e.target.value)} />{errors.rating && <em>{errors.rating}</em>}</label>
          <label>Price note<input value={form.priceNote} onChange={(e) => set('priceNote', e.target.value)} placeholder="₦17,000" />{errors.priceNote && <em>{errors.priceNote}</em>}</label>
        </div>
        <div className="form-grid">
          <label>Price level<select value={form.priceLevel} onChange={(e) => set('priceLevel', e.target.value)}><option value="1">₦ budget</option><option value="2">₦₦ mid</option><option value="3">₦₦₦ pricey</option><option value="4">₦₦₦₦ luxury</option></select>{errors.priceLevel && <em>{errors.priceLevel}</em>}</label>
          <label>Status<select value={form.status} onChange={(e) => set('status', e.target.value)}><option value="published">Live</option><option value="draft">Draft</option></select>{errors.status && <em>{errors.status}</em>}</label>
        </div>
        <label>Tags (comma separated)<input value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="pizza, date-night, wuse-2" /></label>
        <label>Image URL<input value={form.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" />{errors.image && <em>{errors.image}</em>}</label>
        {form.image && <img className="img-preview" src={form.image} alt="" onError={imgFallback} />}
        <label className="check-row"><input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} /> Hunt pick (featured on homepage)</label>
        {serverError && <p className="server-error">{serverError}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create spot'}</button>
      </form>
    </div>
  );
}
