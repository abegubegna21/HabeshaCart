import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { HERO_SLIDE_IDS } from '../data/constants.js';
import { formatETB, resolveAssetUrl } from '../utils/format.js';

export default function HeroShowcase() {
  const { getProductById, openProductModal, addToCart, openCartDrawer } = useApp();

  const heroProducts = useMemo(
    () => HERO_SLIDE_IDS.map((id) => getProductById(id)).filter(Boolean),
    [getProductById]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [cycleSeed, setCycleSeed] = useState(0);

  useEffect(() => {
    if (heroProducts.length === 0) return undefined;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % heroProducts.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [heroProducts.length, cycleSeed]);

  if (heroProducts.length === 0) return null;

  const activeProduct = heroProducts[currentIndex % heroProducts.length];

  function handleSelectSlide(idx) {
    setCurrentIndex(idx);
    setCycleSeed((s) => s + 1);
  }

  return (
    <div className="hero__visual animate-in">
      <div className="hero-showcase" id="hc-hero-showcase">
        <div className="hero-showcase__frame">
          <div className="hero-showcase__stage" id="hc-hero-stage">
            <div className="hero-showcase__slides" id="hc-hero-slides">
              {heroProducts.map((p, idx) => (
                <div
                  key={p.id}
                  className={`hero-showcase__slide ${idx === currentIndex ? 'is-active' : ''}`}
                  data-slide-index={idx}
                >
                  <img src={resolveAssetUrl(p.image)} alt={p.name} decoding="async" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="hero-showcase__info">
          <div className="hero-showcase__emblem">
            <h2 className="hero-showcase__caption-title" id="hc-hero-title">
              {activeProduct.name}
            </h2>
            <span className="badge badge--gold" id="hc-hero-price">
              {formatETB(activeProduct.price)}
            </span>
          </div>
          <div className="hero-showcase__stage-footer">
            <div className="hero-showcase__dots" id="hc-hero-dots" aria-label="Showcase slides">
              {heroProducts.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  className={`hero-showcase__dot ${idx === currentIndex ? 'is-active' : ''}`}
                  aria-label={`Show ${p.name}`}
                  onClick={() => handleSelectSlide(idx)}
                />
              ))}
            </div>
            <div className="flex-row gap-8">
              <button
                type="button"
                className="btn btn--outline btn--sm"
                id="hc-hero-quick-view"
                onClick={() => openProductModal(activeProduct.id)}
              >
                Quick View
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                id="hc-hero-add-cart"
                onClick={() => {
                  if (addToCart(activeProduct.id)) {
                    openCartDrawer();
                  }
                }}
              >
                Add to Bag
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
