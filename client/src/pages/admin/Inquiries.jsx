import { useEffect, useState } from 'react';
import { getAdminInquiries, setInquiryStatus } from '../../lib/api.js';

const NEXT = { new: 'read', read: 'done', done: 'new' };
const NEXT_LABEL = { new: 'Mark read', read: 'Mark done', done: 'Reopen' };

export default function Inquiries() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getAdminInquiries({ status, type })
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, type]); // eslint-disable-line react-hooks/exhaustive-deps

  const advance = async (id, current) => {
    try {
      const updated = await setInquiryStatus(id, NEXT[current] || 'read');
      setItems((list) => list.map((x) => (x._id === id ? updated : x)));
    } catch {
      alert('Could not update. Try again.');
    }
  };

  return (
    <div>
      <h1 className="admin-h">Inquiries</h1>
      <div className="admin-filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="done">Done</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          <option value="tour">Tours</option>
          <option value="general">Custom trips</option>
          <option value="business">Business</option>
        </select>
      </div>
      {loading ? (
        <p>Loading…</p>
      ) : items.length === 0 ? (
        <p className="muted">Nothing here.</p>
      ) : (
        items.map((q) => (
          <article key={q._id} className={`inq-card st-${q.status}`}>
            <div className="inq-head">
              <div>
                <strong>{q.name}</strong>
                {q.email && <span className="muted"> · {q.email}</span>}
                {q.contact && <span className="muted"> · {q.contact}</span>}
              </div>
              <div className="inq-badges">
                <span className="badge">{q.type}</span>
                {q.reachVia && <span className="badge">{q.reachVia === 'both' ? 'email + wa' : q.reachVia}</span>}
                <span className={`badge b-${q.status}`}>{q.status}</span>
              </div>
            </div>
            <p className="inq-msg">{q.message}</p>
            <div className="inq-meta">
              {q.tourSlug && <span>Tour: {q.tourSlug}</span>}
              {q.date && <span>Date: {q.date}</span>}
              {q.partySize && <span>Party: {q.partySize}</span>}
              {q.createdAt && <span>{new Date(q.createdAt).toLocaleString()}</span>}
            </div>
            <button className="btn btn-sm btn-dark" onClick={() => advance(q._id, q.status)}>
              {NEXT_LABEL[q.status] || 'Update'}
            </button>
          </article>
        ))
      )}
    </div>
  );
}
