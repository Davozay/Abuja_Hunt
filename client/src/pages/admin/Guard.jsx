import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { adminMe } from '../../lib/api.js';

export default function AdminGuard() {
  const [state, setState] = useState('loading');
  const loc = useLocation();

  useEffect(() => {
    adminMe()
      .then((me) => setState(me && me.mustChange ? 'mustChange' : 'ok'))
      .catch((e) => setState(e.status === 401 ? 'denied' : 'error'));
  }, []);

  if (state === 'loading') {
    return (
      <div className="wrap page"><p>Checking session…</p></div>
    );
  }
  if (state === 'denied') return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  if (state === 'error') {
    return (
      <div className="wrap page">
        <h1>Can&apos;t reach the server.</h1>
        <p>Is the API running on port 5000?</p>
      </div>
    );
  }
  if (state === 'mustChange' && loc.pathname !== '/admin/account') {
    return <Navigate to="/admin/account" replace />;
  }
  return <Outlet />;
}
