import { Link } from 'react-router-dom';
import { categoryLabel, imgFallback } from '../lib/api.js';

export function ratingClass(r) {
  if (r >= 8.5) return 'rating high';
  if (r >= 7) return 'rating mid';
  return 'rating low';
}

export default function SpotCard({ spot, delay = 0 }) {
  return (
    <Link to={`/spots/${spot.slug}`} className="spot-card" data-reveal data-delay={delay}>
      <div className="spot-media">
        <img src={spot.image} alt={spot.name} loading="lazy" onError={imgFallback} />
        <span className="chip chip-cat">{categoryLabel(spot.category)}</span>
        <span className={ratingClass(spot.rating)}>{spot.rating.toFixed(1)}/10</span>
        {spot.featured && <span className="chip chip-feat">Hunt pick</span>}
      </div>
      <div className="spot-body">
        <h3>{spot.name}</h3>
        <p className="spot-meta">
          {spot.area} · {spot.priceNote}
        </p>
        <p className="spot-desc">{spot.verdict || spot.description}</p>
      </div>
    </Link>
  );
}
