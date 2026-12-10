import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { adminLogout } from '../../lib/api.js';

const LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/inquiries', label: 'Inquiries' },
  { to: '/admin/spots', label: 'Spots' },
  { to: '/admin/tours', label: 'Tours' },
  { to: '/admin/account', label: 'Account' },
];

const IDLE_MS = 10 * 60 * 1000;

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const logout = async (idle) => {
    try {
      await adminLogout();
    } catch {
      /* session already gone */
    }
    navigate('/admin/login', idle ? { state: { idle: true } } : undefined);
  };

  // Idle lock: 10 minutes without activity signs the admin out.
  useEffect(() => {
    let t;
    const fire = () => {
      (async () => {
        try {
          await adminLogout();
        } catch {
          /* ignore */
        }
        navigate('/admin/login', { state: { idle: true } });
      })();
    };
    const reset = () => {
      clearTimeout(t);
      t = setTimeout(fire, IDLE_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(t);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [navigate, location.pathname]);

  return (
    <div className="wrap page admin-shell">
      <aside className="admin-side">
        <p className="admin-title">Hunt HQ</p>
        <nav>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'admin-link active' : 'admin-link')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/" className="admin-link">View site ↗</Link>
          <button className="admin-link as-btn" onClick={() => logout(false)}>Log out</button>
        </div>
      </aside>
      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  );
}
