import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { STORAGE_KEYS, readStorage, writeStorage } from '../utils/storage.js';

export default function Footer() {
  const { categories } = useApp();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState({ text: '', color: '' });

  function handleSubscribe(e) {
    e.preventDefault();
    const val = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      setFeedback({ text: 'Please enter a valid email address.', color: '#FF8A80' });
      return;
    }
    const list = readStorage(STORAGE_KEYS.NEWSLETTER, []);
    if (Array.isArray(list) && !list.includes(val)) {
      writeStorage(STORAGE_KEYS.NEWSLETTER, [...list, val]);
    }
    setEmail('');
    setFeedback({ text: 'Subscribed! Welcome to HabeshaCart updates.', color: '#7AE7B0' });
    showToast('Subscribed to HabeshaCart newsletter!', 'success');
  }

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="brand-logo">
              <div className="brand-logo__mark">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M5 7h15l-1.5 9h-12L5 7Z" stroke="#FAF8F3" />
                  <path d="M2 4h3l1 3" stroke="#C59B38" />
                  <circle cx="9.5" cy="19.5" r="1.5" fill="#C59B38" stroke="none" />
                  <circle cx="16.5" cy="19.5" r="1.5" fill="#C59B38" stroke="none" />
                </svg>
              </div>
              <div className="brand-logo__text">
                <span className="brand-logo__name">
                  Habesha<span>Cart</span>
                </span>
                <span className="brand-logo__tag">Discover Ethiopia. Shop Smarter.</span>
              </div>
            </Link>
            <p className="footer-brand__desc">
              Ethiopia&apos;s curated online marketplace connecting shoppers with trusted local
              artisans, fashion houses, and electronics retailers across the nation.
            </p>
            <div className="footer-socials">
              <button
                type="button"
                className="footer-social-btn"
                aria-label="Instagram"
                onClick={() => showToast('Follow us on Instagram (@habeshacart.et)', 'success', 2600)}
              >
                IG
              </button>
              <a
                href="https://t.me/HabeshaCartOfficial2119"
                className="footer-social-btn"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram @HabeshaCartOfficial2119"
                title="Telegram (@HabeshaCartOfficial2119)"
              >
                TG
              </a>
              <button
                type="button"
                className="footer-social-btn"
                aria-label="Facebook"
                onClick={() =>
                  showToast('Follow us on Facebook (HabeshaCart Ethiopia)', 'success', 2600)
                }
              >
                FB
              </button>
              <button
                type="button"
                className="footer-social-btn"
                aria-label="TikTok"
                onClick={() => showToast('Follow us on TikTok (@habeshacart)', 'success', 2600)}
              >
                TT
              </button>
            </div>
          </div>

          <div>
            <h3 className="footer-heading">Quick Links</h3>
            <ul className="footer-links">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/shop">All Products</Link>
              </li>
              <li>
                <Link to="/shop?deals=true">Flash Deals</Link>
              </li>
              <li>
                <Link to="/wishlist">Saved Wishlist</Link>
              </li>
              <li>
                <Link to="/about">About HabeshaCart</Link>
              </li>
              <li>
                <Link to="/contact">Contact Support</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Categories</h3>
            <ul className="footer-links">
              {categories.slice(0, 6).map((c) => (
                <li key={c.slug}>
                  <Link to={`/shop?category=${encodeURIComponent(c.slug)}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Stay Updated</h3>
            <p className="text-sm text-pro-muted">
              Receive new artisan drops, Addis seasonal offers, and flash deal alerts.
            </p>
            <form
              className="newsletter-form"
              id="hc-newsletter-form"
              noValidate
              onSubmit={handleSubscribe}
            >
              <div className="newsletter-form__row">
                <label htmlFor="hc-newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  type="email"
                  id="hc-newsletter-email"
                  className="newsletter-form__input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button type="submit" className="btn btn--primary btn--sm">
                  Subscribe
                </button>
              </div>
              <p
                className="newsletter-form__msg"
                id="hc-newsletter-msg"
                aria-live="polite"
                style={feedback.color ? { color: feedback.color } : undefined}
              >
                {feedback.text}
              </p>
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-payments" aria-label="Supported payment demonstrations">
            <span className="footer-payment-pill">Cash on Delivery</span>
            <span className="footer-payment-pill">Telebirr (Demo)</span>
            <span className="footer-payment-pill">CBE Birr (Demo)</span>
            <span className="footer-payment-pill">Bank Transfer</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
