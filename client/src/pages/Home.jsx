import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Marquee from '../components/Marquee.jsx';
import SpotCard from '../components/SpotCard.jsx';
import GlassSpotlight from '../components/GlassSpotlight.jsx';
import HeroRing from '../components/HeroRing.jsx';
import HeroCoverflow from '../components/HeroCoverflow.jsx';
import HeroTitle from '../components/HeroTitle.jsx';
import SwapText from '../components/SwapText.jsx';
import { getSpots, getCategories, getTours, imgFallback, categoryLabel } from '../lib/api.js';
import { useReveal, gsap, ScrollTrigger, motionOK } from '../hooks/useReveal.js';

const CATEGORY_IMAGES = {
  restaurants: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=800&auto=format&fit=crop',
  'street-food': 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=800&auto=format&fit=crop',
  cafes: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=800&auto=format&fit=crop',
  hotels: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=800&auto=format&fit=crop',
  experiences: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=800&auto=format&fit=crop',
  places: 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?q=80&w=800&auto=format&fit=crop',
  nightlife: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=800&auto=format&fit=crop',
};

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tours, setTours] = useState([]);
  const heroRef = useRef(null);

  useEffect(() => {
    getSpots({ featured: '1', limit: 8 }).then(setFeatured).catch(() => {});
    getCategories().then(setCategories).catch(() => {});
    getTours().then(setTours).catch(() => {});
  }, []);

  useReveal(featured.length + categories.length + tours.length);

  useEffect(() => {
    if (!motionOK() || !heroRef.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.fromTo('.hero-kicker', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, 0.1)
        .fromTo('.hero-line', { y: 90, opacity: 0, rotate: 2 }, { y: 0, opacity: 1, rotate: 0, duration: 1, stagger: 0.12, clearProps: 'all' }, 0.2)
        .fromTo('.hero-fade', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.1 }, 0.7);
      gsap.to('.hero-bg', {
        yPercent: 18,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.utils.toArray('.stat-num').forEach((el) => {
        const target = parseFloat(el.dataset.count);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target,
          duration: 1.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
          onUpdate: () => {
            el.textContent = target >= 100 ? Math.round(obj.v) : obj.v.toFixed(1);
          },
        });
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={heroRef}>
      <section className="hero">
        <div className="hero-bg" />
        <div className="hero-shade" />
        <div className="wrap hero-inner">
          <div className="hero-layout">
          <div className="hero-copy">
          <p className="hero-kicker">ABUJA CITY TOUR GUIDE ✦ EST. FOR EXPLORERS</p>
          <HeroTitle />
          <p className="hero-sub hero-fade">
            Restaurants, street food, hotels, experiences and hidden places — hunted, tasted and rated so you always know where to go next.
          </p>
          <div className="hero-ctas hero-fade">
            <Link to="/spots" className="btn btn-primary btn-lg">Explore spots</Link>
            <Link to="/plan" className="btn btn-ghost btn-lg">Plan a trip</Link>
          </div>
          <div className="hero-stats hero-fade">
            <div><span className="stat-num" data-count="120">0</span><span className="stat-suffix">+</span><label>spots hunted</label></div>
            <div><span className="stat-num" data-count="8.5">0</span><span className="stat-suffix">k</span><label>community</label></div>
            <div><span className="stat-num" data-count="4.9">0</span><span className="stat-suffix">★</span><label>avg. vibe</label></div>
          </div>
          </div>
          <div className="hero-visual hero-fade">
            <HeroRing />
          </div>
          </div>
        </div>
        <div className="hero-coverflow hero-fade">
          <HeroCoverflow spots={featured} />
        </div>
        <a href="#hunts" className="scroll-cue">scroll<span /></a>
      </section>

      <Marquee items={['Restaurants', 'Street Food', 'Hotels', 'Experiences', 'Hidden Places', 'Nightlife', 'City Tours']} />

      <section id="hunts" className="section">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <p className="kicker">What are you craving?</p>
            <h2>Browse the hunts</h2>
          </div>
          <div className="cat-grid">
            {categories.map((c, i) => (
              <Link key={c.slug} to={`/spots?category=${c.slug}`} className="cat-card" data-reveal data-delay={(i % 4) * 0.08}>
                <img src={CATEGORY_IMAGES[c.slug]} alt={c.label} loading="lazy" onError={imgFallback} />
                <div className="cat-shade" />
                <div className="cat-label"><strong>{c.label}</strong><span>{c.count} spots</span></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-dark">
        <div className="wrap">
          <div className="section-head row" data-reveal>
            <div><p className="kicker light">Hand-picked & rated</p><h2 className="light">This week&apos;s hunt picks</h2></div>
            <Link to="/spots" className="btn btn-ghost">See all spots</Link>
          </div>
          <div className="spot-row">
            {featured.map((s, i) => (
              <div className="spot-row-item" key={s.slug}>
                <SpotCard spot={s} delay={(i % 4) * 0.08} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <div className="kicker"><SwapText text="We plan, you explore" variant="kicker" color="#0e7a3d" /></div>
            <h2><SwapText text="How the hunt works" /></h2>
          </div>
          <div className="steps">
            {[
              ['01', 'We hunt', 'We scour the city — from viral street stalls to fine dining — and shortlist only the spots worth your time and money.'],
              ['02', 'We taste & rate', 'Every spot gets an honest rating out of 10, real prices and an address, so there are no surprises.'],
              ['03', 'You explore', 'Pick a spot, join a tour, or let us plan the whole day. Just show up hungry and curious.'],
            ].map(([n, t, d], i) => (
              <div className="step" key={n} data-reveal data-delay={i * 0.1}>
                <span className="step-num">{n}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-cream">
        <div className="wrap">
          <div className="section-head row" data-reveal>
            <div><div className="kicker"><SwapText text="Guided by locals" variant="kicker" color="#0e7a3d" /></div><h2><SwapText text="Join a tour" /></h2></div>
            <Link to="/tours" className="btn btn-dark">All tours</Link>
          </div>
          <div className="tour-teasers">
            {tours.slice(0, 2).map((t, i) => (
              <Link key={t.slug} to="/tours" className="tour-teaser" data-reveal data-delay={i * 0.1}>
                <img src={t.image} alt={t.title} loading="lazy" onError={imgFallback} />
                <div className="tour-teaser-body">
                  <span className="chip">{t.duration}</span>
                  <h3>{t.title}</h3>
                  <p>{t.tagline}</p>
                  <strong className="price">{t.price}</strong>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <GlassSpotlight />

      <section className="section">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <div className="kicker"><SwapText text="Word on the street" variant="kicker" color="#0e7a3d" /></div>
            <h2><SwapText text="Explorers love the hunt" /></h2>
          </div>
          <div className="quotes">
            {[
              ['The akara run alone was worth the trip. I found spots I never knew existed after 6 years in Abuja.', 'Adaeze — Wuse 2'],
              ['Honest ratings, real prices, zero wahala. Abuja Hunt planned our Saturday and it was perfect.', 'Daniel — Lekki ➜ Abuja'],
              ['From suya nights to the rooftop — every recommendation hit. This is now my Abuja plug.', 'Fatima — Maitama'],
            ].map(([q, who], i) => (
              <figure className="quote" key={who} data-reveal data-delay={i * 0.1}>
                <blockquote>“{q}”</blockquote>
                <figcaption>{who}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band" data-reveal>
        <div className="wrap cta-inner">
          <h2>New in town? Let&apos;s plan your Abuja.</h2>
          <p>Tell us your vibe — food crawl, soft life, adventure — and we&apos;ll build your perfect day.</p>
          <Link to="/plan" className="btn btn-primary btn-lg">Start planning</Link>
        </div>
      </section>
    </div>
  );
}
