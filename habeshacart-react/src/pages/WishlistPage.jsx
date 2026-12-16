import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import MediaFrame from '../components/MediaFrame.jsx';
import RecentlyViewedSection from '../components/RecentlyViewedSection.jsx';
import Stars from '../components/Stars.jsx';
import { useApp } from '../context/AppContext.jsx';
import { formatETB } from '../utils/format.js';

export default function WishlistPage() {
  const {
    wishlist,
    getProductById,
    getCategoryBySlug,
    removeFromWishlist,
    clearWishlist,
    addToCart,
    openCartDrawer,
    openProductModal,
  } = useApp();

  useEffect(() => {
    document.title = 'Saved Wishlist — HabeshaCart';
  }, []);

  const products = wishlist.map((id) => getProductById(id)).filter(Boolean);

  function handleMoveAllToCart() {
    let moved = 0;
    wishlist.forEach((id) => {
      if (addToCart(id)) moved += 1;
    });
    if (moved > 0) {
      clearWishlist();
      openCartDrawer();
    }
  }

  return (
    <main>
      <section className="page-hero">
        <div className="container wishlist-hero-row">
          <div>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Wishlist</span>
            </nav>
            <h1 className="page-hero__title">Your Saved Wishlist</h1>
            <p className="page-hero__subtitle">
              Keep track of your favorite Ethiopian crafts, apparel, and electronics saved locally
              in your browser.
            </p>
          </div>
          {products.length > 0 ? (
            <div id="hc-wishlist-actions" className="wishlist-actions-bar">
              <button
                type="button"
                className="btn btn--primary"
                id="hc-move-all-cart"
                onClick={handleMoveAllToCart}
              >
                Move All to Cart
              </button>
              <Link to="/shop" className="btn btn--outline">
                Continue Shopping
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <section className="section">
        <div className="container" id="hc-wishlist-container">
          {products.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Icon name="heart" size={26} />
              </div>
              <h2 className="empty-state__title">Your wishlist is empty</h2>
              <p className="empty-state__desc">
                Save your favorite Ethiopian crafts, electronics, and fashion pieces to revisit or
                move to your cart anytime.
              </p>
              <Link to="/shop" className="btn btn--primary">
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <div className="products-grid">
              {products.map((product) => {
                const cat = getCategoryBySlug(product.category);
                return (
                  <article key={product.id} className="product-card" data-wishlist-item={product.id}>
                    <div className="product-card__media">
                      <div className="product-card__quick-actions">
                        <button
                          type="button"
                          className="card-action-btn is-active"
                          aria-label="Remove from wishlist"
                          title="Remove"
                          onClick={() => removeFromWishlist(product.id)}
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="btn-block-media"
                        aria-label={`View ${product.name}`}
                        onClick={() => openProductModal(product.id)}
                      >
                        <MediaFrame
                          image={product.image}
                          alt={product.name}
                          label={cat?.name || 'Product'}
                          iconName={cat?.icon || 'package'}
                          imageFit={product.imageFit || 'cover'}
                        />
                      </button>
                    </div>
                    <div className="product-card__body">
                      <span className="product-card__category">{cat?.name || ''}</span>
                      <button
                        type="button"
                        className="product-card__title"
                        onClick={() => openProductModal(product.id)}
                      >
                        {product.name}
                      </button>
                      <p className="product-card__desc" title={product.description}>
                        {product.description}
                      </p>
                      <div className="product-card__rating">
                        <Stars rating={product.rating} />
                        <span>({product.reviewCount})</span>
                      </div>
                      <div className="product-card__pricing">
                        <span className="product-card__price">{formatETB(product.price)}</span>
                        {product.previousPrice ? (
                          <span className="product-card__old-price">
                            {formatETB(product.previousPrice)}
                          </span>
                        ) : null}
                      </div>
                      <div className="product-card__footer">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm btn--full"
                          disabled={product.stock <= 0}
                          onClick={() => {
                            if (addToCart(product.id)) {
                              removeFromWishlist(product.id);
                            }
                          }}
                        >
                          {product.stock <= 0 ? 'Out of Stock' : 'Move to Cart'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <RecentlyViewedSection subtitle="Items You Inspected" />
    </main>
  );
}
