import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import SpotCard, { ratingClass } from '../components/SpotCard.jsx';
import { getSpot, getSpots, categoryLabel, imgFallback } from '../lib/api.js';
import { useReveal } from '../hooks/useReveal.js';

const savedKey = 'ah_saved';

function isSaved(slug) {
  try {
    return (JSON.parse(localStorage.getItem(savedKey) || '[]') || []).includes(slug);
  } catch {
    return false;
  }
}

export default function SpotDetail() {
  const { slug } = useParams();
  const [spot, setSpot] = useState(null);
  const [related, setRelated] = useState([]);
  const [missing, setMissing] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSpot(null);
    setMissing(false);
    getSpot(slug)
      .then((s) => {
        setSpot(s);
        setSaved(isSaved(s.slug));
        return getSpots({ category: s.category, limit: 4 });
      })
      .then((list) => setRelated((list || []).filter((x) => x.slug !== slug).slice(0, 3)))
      .catch(() => setMissing(true));
  }, [slug]);

  useReveal(spot ? 1 : 0);

  const toggleSave = () => {
    try {
      const list = JSON.parse(localStorage.getItem(savedKey) || '[]') || [];
      const next = list.includes(slug) ? list.filter((x) => x !== slug) : [...list, slug];
      localStorage.setItem(savedKey, JSON.stringify(next));
      setSaved(next.includes(slug));
    } catch {
      /* storage unavailable */
    }
  };

  if (missing) {
    return (
      <div className="wrap page">
        <h1>That spot got away.</h1>
        <p>It may have been removed. Back to the hunt?</p>
        <Link className="btn btn-primary" to="/spots">All spots</Link>
      </div>
    );
  }

  if (!spot) {
    return (
      <div className="wrap page"><div className="skeleton skeleton-hero" /><div className="skeleton" /></div>
    );
  }

  return (
    <div>
      <div className="detail-hero">
        <img src={spot.image} alt={spot.name} onError={imgFallback} />
        <div className="detail-shade" />
        <div className="wrap detail-hero-inner">
          <Link to="/spots" className="back" data-reveal>← All spots</Link>
          <div className="detail-chips" data-reveal>
            <span className="chip">{categoryLabel(spot.category)}</span>
            <span className={ratingClass(spot.rating)}>{spot.rating.toFixed(1)}/10</span>
          </div>
          <h1 data-reveal>{spot.name}</h1>
          <p className="detail-loc" data-reveal>{spot.area}{spot.address ? ` · ${spot.address}` : ''}</p>
        </div>
      </div>

      <div className="wrap detail-grid">
        <article>
          <div className="verdict" data-reveal>
            <span>Hunt verdict</span>
            <p>{spot.verdict || 'Worth the trip.'}</p>
          </div>
          <p className="detail-desc" data-reveal>{spot.description}</p>
          <div className="tag-row" data-reveal>
            {(spot.tags || []).map((t) => (
              <span key={t} className="tag">#{t}</span>
            ))}
          </div>
        </article>
        <aside className="detail-side" data-reveal>
          <div className="side-card">
            <div className="side-row"><span>Price guide</span><strong>{spot.priceNote || '—'}</strong></div>
            <div className="side-row"><span>Area</span><strong>{spot.area}</strong></div>
            <div className="side-row"><span>Rating</span><strong>{spot.rating.toFixed(1)} / 10</strong></div>
            <button className={`btn ${saved ? 'btn-dark' : 'btn-primary'} btn-block`} onClick={toggleSave}>
              {saved ? '♥ Saved to your list' : '♡ Save this spot'}
            </button>
            <Link className="btn btn-ghost btn-block" to={`/plan?spot=${spot.slug}`}>Add to a planned trip</Link>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <div className="wrap section">
          <div className="section-head" data-reveal>
            <p className="kicker">Keep hunting</p>
            <h2>More {categoryLabel(spot.category).toLowerCase()} to try</h2>
          </div>
          <div className="spot-grid">
            {related.map((s, i) => (
              <SpotCard key={s.slug} spot={s} delay={i * 0.08} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
