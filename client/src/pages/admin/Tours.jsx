import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminTours, updateTour, deleteTour } from '../../lib/api.js';

export default function Tours() {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminTours()
      .then(setTours)
      .catch(() => setTours([]))
      .finally(() => setLoading(false));
  }, []);

  const toggleFeat = async (tour) => {
    try {
      const updated = await updateTour(tour.slug, { featured: String(!tour.featured) });
      setTours((list) => list.map((x) => (x.slug === tour.slug ? updated : x)));
    } catch {
      alert('Could not update. Try again.');
    }
  };

  const remove = async (tour) => {
    if (!window.confirm(`Delete "${tour.title}"? This cannot be undone.`)) return;
    try {
      await deleteTour(tour.slug);
      setTours((list) => list.filter((x) => x.slug !== tour.slug));
    } catch {
      alert('Could not delete. Try again.');
    }
  };

  return (
    <div>
      <div className="admin-head-row">
        <h1 className="admin-h">Tours</h1>
        <Link to="/admin/tours/new" className="btn btn-primary">+ New tour</Link>
      </div>
      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Tour</th><th>Duration</th><th>Price</th><th></th></tr>
            </thead>
            <tbody>
              {tours.map((t) => (
                <tr key={t.slug}>
                  <td>
                    <strong>{t.title}</strong>
                    {t.featured && <span className="badge b-feat">pick</span>}
                  </td>
                  <td>{t.duration}</td>
                  <td>{t.price}</td>
                  <td className="row-actions">
                    <button className="btn btn-sm" onClick={() => toggleFeat(t)} title="Toggle featured">
                      {t.featured ? '★' : '☆'}
                    </button>
                    <Link className="btn btn-sm" to={`/admin/tours/${t.slug}/edit`}>Edit</Link>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(t)}>Delete</button>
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
