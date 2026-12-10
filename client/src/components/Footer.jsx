import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <p className="brand-text light">
            ABUJA <em>HUNT</em>
          </p>
          <p className="muted">Discover Nigeria with ease. Lifestyle, city tours, hotels, experiences, places and restaurants — we plan, you explore.</p>
          <a className="ig-link" href="https://instagram.com/abuja.hunt" target="_blank" rel="noreferrer">
            @abuja.hunt on Instagram
          </a>
        </div>
        <div>
          <h4>Explore</h4>
          <Link to="/spots">All spots</Link>
          <Link to="/spots?category=restaurants">Restaurants</Link>
          <Link to="/spots?category=street-food">Street food</Link>
          <Link to="/spots?category=hotels">Hotels & shortlets</Link>
        </div>
        <div>
          <h4>Hunt with us</h4>
          <Link to="/tours">City tours</Link>
          <Link to="/plan">Plan a trip</Link>
          <Link to="/plan?type=business">DM for business</Link>
          <Link to="/about">About</Link>
          <Link to="/admin">Admin</Link>
        </div>
      </div>
      <div className="wrap footer-base">
        <span>© {new Date().getFullYear()} Abuja Hunt. Made with love in Abuja.</span>
      </div>
    </footer>
  );
}
