import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { adminLogout } from '../../lib/api.js';

const LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/inquiries', label: 'Inquiries' },
  { to: '/admin/spots', label: 'Spots' },
  { to: '/admin/tours', label: 'Tours' },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  const logout = async () => {
    try {
      await adminLogout();
    } catch {
      /* session already gone */
    }
    navigate('/admin/login');
  };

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
          <button className="admin-link as-btn" onClick={logout}>Log out</button>
        </div>
      </aside>
      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  );
}
