import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTours, imgFallback } from '../lib/api.js';
import { useReveal } from '../hooks/useReveal.js';

export default function Tours() {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTours()
      .then(setTours)
      .catch(() => setTours([]))
      .finally(() => setLoading(false));
  }, []);

  useReveal(tours.length + loading);

  return (
    <div className="wrap page">
      <p className="kicker" data-reveal>We plan, you explore</p>
      <h1 data-reveal>City tours</h1>
      <p className="lede" data-reveal>Local guides, private transport and the best stops in the city — pick a tour or let us build a custom one.</p>

      {loading ? (
        <div className="tour-list">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton skeleton-tour" />)}</div>
      ) : (
        <div className="tour-list">
          {tours.map((t, i) => (
            <article className={`tour-card ${i % 2 ? 'flip' : ''}`} key={t.slug} data-reveal>
              <div className="tour-media">
                <img src={t.image} alt={t.title} loading="lazy" onError={imgFallback} />
                {t.featured && <span className="chip chip-feat">Most loved</span>}
              </div>
              <div className="tour-body">
                <h2>{t.title}</h2>
                <p className="tour-tagline">{t.tagline}</p>
                <p>{t.description}</p>
                <div className="tour-meta">
                  <span><strong>Duration</strong>{t.duration}</span>
                  <span><strong>Group</strong>{t.groupSize}</span>
                  <span><strong>Price</strong>{t.price}</span>
                </div>
                <div className="tour-cols">
                  <div>
                    <h4>Stops</h4>
                    <ol className="stops">{(t.stops || []).map((s) => <li key={s}>{s}</li>)}</ol>
                  </div>
                  <div>
                    <h4>Included</h4>
                    <ul className="includes">{(t.includes || []).map((x) => <li key={x}>✓ {x}</li>)}</ul>
                  </div>
                </div>
                <Link className="btn btn-primary" to={`/plan?type=tour&tour=${t.slug}`}>Book this tour</Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="cta-band" data-reveal>
        <div className="wrap cta-inner">
          <h2>Want something custom?</h2>
          <p>Birthdays, proposals, Detty December crews — we build trips around your vibe.</p>
          <Link to="/plan" className="btn btn-primary btn-lg">Plan a custom trip</Link>
        </div>
      </div>
    </div>
  );
}
