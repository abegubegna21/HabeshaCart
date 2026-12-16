import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CategoryCard from '../components/CategoryCard.jsx';
import HeroShowcase from '../components/HeroShowcase.jsx';
import Icon from '../components/Icon.jsx';
import ProductCard from '../components/ProductCard.jsx';
import RecentlyViewedSection from '../components/RecentlyViewedSection.jsx';
import { useApp } from '../context/AppContext.jsx';
import { STORAGE_KEYS, readStorage, writeStorage } from '../utils/storage.js';
import useScrollReveal from '../utils/useScrollReveal.js';

export default function HomePage() {
  const { categories, approvedProducts, categoryCounts } = useApp();
  const location = useLocation();
  useScrollReveal('home');

  useEffect(() => {
    document.title = 'HabeshaCart — Discover Ethiopia. Shop Smarter.';
  }, []);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  }, [location.hash]);

  // Persistent Flash Deals Countdown
  const [countdown, setCountdown] = useState({ hrs: '14', mins: '42', secs: '30' });

  useEffect(() => {
    let endTime = Number(readStorage(STORAGE_KEYS.FLASH_END, 0));
    const now = Date.now();
    if (!endTime || endTime <= now) {
      endTime = now + (14 * 3600 + 42 * 60 + 30) * 1000;
      writeStorage(STORAGE_KEYS.FLASH_END, endTime);
    }

    function tick() {
      let diff = Math.max(0, endTime - Date.now());
      if (diff === 0) {
        endTime = Date.now() + 24 * 3600 * 1000;
        writeStorage(STORAGE_KEYS.FLASH_END, endTime);
        diff = endTime - Date.now();
      }
      const hrs = String(Math.floor(diff / 3600000)).padStart(2, '0');
      const mins = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
      const secs = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
      setCountdown({ hrs, mins, secs });
    }

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const featuredProducts = approvedProducts.filter((p) => p.isFeatured);
  const flashDeals = approvedProducts.filter((p) => p.isFlashDeal);

  return (
    <main>
      {/* Hero Section */}
      <section className="hero">
        <div className="container hero__grid">
          <div className="animate-in">
            <div className="hero__badge">
              <span className="hero__badge-accent" aria-hidden="true" />
              <span>Ethiopian Online Marketplace · Trusted Local Sellers</span>
            </div>
            <h1 className="hero__title">
              Discover Ethiopia.
              <br />
              <em>Shop Smarter.</em>
            </h1>
            <p className="hero__subtitle">
              Explore a world of products from trusted Ethiopian sellers, all in one place. From
              handwoven Habesha Kemis and highland coffee sets to modern electronics and leather
              craft.
            </p>
            <div className="hero__actions">
              <Link to="/shop" className="btn btn--primary btn--lg">
                Shop Now
                <Icon name="arrowRight" size={18} />
              </Link>
              <a
                href="#categories"
                className="btn btn--outline btn--lg"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Explore Categories
              </a>
            </div>
            <div className="hero__stats">
              <div>
                <div className="hero__stat-value">8</div>
                <div className="hero__stat-label">Curated Categories</div>
              </div>
              <div>
                <div className="hero__stat-value">14+</div>
                <div className="hero__stat-label">Verified Sellers</div>
              </div>
              <div>
                <div className="hero__stat-value">ETB</div>
                <div className="hero__stat-label">Transparent Pricing</div>
              </div>
            </div>
          </div>

          <HeroShowcase />
        </div>
      </section>

      {/* Trust Ribbon */}
      <section className="trust-ribbon" aria-label="Marketplace promises">
        <div className="container trust-ribbon__grid">
          <div className="trust-item">
            <div className="trust-item__icon">
              <Icon name="shield" size={20} />
            </div>
            <div>
              <div className="trust-item__title">Verified Ethiopian Sellers</div>
              <div className="trust-item__desc">Direct from workshops &amp; official stores</div>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-item__icon">
              <Icon name="truck" size={20} />
            </div>
            <div>
              <div className="trust-item__title">Free Delivery Over 5,000 ETB</div>
              <div className="trust-item__desc">Fast dispatch across Addis &amp; regions</div>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-item__icon">
              <Icon name="creditCard" size={20} />
            </div>
            <div>
              <div className="trust-item__title">Local Payment Options</div>
              <div className="trust-item__desc">COD, Bank Transfer, Telebirr &amp; CBE Birr (Demo)</div>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-item__icon">
              <Icon name="sparkles" size={20} />
            </div>
            <div>
              <div className="trust-item__title">Quality Guarantee</div>
              <div className="trust-item__desc">Clear specs &amp; 7-day support policy</div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="section reveal-on-scroll" id="categories">
        <div className="container">
          <div className="section__header">
            <div>
              <span className="section__eyebrow">Browse By Department</span>
              <h2 className="section__title">Shop Ethiopian &amp; Modern Categories</h2>
              <p className="section__subtitle">
                Explore eight carefully curated departments connecting regional artisans and urban
                retail brands.
              </p>
            </div>
            <Link to="/shop" className="btn btn--outline">
              View Full Catalogue
            </Link>
          </div>
          <div className="categories-grid" id="hc-categories-grid">
            {categories.map((cat) => (
              <CategoryCard key={cat.slug} category={cat} count={categoryCounts[cat.slug] || 0} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="section section--alt reveal-on-scroll" id="featured-products">
        <div className="container">
          <div className="section__header">
            <div>
              <span className="section__eyebrow">Editor&apos;s Selection</span>
              <h2 className="section__title">Featured Marketplace Products</h2>
              <p className="section__subtitle">
                Popular arrivals from Addis Ababa, Modjo, Jimma, and Bahir Dar sellers priced
                transparently in ETB.
              </p>
            </div>
            <Link to="/shop" className="btn btn--primary">
              Browse All Products
            </Link>
          </div>
          <div className="products-grid" id="hc-featured-grid">
            {featuredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Flash Deals Section */}
      <section className="section reveal-on-scroll" id="flash-deals">
        <div className="container">
          <div className="flash-deals-banner">
            <div>
              <span className="badge badge--gold badge--banner-gold">Limited Time Offer</span>
              <h2 className="flash-deals-banner__title">Addis Flash Deals</h2>
              <p className="flash-deals-banner__sub">
                Save on limited-stock artisan pieces and electronics before the timer resets.
              </p>
            </div>
            <div className="countdown" aria-label="Flash deals countdown timer">
              <div className="countdown__unit">
                <span className="countdown__num" id="hc-cd-hours">
                  {countdown.hrs}
                </span>
                <span className="countdown__label">Hours</span>
              </div>
              <div className="countdown__unit">
                <span className="countdown__num" id="hc-cd-mins">
                  {countdown.mins}
                </span>
                <span className="countdown__label">Mins</span>
              </div>
              <div className="countdown__unit">
                <span className="countdown__num" id="hc-cd-secs">
                  {countdown.secs}
                </span>
                <span className="countdown__label">Secs</span>
              </div>
            </div>
          </div>
          <div className="products-grid" id="hc-flash-grid">
            {flashDeals.map((p) => (
              <ProductCard key={p.id} product={p} isFlashDeal />
            ))}
          </div>
        </div>
      </section>

      <RecentlyViewedSection />

      {/* Editorial Bento Brand Banner */}
      <section className="section reveal-on-scroll">
        <div className="container">
          <div className="bento-grid">
            <div className="bento-card bento-span-12 flex-col">
              <div>
                <span className="section__eyebrow">Ethiopian Commerce Identity</span>
                <h2 className="section__title">Built for Local Makers &amp; Modern Shoppers</h2>
                <p className="bento-copy-lead">
                  HabeshaCart bridges traditional Ethiopian craftsmanship with international
                  e-commerce clarity — transparent Birr pricing, verified regional sellers, and
                  thoughtful product comparison.
                </p>
              </div>
              <div className="flex-wrap-actions">
                <Link to="/about" className="btn btn--ink">
                  Our Story
                </Link>
                <Link to="/contact" className="btn btn--outline">
                  Partner With Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
