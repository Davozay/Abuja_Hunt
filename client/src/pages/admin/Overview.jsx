import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats, getAdminInquiries, categoryLabel } from '../../lib/api.js';

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    getStats().then(setStats).catch(() => {});
    getAdminInquiries({ status: 'new', limit: 5 }).then(setRecent).catch(() => {});
  }, []);

  if (!stats) return <p>Loading dashboard…</p>;

  return (
    <div>
      <h1 className="admin-h">Overview</h1>
      <div className="stat-cards">
        <div className="stat-card"><strong>{stats.spots}</strong><span>spots ({stats.published} live)</span></div>
        <div className="stat-card"><strong>{stats.tours}</strong><span>tours</span></div>
        <div className="stat-card"><strong>{stats.inquiries}</strong><span>inquiries total</span></div>
        <div className="stat-card hot"><strong>{stats.newInquiries}</strong><span>need a reply</span></div>
      </div>

      <div className="admin-panels">
        <div className="admin-panel">
          <div className="admin-panel-head">
            <h2>New inquiries</h2>
            <Link to="/admin/inquiries">View all →</Link>
          </div>
          {recent.length === 0 ? (
            <p className="muted">Inbox zero. Go touch grass. 🌿</p>
          ) : (
            recent.map((q) => (
              <div key={q._id} className="inq-mini">
                <div><strong>{q.name}</strong> <span className="badge">{q.type}</span></div>
                <p>{q.message.slice(0, 110)}{q.message.length > 110 ? '…' : ''}</p>
              </div>
            ))
          )}
        </div>
        <div className="admin-panel">
          <div className="admin-panel-head"><h2>Spots by category</h2></div>
          <div className="cat-counts">
            {Object.entries(stats.byCategory || {}).map(([cat, n]) => (
              <div key={cat} className="cat-count"><span>{categoryLabel(cat)}</span><strong>{n}</strong></div>
            ))}
          </div>
          <div className="admin-quick">
            <Link to="/admin/spots/new" className="btn btn-primary">+ New spot</Link>
            <Link to="/admin/tours/new" className="btn btn-dark">+ New tour</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
