import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { adminLogin, adminVerifyMfa } from '../../lib/api.js';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('login');
  const [mfa, setMfa] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state && location.state.from) || '/admin';
  const idle = location.state && location.state.idle;

  const onLogin = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await adminLogin(username.trim(), password);
      if (res.mfaRequired) {
        setMfa(res);
        setStep('mfa');
        setBusy(false);
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setBusy(false);
      if (err.status === 403 && err.data && err.data.mustChange) {
        navigate('/admin/account', { replace: true });
        return;
      }
      setError(err.message || 'Login failed.');
    }
  };

  const onVerify = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[0-9]{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code.');
      return;
    }
    setBusy(true);
    try {
      await adminVerifyMfa(mfa.mfaToken, code.trim());
      navigate(from, { replace: true });
    } catch (err) {
      setBusy(false);
      if (err.status === 410) {
        setStep('login');
        setMfa(null);
        setCode('');
        setError('Code expired. Log in again to get a fresh one.');
        return;
      }
      setError(err.message || 'Verification failed.');
    }
  };

  return (
    <div className="wrap page narrow center">
      <p className="kicker">Restricted area</p>
      <h1>{step === 'mfa' ? 'Check your email' : 'Admin login'}</h1>

      {idle && step === 'login' && (
        <p className="server-error">Signed out after 10 minutes of inactivity.</p>
      )}

      {step === 'login' ? (
        <form className="form" onSubmit={onLogin}>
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
          <p className="fine">If it&apos;s been a while, we&apos;ll email you a confirmation code next.</p>
        </form>
      ) : (
        <form className="form" onSubmit={onVerify}>
          <p className="mfa-sub">
            {mfa.devMode ? (
              <>Mail isn&apos;t configured — the code is printed in the <strong>server terminal</strong>.</>
            ) : (
              <>We sent a 6-digit code to <strong>{mfa.email || 'your email'}</strong>. It expires in 10 minutes.</>
            )}
          </p>
          <label>
            Code
            <input
              className="code-input"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="••••••"
              autoFocus
            />
          </label>
          {error && <p className="server-error">{error}</p>}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Verifying…' : 'Verify & sign in'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => { setStep('login'); setMfa(null); setCode(''); setError(''); }}
          >
            Back to login
          </button>
        </form>
      )}
      <p style={{ marginTop: '1rem' }}><Link to="/">← Back to site</Link></p>
    </div>
  );
}
