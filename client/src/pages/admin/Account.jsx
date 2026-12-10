import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminMe, adminChangePassword } from '../../lib/api.js';

const POLICY = [
  'At least 12 characters',
  'Uppercase, lowercase, number and symbol (e.g. !@#$%)',
  'No dictionary words like “password” or “abuja”',
  'Must not contain your username',
];

export default function Account() {
  const [required, setRequired] = useState(false);
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');
  const [reasons, setReasons] = useState([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    adminMe()
      .then((me) => setRequired(!!me.mustChange))
      .catch(() => {});
  }, []);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setError('');
    setReasons([]);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setReasons([]);
    if (form.next !== form.confirm) {
      setError('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await adminChangePassword(form.current, form.next);
      setDone(true);
    } catch (err) {
      setBusy(false);
      setError(err.message || 'Could not change password.');
      if (err.data && Array.isArray(err.data.reasons)) setReasons(err.data.reasons);
    }
  };

  if (done) {
    return (
      <div className="center">
        <div className="success-pop">✓</div>
        <h1 className="admin-h">Password updated</h1>
        <p className="lede">Your new password is live. The dashboard is unlocked.</p>
        <Link className="btn btn-primary" to="/admin">Go to overview</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="admin-h">Account</h1>
      {required && (
        <p className="server-error">Your current password doesn&apos;t meet the security policy — set a new one to unlock the dashboard.</p>
      )}
      <form className="form" onSubmit={onSubmit} noValidate>
        <label>
          Current password
          <input type="password" value={form.current} onChange={(e) => set('current', e.target.value)} autoComplete="current-password" />
        </label>
        <label>
          New password
          <input type="password" value={form.next} onChange={(e) => set('next', e.target.value)} autoComplete="new-password" />
        </label>
        <label>
          Confirm new password
          <input type="password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} autoComplete="new-password" />
        </label>
        <div className="policy-mini">
          <strong>Password policy</strong>
          <ul>
            {POLICY.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        {error && (
          <p className="server-error">
            {error}
            {reasons.length > 0 && (
              <ul>
                {reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
          </p>
        )}
        <button className="btn btn-primary btn-lg" disabled={busy}>
          {busy ? 'Saving…' : 'Change password'}
        </button>
      </form>
    </div>
  );
}
