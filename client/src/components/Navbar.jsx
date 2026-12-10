import { useEffect, useRef, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { gsap, motionOK } from '../hooks/useReveal.js';

const LINKS = [
  { to: '/spots', label: 'Explore' },
  { to: '/tours', label: 'Tours' },
  { to: '/about', label: 'About' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [logoOk, setLogoOk] = useState(true);
  const headerRef = useRef(null);
  const openRef = useRef(false);
  openRef.current = open;

  // Cinematic entrance on load.
  useEffect(() => {
    if (!motionOK() || !headerRef.current) return;
    gsap.fromTo(
      headerRef.current,
      { y: -70, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', delay: 0.15 }
    );
  }, []);

  // Hide on scroll down, glide back on scroll up.
  useEffect(() => {
    let lastY = window.scrollY;
    const animated = motionOK();
    const el = headerRef.current;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (!animated || !el) {
        lastY = y;
        return;
      }
      if (y > lastY && y > 320 && !openRef.current) {
        gsap.to(el, { yPercent: -115, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
      } else if (y < lastY || y <= 320) {
        gsap.to(el, { yPercent: 0, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
      }
      lastY = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Mobile menu: bar slides back in, links cascade.
  useEffect(() => {
    if (!open || !motionOK() || !headerRef.current) return;
    gsap.to(headerRef.current, { yPercent: 0, duration: 0.3, overwrite: 'auto' });
    gsap.fromTo(
      '.nav-links a',
      { x: 28, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.45, stagger: 0.07, ease: 'power3.out', overwrite: 'auto' }
    );
  }, [open ]);

  return (
    <header ref={headerRef} className={`nav ${scrolled ? 'nav-scrolled' : ''}`}>
      <div className="nav-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          {logoOk && (
            <img src="/logo.jpg" alt="Abuja Hunt" className="brand-logo" onError={() => setLogoOk(false)} />
          )}
          <span className="brand-text">
            ABUJA <em>HUNT</em>
          </span>
        </Link>
        <nav className={`nav-links ${open ? 'open' : ''}`}>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')} onClick={() => setOpen(false)}>
              {l.label}
            </NavLink>
          ))}
          <Link to="/plan" className="btn btn-primary nav-cta" onClick={() => setOpen(false)}>
            Plan a trip
          </Link>
        </nav>
        <button className={`nav-burger ${open ? 'open' : ''}`} aria-label="Menu" onClick={() => setOpen((v) => !v)}>
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
