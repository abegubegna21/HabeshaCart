import { useApp } from '../context/AppContext.jsx';
import { getDiscountPercent } from '../data/products.js';
import { formatETB } from '../utils/format.js';
import Icon from './Icon.jsx';
import MediaFrame from './MediaFrame.jsx';
import Stars from './Stars.jsx';

export default function ProductCard({ product, isFlashDeal = false }) {
  const {
    getCategoryBySlug,
    isWishlisted,
    isCompared,
    toggleWishlist,
    toggleCompare,
    openProductModal,
    addToCart,
  } = useApp();

  const cat = getCategoryBySlug(product.category);
  const discount = getDiscountPercent(product);
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);
  const isOut = product.stock <= 0;
  const isLow = product.stock > 0 && product.stock <= 6;

  let claimedPct = 0;
  if (isFlashDeal && product.stockTotal) {
    claimedPct = Math.min(
      95,
      Math.max(15, Math.round(((product.stockTotal - product.stock) / product.stockTotal) * 100))
    );
  }

  return (
    <article className="product-card" data-product-id={product.id}>
      <div className="product-card__media">
        <div className="product-card__badges">
          {discount > 0 ? <span className="badge badge--discount">-{discount}%</span> : null}
          {isOut ? (
            <span className="badge badge--stock-out">Out of Stock</span>
          ) : isLow ? (
            <span className="badge badge--stock-low">Only {product.stock} left</span>
          ) : (
            <span className="badge badge--stock-in">In Stock</span>
          )}
        </div>

        <div className="product-card__quick-actions">
          <button
            type="button"
            className={`card-action-btn ${wishlisted ? 'is-active' : ''}`}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            title="Wishlist"
            onClick={() => toggleWishlist(product.id)}
          >
            <Icon name="heart" size={15} fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className={`card-action-btn ${compared ? 'is-compared' : ''}`}
            aria-label="Compare product"
            title="Compare"
            onClick={() => toggleCompare(product.id)}
          >
            <Icon name="scale" size={15} />
          </button>
          <button
            type="button"
            className="card-action-btn"
            aria-label={`Quick view ${product.name}`}
            title="Quick View"
            onClick={() => openProductModal(product.id)}
          >
            <Icon name="eye" size={15} />
          </button>
        </div>

        <button
          type="button"
          className="btn-block-media"
          aria-label={`View details for ${product.name}`}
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
        <div className="product-card__meta-row">
          <span className="product-card__category">{cat?.name || ''}</span>
          {product.colors?.length > 0 ? (
            <div className="product-card__swatches" aria-label="Available finishes">
              {product.colors.slice(0, 4).map((c) => (
                <span
                  key={c.name}
                  className="product-card__swatch-dot"
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                />
              ))}
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className="product-card__title"
          onClick={() => openProductModal(product.id)}
        >
          {product.name}
        </button>

        <p className="product-card__seller">
          {product.seller} · {product.originCity}
        </p>
        <p className="product-card__desc" title={product.description}>
          {product.description}
        </p>

        <div className="product-card__rating">
          <Stars rating={product.rating} />
          <span>
            {product.rating} ({product.reviewCount})
          </span>
        </div>

        {isFlashDeal && product.stockTotal ? (
          <div className="stock-progress">
            <div className="stock-progress__meta">
              <span>{claimedPct}% claimed</span>
              <span>{product.stock} remaining</span>
            </div>
            <div className="stock-progress__track">
              <div className="stock-progress__fill" style={{ width: `${claimedPct}%` }} />
            </div>
          </div>
        ) : null}

        <div className="product-card__pricing">
          <span className="product-card__price">{formatETB(product.price)}</span>
          {product.previousPrice ? (
            <span className="product-card__old-price">{formatETB(product.previousPrice)}</span>
          ) : null}
        </div>

        <div className="product-card__footer">
          <button
            type="button"
            className="btn btn--primary btn--sm btn--full"
            disabled={isOut}
            onClick={() => addToCart(product.id)}
          >
            <Icon name="bag" size={15} /> {isOut ? 'Unavailable' : 'Add to Bag'}
          </button>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => openProductModal(product.id)}
          >
            Details
          </button>
        </div>
      </div>
    </article>
  );
}
