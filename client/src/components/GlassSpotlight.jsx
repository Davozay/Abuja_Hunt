import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import LiquidGlassCluster from './LiquidGlassCluster';

export default function GlassSpotlight() {
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [live, setLive] = useState(false);
  const panelRef = useRef(null);

  // Mount the WebGL scene only when scrolled near — one raymarched canvas
  // at a time keeps low-end phones smooth.
  useEffect(() => {
    if (reduced) return;
    const el = panelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setLive(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLive(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <section className="section section-dark glass-section">
      <div className="wrap glass-grid">
        <div data-reveal>
          <p className="kicker light">Touch the hunt</p>
          <h2 className="light">Spin it. Tilt it.<br />It&apos;s pure glass.</h2>
          <p className="glass-copy">
            This is liquid glass rendered live — no video, no 3D library. Drag it to spin,
            move your cursor to tilt it, and watch Abuja bend through the lens. Like the
            city itself: best experienced hands-on.
          </p>
          <Link to="/spots" className="btn btn-primary btn-lg">Start exploring</Link>
        </div>
        <div className="glass-panel" data-reveal ref={panelRef}>
          {reduced || !live ? (
            <div className="glass-fallback" aria-hidden={live ? undefined : true}>
              <span>ABUJA</span>
              <span>HUNT</span>
            </div>
          ) : (
            <LiquidGlassCluster
              shape="X"
              size={66}
              speed={30}
              background="#0c1f14"
              backdrop={{
                type: 'Text',
                text: 'WE PLAN\nYOU EXPLORE',
                font: { fontFamily: "'Bricolage Grotesque', Inter, sans-serif", fontSize: 64, fontWeight: 800 },
                textColor: '#e9b44c',
              }}
              glass={{ tint: '#ffe9b8', chromatic: 35, frost: 45 }}
              orient={{ angleX: 25 }}
            />
          )}
          <span className="hero-visual-hint">drag to spin · move to tilt</span>
        </div>
      </div>
    </section>
  );
}
