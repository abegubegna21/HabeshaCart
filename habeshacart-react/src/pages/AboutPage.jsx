import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import useScrollReveal from '../utils/useScrollReveal.js';

export default function AboutPage() {
  useScrollReveal('about');

  useEffect(() => {
    document.title = 'About HabeshaCart — Our Story & Ethiopian Marketplace Vision';
  }, []);

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">About HabeshaCart</span>
          </nav>
          <h1 className="page-hero__title">
            Designed for Ethiopia.
            <br />
            Engineered for Trust.
          </h1>
          <p className="page-hero__subtitle">
            HabeshaCart brings Ethiopia&apos;s finest weavers, leather tanneries, coffee growers,
            and technology retailers together in one refined online storefront.
          </p>
        </div>
      </section>

      <section className="section reveal-on-scroll">
        <div className="container">
          <div className="bento-grid">
            <div className="bento-card bento-span-7">
              <span className="section__eyebrow">Our Vision</span>
              <h2 className="section__title about-vision-title">
                Connecting Local Makers With Modern Ethiopian Shoppers
              </h2>
              <p className="about-vision-copy">
                Shopping online in Ethiopia deserves international clarity without losing cultural
                identity. From hand-spun Shiro Meda Habesha Kemis and Jimma clay jebenas to
                dual-SIM 5G smartphones and Modjo full-grain leather shoes, every listing on
                HabeshaCart is verified for origin, transparent ETB pricing, and clear
                specifications.
              </p>
              <div className="flex-wrap-actions">
                <Link to="/shop" className="btn btn--primary">
                  Explore Catalogue
                </Link>
                <Link to="/contact" className="btn btn--outline">
                  Become a Seller
                </Link>
              </div>
            </div>

            <div className="bento-card bento-card--dark bento-span-5 about-dark-card">
              <div>
                <span className="badge badge--gold about-dark-badge">Marketplace Pillars</span>
                <h3 className="about-dark-title">Transparent Birr Commerce</h3>
                <p className="about-dark-copy">
                  Zero hidden markups, instant side-by-side comparison, and free Addis Ababa delivery
                  on orders above 5,000 ETB.
                </p>
              </div>
              <div className="about-stat-grid">
                <div className="about-stat-tile">
                  <strong className="about-stat-num">9+ Cities</strong>
                  <p className="about-stat-sub">Addis, Modjo, Jimma, Hawassa &amp; more</p>
                </div>
                <div className="about-stat-tile">
                  <strong className="about-stat-num--gold">8 Depts</strong>
                  <p className="about-stat-sub">Heritage crafts to modern tech</p>
                </div>
              </div>
            </div>

            <div className="bento-card bento-span-4">
              <span className="section__eyebrow">01 · Authenticity</span>
              <h3 className="about-pillar-title">Verified Regional Origin</h3>
              <p className="about-pillar-copy">
                Every product highlights its artisan collective or retail studio and Ethiopian city of
                origin — from Shiro Meda to Arba Minch.
              </p>
            </div>

            <div className="bento-card bento-span-4">
              <span className="section__eyebrow">02 · Convenience</span>
              <h3 className="about-pillar-title">Built for Mobile &amp; Desktop</h3>
              <p className="about-pillar-copy">
                Fast client-side search, side-by-side comparison up to 4 items, persistent wishlist,
                and instant dark/light reading comfort.
              </p>
            </div>

            <div className="bento-card bento-span-4">
              <span className="section__eyebrow">03 · Local Payments</span>
              <h3 className="about-pillar-title">Ethiopian Checkout Simulation</h3>
              <p className="about-pillar-copy">
                Demonstrates Cash on Delivery, Bank Transfer, Telebirr, and CBE Birr workflows in a
                clean frontend-only experience.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--alt reveal-on-scroll">
        <div className="container">
          <div className="section__header">
            <div>
              <span className="section__eyebrow">Our Craft Network</span>
              <h2 className="section__title">Sellers Across Ethiopia</h2>
              <p className="section__subtitle">
                Supporting workshops, farmer unions, and independent urban brands nationwide.
              </p>
            </div>
            <Link to="/shop" className="btn btn--primary">
              Shop All Sellers
            </Link>
          </div>

          <div className="about-cities-grid">
            <div className="bento-card about-city-card">
              <strong className="text-primary">Addis Ababa</strong>
              <p className="about-city-copy">
                Shiro Meda weavers, Bole tailored apparel, Entoto leather crafters, and electronics
                hubs.
              </p>
            </div>
            <div className="bento-card about-city-card">
              <strong className="text-primary">Modjo &amp; Adama</strong>
              <p className="about-city-copy">
                Highland tanneries crafting full-grain Oxford footwear and Rift Valley athletic gear.
              </p>
            </div>
            <div className="bento-card about-city-card">
              <strong className="text-primary">Jimma &amp; Yirgacheffe</strong>
              <p className="about-city-copy">
                Black-clay Jebena pottery collectives and traceable Grade 1 single-origin coffee
                unions.
              </p>
            </div>
            <div className="bento-card about-city-card">
              <strong className="text-primary">Bahir Dar, Gondar &amp; Arba Minch</strong>
              <p className="about-city-copy">
                Filigree silver artisans, hand-coiled mesob basketry, and Dorze heavy cotton gabi
                weavers.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
