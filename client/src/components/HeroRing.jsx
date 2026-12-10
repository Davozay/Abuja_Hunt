import { useState } from 'react';
import LiquidGlassCluster from './LiquidGlassCluster';
import { imgFallback } from '../lib/api.js';

const CITY_IMG = 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=1400&auto=format&fit=crop';

export default function HeroRing() {
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const pose = { angleX: 8, angleY: 74 };

  if (reduced) {
    return <img className="hero-visual-fallback" src={CITY_IMG} alt="Abuja at night" onError={imgFallback} />;
  }

  return (
    <>
      <LiquidGlassCluster
        shape="Torus"
        size={85}
        speed={30}
        background="#050d09"
        backdrop={{
          type: 'Text',
          text: 'ABUJA\nHUNT',
          font: { fontFamily: "'Bricolage Grotesque', Inter, sans-serif", fontSize: 120, fontWeight: 800 },
          textColor: '#FFFFFF',
        }}
        glass={{ tint: '#FFFFFF', chromatic: 45, frost: 15 }}
        orient={pose}
      />
      <span className="hero-visual-hint">drag to spin · move to tilt</span>
    </>
  );
}
