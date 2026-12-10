import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { getAdminTour, createTour, updateTour, imgFallback } from '../../lib/api.js';

const EMPTY = {
  title: '', slug: '', tagline: '', description: '', duration: '',
  groupSize: '', price: '', includes: '', stops: '', image: '', featured: false,
};

export default function TourForm() {
  const { slug } = useParams();
  const editing = Boolean(slug);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!editing) return;
    getAdminTour(slug)
      .then((t) => setForm({
        title: t.title || '', slug: t.slug || '', tagline: t.tagline || '',
        description: t.description || '', duration: t.duration || '',
        groupSize: t.groupSize || '', price: t.price || '',
        includes: (t.includes || []).join(', '), stops: (t.stops || []).join(', '),
        image: t.image || '', featured: !!t.featured,
      }))
      .catch(() => setServerError('Tour not found.'));
  }, [slug, editing]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setBusy(true);
    const payload = { ...form, slug: editing ? undefined : form.slug.trim() || undefined, featured: String(form.featured) };
    if (editing) delete payload.slug;
    try {
      if (editing) await updateTour(slug, payload);
      else await createTour(payload);
      navigate('/admin/tours');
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
      <Link to="/admin/tours" className="back">← All tours</Link>
      <h1 className="admin-h">{editing ? 'Edit tour' : 'New tour'}</h1>
      <form className="form" onSubmit={onSubmit} noValidate>
        <div className="form-grid">
          <label>Title*<input value={form.title} onChange={(e) => set('title', e.target.value)} />{errors.title && <em>{errors.title}</em>}</label>
          <label>Slug (blank = auto){editing ? <input value={form.slug} disabled /> : <input value={form.slug} onChange={(e) => set('slug', e.target.value)} />}{errors.slug && <em>{errors.slug}</em>}</label>
        </div>
        <label>Tagline<input value={form.tagline} onChange={(e) => set('tagline', e.target.value)} />{errors.tagline && <em>{errors.tagline}</em>}</label>
        <label>Description*<textarea rows="4" value={form.description} onChange={(e) => set('description', e.target.value)} />{errors.description && <em>{errors.description}</em>}</label>
        <div className="form-grid">
          <label>Duration<input value={form.duration} onChange={(e) => set('duration', e.target.value)} placeholder="5 hours (evening)" />{errors.duration && <em>{errors.duration}</em>}</label>
          <label>Group size<input value={form.groupSize} onChange={(e) => set('groupSize', e.target.value)} placeholder="2 – 12 people" />{errors.groupSize && <em>{errors.groupSize}</em>}</label>
        </div>
        <label>Price<input value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="₦45,000 / person" />{errors.price && <em>{errors.price}</em>}</label>
        <label>Stops (comma separated)<input value={form.stops} onChange={(e) => set('stops', e.target.value)} />{errors.stops && <em>{errors.stops}</em>}</label>
        <label>Included (comma separated)<input value={form.includes} onChange={(e) => set('includes', e.target.value)} />{errors.includes && <em>{errors.includes}</em>}</label>
        <label>Image URL<input value={form.image} onChange={(e) => set('image', e.target.value)} placeholder="https://…" />{errors.image && <em>{errors.image}</em>}</label>
        {form.image && <img className="img-preview" src={form.image} alt="" onError={imgFallback} />}
        <label className="check-row"><input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} /> Featured tour</label>
        {serverError && <p className="server-error">{serverError}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create tour'}</button>
      </form>
    </div>
  );
}
