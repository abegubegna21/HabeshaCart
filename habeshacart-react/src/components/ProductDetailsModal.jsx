import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { FREE_DELIVERY_THRESHOLD } from '../data/constants.js';
import { getDiscountPercent } from '../data/products.js';
import { formatETB } from '../utils/format.js';
import Icon from './Icon.jsx';
import MediaFrame from './MediaFrame.jsx';
import Stars from './Stars.jsx';

export default function ProductDetailsModal() {
  const {
    ROLES,
    ROLE_LABELS,
    activeProductId,
    closeProductModal,
    getProductById,
    getCategoryBySlug,
    isWishlisted,
    isCompared,
    toggleWishlist,
    toggleCompare,
    hasPermission,
    getProductReviews,
    submitProductReview,
    currentUser,
    addToCart,
    openCartDrawer,
    openCheckoutModal,
    openAccountModal,
  } = useApp();
  const { showToast } = useToast();

  const product = activeProductId ? getProductById(activeProductId) : null;
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    if (product) {
      setSelectedColor(product.colors?.[0]?.name || '');
      setSelectedSize(product.sizes?.[0] || '');
      setQuantity(1);
      setReviewRating('5');
      setReviewComment('');
    }
  }, [activeProductId]);

  const isOpen = Boolean(product);
  const cat = product ? getCategoryBySlug(product.category) : null;
  const discount = product ? getDiscountPercent(product) : 0;
  const wishlisted = product ? isWishlisted(product.id) : false;
  const compared = product ? isCompared(product.id) : false;
  const isOut = product ? product.stock <= 0 : false;
  const canReview = hasPermission('review_product');
  const reviews = product ? getProductReviews(product.id) : [];

  const freeShippingNote =
    product && product.price * quantity >= FREE_DELIVERY_THRESHOLD
      ? 'Qualifies for Free Addis Delivery'
      : 'Add 5,000 ETB+ in bag for Free Addis Delivery';

  function handleReviewSubmit(e) {
    e.preventDefault();
    if (!product) return;
    const res = submitProductReview(product.id, {
      rating: reviewRating,
      comment: reviewComment,
    });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    setReviewComment('');
    setReviewRating('5');
    showToast('Thank you! Your review has been published.', 'success');
  }

  return (
    <div
      className={`modal ${isOpen ? 'is-open' : ''}`}
      id="hc-product-modal"
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-label="Product details"
    >
      <div className="modal__backdrop" onClick={closeProductModal} />
      <div className="modal__dialog">
        <button
          type="button"
          className="modal__close"
          aria-label="Close product details"
          onClick={closeProductModal}
        >
          <Icon name="x" size={18} />
        </button>

        {product ? (
          <div id="hc-product-modal-body">
            <div className="product-modal__grid">
              <div>
                <MediaFrame
                  image={product.image}
                  alt={product.name}
                  label={cat?.name || 'Marketplace Item'}
                  iconName={cat?.icon || 'package'}
                  imageFit={product.imageFit || 'cover'}
                  hint={product.seller}
                />
              </div>

              <div className="flex-col gap-14">
                <div className="flex-row gap-8">
                  <span className="badge badge--gold">{cat?.name || ''}</span>
                  {discount > 0 ? (
                    <span className="badge badge--discount">Save {discount}%</span>
                  ) : null}
                  {isOut ? (
                    <span className="badge badge--stock-out">Out of Stock</span>
                  ) : (
                    <span className="badge badge--stock-in">{product.stock} available</span>
                  )}
                </div>

                <h2 className="pm-title">{product.name}</h2>

                <div className="flex-row gap-8 text-sm text-muted">
                  <Stars rating={product.rating} />
                  <span>
                    <strong>{product.rating}</strong> ({product.reviewCount} reviews)
                  </span>
                  <span>·</span>
                  <span>
                    Sold by <strong>{product.seller}</strong> ({product.originCity})
                  </span>
                </div>

                <div className="flex-row gap-12">
                  <span className="pm-price">{formatETB(product.price)}</span>
                  {product.previousPrice ? (
                    <span className="pm-old-price">{formatETB(product.previousPrice)}</span>
                  ) : null}
                </div>

                <p className="text-md text-subtle">{product.description}</p>

                {product.colors?.length > 0 ? (
                  <div>
                    <div className="field__label">
                      Finish / Color: <span className="pm-option-value">{selectedColor}</span>
                    </div>
                    <div className="swatch-group">
                      {product.colors.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          className={`swatch-btn ${selectedColor === c.name ? 'is-selected' : ''}`}
                          onClick={() => setSelectedColor(c.name)}
                        >
                          <span className="swatch-dot" style={{ backgroundColor: c.hex }} />
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {product.sizes?.length > 0 ? (
                  <div>
                    <div className="field__label">
                      Option / Size: <span className="pm-option-value">{selectedSize}</span>
                    </div>
                    <div className="size-group">
                      {product.sizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          className={`size-btn ${selectedSize === sz ? 'is-selected' : ''}`}
                          onClick={() => setSelectedSize(sz)}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="flex-row gap-8 mt-4">
                  <div className="qty-stepper" aria-label="Quantity">
                    <button
                      type="button"
                      id="pm-qty-dec"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    >
                      -
                    </button>
                    <span id="pm-qty-val">{quantity}</span>
                    <button
                      type="button"
                      id="pm-qty-inc"
                      aria-label="Increase quantity"
                      onClick={() =>
                        setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
                      }
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary btn-flex-1"
                    id="pm-add-cart"
                    disabled={isOut}
                    onClick={() => {
                      if (
                        addToCart(product.id, {
                          color: selectedColor,
                          size: selectedSize,
                          quantity,
                        })
                      ) {
                        closeProductModal();
                        openCartDrawer();
                      }
                    }}
                  >
                    <Icon name="bag" size={16} /> {isOut ? 'Out of Stock' : 'Add to Bag'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ink"
                    id="pm-buy-now"
                    disabled={isOut}
                    onClick={() => {
                      if (
                        addToCart(product.id, {
                          color: selectedColor,
                          size: selectedSize,
                          quantity,
                        })
                      ) {
                        closeProductModal();
                        openCheckoutModal();
                      }
                    }}
                  >
                    Buy Now
                  </button>
                </div>

                <div className="flex-between">
                  <div className="flex-row gap-8">
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      id="pm-toggle-wish"
                      aria-label="Save to wishlist"
                      onClick={() => toggleWishlist(product.id)}
                    >
                      <Icon
                        name="heart"
                        size={15}
                        fill={wishlisted ? 'currentColor' : 'none'}
                      />{' '}
                      {wishlisted ? 'Saved' : 'Wishlist'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      id="pm-toggle-compare"
                      onClick={() => toggleCompare(product.id)}
                    >
                      <Icon name="scale" size={15} /> {compared ? 'In Compare' : 'Compare'}
                    </button>
                  </div>
                  <span className="flex-row gap-6 text-xs text-muted">
                    <Icon name="truck" size={14} /> {freeShippingNote}
                  </span>
                </div>

                <div className="pm-highlights">
                  <div className="field__label mb-8">Product Highlights</div>
                  <ul className="pm-features-list">
                    {(product.features || []).map((f, idx) => (
                      <li key={idx}>• {f}</li>
                    ))}
                  </ul>
                </div>

                <div className="reviews-box">
                  <div className="flex-between">
                    <div className="field__label m-0">Customer Reviews ({reviews.length})</div>
                    <span className={`role-pill role-pill--${currentUser.role}`}>
                      {ROLE_LABELS[currentUser.role] || 'Guest'}
                    </span>
                  </div>

                  {canReview ? (
                    <form
                      id="pm-review-form"
                      className="flex-col gap-8"
                      onSubmit={handleReviewSubmit}
                    >
                      <div className="flex-row gap-8">
                        <label htmlFor="pm-review-rating" className="text-xs text-muted">
                          Rating:
                        </label>
                        <select
                          className="select select--compact"
                          id="pm-review-rating"
                          value={reviewRating}
                          onChange={(e) => setReviewRating(e.target.value)}
                        >
                          <option value="5">5 ★ Excellent</option>
                          <option value="4">4 ★ Very Good</option>
                          <option value="3">3 ★ Good</option>
                          <option value="2">2 ★ Fair</option>
                          <option value="1">1 ★ Poor</option>
                        </select>
                      </div>
                      <div className="flex-row gap-8">
                        <input
                          className="input"
                          id="pm-review-comment"
                          type="text"
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          required
                        />
                        <button type="submit" className="btn btn--primary btn--sm">
                          Post
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="text-xs text-muted">
                      {currentUser.loggedIn ? (
                        'Only Customer accounts can submit product reviews.'
                      ) : (
                        <>
                          Guest visitors can browse &amp; view details.{' '}
                          <button
                            type="button"
                            id="pm-signin-review"
                            className="link-inline-primary"
                            onClick={() => {
                              closeProductModal();
                              openAccountModal({ tab: 'login', role: ROLES.CUSTOMER });
                            }}
                          >
                            Sign in as a Customer
                          </button>{' '}
                          to write a review.
                        </>
                      )}
                    </p>
                  )}

                  {reviews.length > 0 ? (
                    <div className="pm-reviews-scroll">
                      {reviews.map((r) => (
                        <div key={r.id} className="review-item">
                          <div className="flex-between">
                            <strong>{r.author}</strong>
                            <span className="text-primary fw-700">{'★'.repeat(r.rating)}</span>
                          </div>
                          <p className="text-subtle mt-4">{r.comment}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">
                      No customer reviews added yet — be the first Customer to review!
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
