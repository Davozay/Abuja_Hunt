import { Link } from 'react-router-dom';
import Marquee from '../components/Marquee.jsx';
import { useReveal } from '../hooks/useReveal.js';

export default function About() {
  useReveal(1);

  return (
    <div>
      <div className="wrap page">
        <p className="kicker" data-reveal>ABUJA CITY TOUR GUIDE</p>
        <h1 data-reveal>We hunt, so you find.</h1>
        <p className="lede" data-reveal>
          Abuja Hunt started as an Instagram page with one mission: help people discover Nigeria with ease.
          Today we&apos;re the plug for lifestyle, city tours, hotels, experiences, places and restaurants across the capital.
        </p>

        <div className="about-stats" data-reveal>
          <div><strong>104+</strong><span>hunts published</span></div>
          <div><strong>8.5k</strong><span>community & growing</span></div>
          <div><strong>7</strong><span>categories covered</span></div>
          <div><strong>10/10</strong><span>honest ratings</span></div>
        </div>

        <div className="section-head" data-reveal>
          <p className="kicker">What we do</p>
          <h2>Three things, done well</h2>
        </div>
        <div className="steps">
          <div className="step" data-reveal><span className="step-num">✦</span><h3>Discover</h3><p>Curated guides to restaurants, street food, stays and experiences — every listing visited and rated in person.</p></div>
          <div className="step" data-reveal data-delay="0.1"><span className="step-num">✦</span><h3>Tour</h3><p>Food crawls, city highlights and nights out with local guides, transport and photography included.</p></div>
          <div className="step" data-reveal data-delay="0.2"><span className="step-num">✦</span><h3>Partner</h3><p>We spotlight great Abuja businesses. Own a spot worth hunting? Let&apos;s talk — DM for business.</p></div>
        </div>

        <div className="policy" data-reveal>
          <h2>Our policy</h2>
          <ul>
            <li><strong>Honest ratings, always.</strong> If a spot is a 7, we say 7 — and tell you exactly why.</li>
            <li><strong>Real prices.</strong> Every review carries what we actually paid, so you can budget.</li>
            <li><strong>No pay-to-rank.</strong> Partners get spotlights, never fake scores.</li>
            <li><strong>Fresh hunts.</strong> Spots change — we re-visit and update ratings when they do.</li>
          </ul>
        </div>
      </div>

      <Marquee items={['We plan', 'You explore', 'Abuja Hunt', 'Discover Nigeria']} />

      <div className="wrap page">
        <div className="cta-band" data-reveal>
          <div className="cta-inner">
            <h2>Follow the daily hunt</h2>
            <p>New spots drop on Instagram first. Come for the food, stay for the gist.</p>
            <div className="cta-row">
              <a className="btn btn-primary btn-lg" href="https://instagram.com/abuja.hunt" target="_blank" rel="noreferrer">@abuja.hunt</a>
              <Link className="btn btn-ghost btn-lg" to="/plan">Work with us</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
