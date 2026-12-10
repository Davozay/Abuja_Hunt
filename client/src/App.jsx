import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Explore from './pages/Explore.jsx';
import SpotDetail from './pages/SpotDetail.jsx';
import Tours from './pages/Tours.jsx';
import Plan from './pages/Plan.jsx';
import About from './pages/About.jsx';
import AdminGuard from './pages/admin/Guard.jsx';
import AdminLayout from './pages/admin/Layout.jsx';
import Login from './pages/admin/Login.jsx';
import Overview from './pages/admin/Overview.jsx';
import Inquiries from './pages/admin/Inquiries.jsx';
import AdminSpots from './pages/admin/Spots.jsx';
import SpotForm from './pages/admin/SpotForm.jsx';
import AdminTours from './pages/admin/Tours.jsx';
import TourForm from './pages/admin/TourForm.jsx';
import Account from './pages/admin/Account.jsx';
import { ScrollTrigger } from './hooks/useReveal.js';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    ScrollTrigger.refresh();
  }, [pathname, search]);
  return null;
}

export default function App() {
  // Click ripple on every button, delegated from the document.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const onDown = (e) => {
      const btn = e.target.closest && e.target.closest('.btn');
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const d = Math.max(rect.width, rect.height) * 2;
      const s = document.createElement('span');
      s.className = 'ripple';
      s.style.width = s.style.height = `${d}px`;
      s.style.left = `${e.clientX - rect.left - d / 2}px`;
      s.style.top = `${e.clientY - rect.top - d / 2}px`;
      btn.appendChild(s);
      setTimeout(() => s.remove(), 700);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  return (
    <div className="app">
      <ScrollToTop />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/spots" element={<Explore />} />
          <Route path="/spots/:slug" element={<SpotDetail />} />
          <Route path="/tours" element={<Tours />} />
          <Route path="/plan" element={<Plan />} />
          <Route path="/about" element={<About />} />
          <Route path="/admin/login" element={<Login />} />
          <Route path="/admin" element={<AdminGuard />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Overview />} />
              <Route path="inquiries" element={<Inquiries />} />
              <Route path="spots" element={<AdminSpots />} />
              <Route path="spots/new" element={<SpotForm />} />
              <Route path="spots/:slug/edit" element={<SpotForm />} />
              <Route path="tours" element={<AdminTours />} />
              <Route path="tours/new" element={<TourForm />} />
              <Route path="tours/:slug/edit" element={<TourForm />} />
              <Route path="account" element={<Account />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

function NotFound() {
  return (
    <section className="wrap page-404">
      <h1>Lost in the city?</h1>
      <p>This page wandered off. Let&apos;s get you back to the hunt.</p>
      <a className="btn btn-primary" href="/">Back home</a>
    </section>
  );
}
