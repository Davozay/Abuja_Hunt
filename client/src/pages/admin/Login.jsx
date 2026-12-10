import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { adminLogin } from '../../lib/api.js';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state && location.state.from) || '/admin';

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await adminLogin(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed.');
      setBusy(false);
    }
  };

  return (
    <div className="wrap page narrow center">
      <p className="kicker">Restricted area</p>
      <h1>Admin login</h1>
      <form className="form" onSubmit={onSubmit}>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        {error && <p className="server-error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="fine">Default dev login is <code>admin</code> / <code>abuja-hunt-admin</code> — change it in <code>server/.env</code>.</p>
      </form>
      <p style={{ marginTop: '1rem' }}><Link to="/">← Back to site</Link></p>
    </div>
  );
}
