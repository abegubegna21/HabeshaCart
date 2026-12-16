import { useApp } from '../context/AppContext.jsx';
import ProductCard from './ProductCard.jsx';

export default function RecentlyViewedSection({ subtitle = '' }) {
  const { recentlyViewedProducts, clearRecentlyViewed } = useApp();
  const items = recentlyViewedProducts.slice(0, 4);

  if (items.length === 0) return null;

  return (
    <section className="section section--alt" id="hc-recent-section">
      <div className="container">
        <div className="section__header">
          <div>
            <span className="section__eyebrow">{subtitle ? 'Recently Viewed' : 'Your Activity'}</span>
            <h2 className="section__title">{subtitle || 'Recently Viewed Products'}</h2>
          </div>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            id="hc-clear-recent"
            onClick={clearRecentlyViewed}
          >
            Clear History
          </button>
        </div>
        <div className="products-grid" id="hc-recent-grid">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
