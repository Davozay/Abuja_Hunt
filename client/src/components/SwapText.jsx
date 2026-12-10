import { useEffect, useRef, useState } from 'react';
import RandomLetterSwap from './RandomLetterSwap';

const FONTS = {
  kicker: {
    fontFamily: "'Inter', sans-serif",
    fontSize: '0.75rem',
    fontWeight: 700,
    letterSpacing: '0.22em',
    textTransform: 'uppercase',
    lineHeight: 1.4,
  },
  heading: {
    fontFamily: "'Bricolage Grotesque', Inter, sans-serif",
    fontSize: 'clamp(1.7rem, 4vw, 2.5rem)',
    fontWeight: 700,
    lineHeight: 1.05,
    letterSpacing: '-0.02em',
  },
};

export default function SwapText({ text, variant = 'heading', color = '#12241a' }) {
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);

  // Play the shuffle when scrolled into view (once), not on hover.
  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <span ref={ref} className="swap-wrap">
      {reduced || !visible ? (
        text
      ) : (
        <RandomLetterSwap
          label={text}
          mode="forward"
          reverse={false}
          staggerDuration={0.03}
          color={color}
          font={FONTS[variant] || FONTS.heading}
          style={{ justifyContent: 'flex-start' }}
          autoplay
          autoplayDelay={150}
        />
      )}
    </span>
  );
}
