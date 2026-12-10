import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SpotCard from '../components/SpotCard.jsx';
import { getSpots, getCategories, getAreas } from '../lib/api.js';
import { useReveal } from '../hooks/useReveal.js';

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const [spots, setSpots] = useState([]);
  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(params.get('q') || '');

  const category = params.get('category') || '';
  const area = params.get('area') || '';
  const minRating = params.get('minRating') || '';

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
    getAreas().then(setAreas).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const next = {};
      if (q) next.q = q;
      if (category) next.category = category;
      if (area) next.area = area;
      if (minRating) next.minRating = minRating;
      setParams(next, { replace: true });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => {
    setLoading(true);
    const query = {};
    if (params.get('q')) query.q = params.get('q');
    if (params.get('category')) query.category = params.get('category');
    if (params.get('area')) query.area = params.get('area');
    if (params.get('minRating')) query.minRating = params.get('minRating');
    getSpots(query)
      .then(setSpots)
      .catch(() => setSpots([]))
      .finally(() => setLoading(false));
  }, [params]);

  useReveal(spots.length + loading);

  const set = (key, value) => {
    const next = Object.fromEntries(params.entries());
    if (!value) delete next[key];
    else next[key] = value;
    setParams(next);
  };

  const count = useMemo(() => spots.length, [spots]);

  return (
    <div className="wrap page">
      <p className="kicker" data-reveal>The full map</p>
      <h1 data-reveal>Explore Abuja</h1>
      <p className="lede" data-reveal>Every spot below has been visited, tasted and rated. Search it, filter it, go try it.</p>

      <div className="filters" data-reveal>
        <input
          className="search"
          type="search"
          placeholder="Search suya, pizza, rooftop, Jabi…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="filter-row">
          <select value={area} onChange={(e) => set('area', e.target.value)}>
            <option value="">All areas</option>
            {areas.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <select value={minRating} onChange={(e) => set('minRating', e.target.value)}>
            <option value="">Any rating</option>
            <option value="9">9+ elite</option>
            <option value="8">8+ excellent</option>
            <option value="7">7+ solid</option>
          </select>
        </div>
      </div>

      <div className="pills" data-reveal>
        <button className={!category ? 'pill active' : 'pill'} onClick={() => set('category', '')}>All</button>
        {categories.map((c) => (
          <button
            key={c.slug}
            className={category === c.slug ? 'pill active' : 'pill'}
            onClick={() => set('category', category === c.slug ? '' : c.slug)}
          >
            {c.label} ({c.count})
          </button>
        ))}
      </div>

      {loading ? (
        <div className="spot-grid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" />)}</div>
      ) : count === 0 ? (
        <div className="empty">
          <h2>No spots match that hunt.</h2>
          <p>Try clearing a filter — or tell us what you&apos;re craving on the Plan page.</p>
        </div>
      ) : (
        <>
          <p className="result-count">{count} spot{count === 1 ? '' : 's'} found</p>
          <div className="spot-grid">
            {spots.map((s, i) => (
              <SpotCard key={s.slug} spot={s} delay={(i % 6) * 0.06} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
