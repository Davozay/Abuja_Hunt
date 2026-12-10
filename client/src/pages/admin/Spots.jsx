import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminSpots, updateSpot, deleteSpot, categoryLabel } from '../../lib/api.js';

export default function Spots() {
  const [spots, setSpots] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getAdminSpots()
      .then(setSpots)
      .catch(() => setSpots([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const toggle = async (spot, key) => {
    try {
      const value = key === 'featured' ? String(!spot.featured) : spot.status === 'published' ? 'draft' : 'published';
      const updated = await updateSpot(spot.slug, { [key]: value });
      setSpots((list) => list.map((x) => (x.slug === spot.slug ? updated : x)));
    } catch {
      alert('Could not update. Try again.');
    }
  };

  const remove = async (spot) => {
    if (!window.confirm(`Delete "${spot.name}"? This cannot be undone.`)) return;
    try {
      await deleteSpot(spot.slug);
      setSpots((list) => list.filter((x) => x.slug !== spot.slug));
    } catch {
      alert('Could not delete. Try again.');
    }
  };

  return (
    <div>
      <div className="admin-head-row">
        <h1 className="admin-h">Spots</h1>
        <Link to="/admin/spots/new" className="btn btn-primary">+ New spot</Link>
      </div>
      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Spot</th><th>Category</th><th>Rating</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {spots.map((s) => (
                <tr key={s.slug}>
                  <td>
                    <strong>{s.name}</strong>
                    <span className="muted"> · {s.area}</span>
                    {s.featured && <span className="badge b-feat">pick</span>}
                  </td>
                  <td>{categoryLabel(s.category)}</td>
                  <td>{Number(s.rating).toFixed(1)}</td>
                  <td>
                    <button className={`badge b-${s.status === 'published' ? 'pub' : 'draft'} as-btn`} onClick={() => toggle(s, 'status')} title="Toggle live/draft">
                      {s.status === 'published' ? 'live' : 'draft'}
                    </button>
                  </td>
                  <td className="row-actions">
                    <button className="btn btn-sm" onClick={() => toggle(s, 'featured')} title="Toggle hunt pick">
                      {s.featured ? '★' : '☆'}
                    </button>
                    <Link className="btn btn-sm" to={`/admin/spots/${s.slug}/edit`}>Edit</Link>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(s)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
