import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getTours, submitInquiry } from '../lib/api.js';
import { useReveal } from '../hooks/useReveal.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Plan() {
  const [params] = useSearchParams();
  const [tours, setTours] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    contact: '',
    reachVia: 'both',
    type: params.get('type') || 'tour',
    tourSlug: params.get('tour') || '',
    spot: params.get('spot') || '',
    date: '',
    partySize: '2',
    message: '',
    website: '', // honeypot
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    getTours().then(setTours).catch(() => {});
  }, []);

  useReveal(1);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    // Bots fill the hidden field; humans never see it.
    if (form.website) {
      setStatus('done');
      return;
    }
    const local = {};
    if (form.name.trim().length < 2) local.name = 'Tell us your name.';
    if (!EMAIL_RE.test(form.email.trim())) local.email = 'Enter a valid email address.';
    if (form.reachVia !== 'email' && form.contact.trim().length < 3) {
      local.contact = 'Add your WhatsApp number, or choose email only.';
    }
    if (form.message.trim().length < 5) local.message = 'Tell us a little about your plan.';
    setErrors(local);
    if (Object.keys(local).length) return;
    setStatus('sending');
    try {
      await submitInquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        contact: form.contact.trim() || undefined,
        reachVia: form.reachVia,
        type: form.type,
        tourSlug: form.tourSlug || undefined,
        date: form.date || undefined,
        partySize: form.partySize || undefined,
        message: form.spot ? `[spot: ${form.spot}] ${form.message.trim()}` : form.message.trim(),
      });
      setStatus('done');
    } catch (err) {
      setStatus('idle');
      if (err.fields) {
        const mapped = {};
        Object.entries(err.fields).forEach(([k, v]) => { mapped[k] = v.msg || 'Check this field.'; });
        setErrors(mapped);
      } else {
        setServerError(err.message || 'Something went wrong. Please try again.');
      }
    }
  };

  if (status === 'done') {
    return (
      <div className="wrap page narrow center">
        <div className="success-pop">✓</div>
        <h1>You&apos;re on the list!</h1>
        <p className="lede">We&apos;ve received your request and will reach out shortly. Start picking your outfits — Abuja is waiting.</p>
        <a className="btn btn-primary" href="/spots">Keep exploring spots</a>
      </div>
    );
  }

  return (
    <div className="wrap page narrow">
      <p className="kicker" data-reveal>We plan, you explore</p>
      <h1 data-reveal>Plan your trip</h1>
      <p className="lede" data-reveal>Book a tour, plan a custom day, or talk business. We reply fast — usually within a day.</p>

      <form className="form" onSubmit={onSubmit} noValidate data-reveal>
        <div className="form-grid">
          <label>Your name*<input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Adaeze Okafor" autoComplete="name" />{errors.name && <em>{errors.name}</em>}</label>
          <label>Email*<input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" autoComplete="email" />{errors.email && <em>{errors.email}</em>}</label>
        </div>
        <div className="form-grid">
          <label>WhatsApp / phone number<input value={form.contact} onChange={(e) => set('contact', e.target.value)} placeholder="0803 000 0000" autoComplete="tel" />{errors.contact && <em>{errors.contact}</em>}</label>
          <label>I want to…
            <select value={form.type} onChange={(e) => set('type', e.target.value)}>
              <option value="tour">Book a tour</option>
              <option value="general">Plan a custom trip</option>
              <option value="business">Business / partnership</option>
            </select>
          </label>
        </div>
        <div className="reach-group">
          <span>Reach me via</span>
          <div className="reach-pills">
            {[['both', 'Email + WhatsApp'], ['email', 'Email only'], ['whatsapp', 'WhatsApp only']].map(([v, l]) => (
              <button key={v} type="button" className={form.reachVia === v ? 'pill active' : 'pill'} onClick={() => set('reachVia', v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        {form.type === 'tour' && (
          <label>Which tour?
            <select value={form.tourSlug} onChange={(e) => set('tourSlug', e.target.value)}>
              <option value="">Not sure yet</option>
              {tours.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}
            </select>
          </label>
        )}
        <div className="form-grid">
          <label>Preferred date<input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} /></label>
          <label>How many people?<input type="number" min="1" max="200" value={form.partySize} onChange={(e) => set('partySize', e.target.value)} /></label>
        </div>
        {form.spot && <p className="spot-flag">Linked spot: <strong>{form.spot}</strong></p>}
        <label>Tell us about your plan*<textarea rows="5" value={form.message} onChange={(e) => set('message', e.target.value)} placeholder="e.g. Food crawl for 4 on Saturday evening. One vegetarian, one very picky eater…" />{errors.message && <em>{errors.message}</em>}</label>
        <input type="text" className="hp" tabIndex="-1" autoComplete="off" value={form.website} onChange={(e) => set('website', e.target.value)} aria-hidden="true" />
        {serverError && <p className="server-error">{serverError}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send request'}
        </button>
        <p className="fine">Protected against spam and CSRF. We never share your details.</p>
      </form>
    </div>
  );
}
