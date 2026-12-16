import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatETB } from '../utils/format.js';
import Icon from './Icon.jsx';
import MediaFrame from './MediaFrame.jsx';

export default function CartDrawer() {
  const {
    isCartOpen,
    closeCartDrawer,
    cartSummary,
    getCategoryBySlug,
    updateCartItemQuantity,
    removeFromCart,
    clearCart,
    applyPromoCode,
    clearPromoCode,
    openProductModal,
    openCheckoutModal,
  } = useApp();
  const { showToast } = useToast();
  const [promoInput, setPromoInput] = useState('');

  function handlePromoSubmit(e) {
    e.preventDefault();
    if (applyPromoCode(promoInput)) {
      setPromoInput('');
    }
  }

  return (
    <div
      className={`drawer ${isCartOpen ? 'is-open' : ''}`}
      id="hc-cart-drawer"
      aria-hidden={!isCartOpen}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div className="drawer__backdrop" onClick={closeCartDrawer} />
      <aside className="drawer__panel">
        <div className="drawer__header">
          <h2 className="drawer__title">Shopping Bag</h2>
          <div className="flex-row gap-6">
            {cartSummary.items.length > 0 ? (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                id="hc-clear-cart-header"
                onClick={() => {
                  clearCart();
                  showToast('Shopping bag cleared.', 'success');
                }}
              >
                Clear
              </button>
            ) : null}
            <button
              type="button"
              className="icon-btn"
              aria-label="Close bag"
              onClick={closeCartDrawer}
            >
              <Icon name="x" size={20} />
            </button>
          </div>
        </div>

        <div className="drawer__body" id="hc-cart-body">
          {cartSummary.items.length === 0 ? (
            <div className="empty-state mt-24">
              <div className="empty-state__icon">
                <Icon name="bag" size={24} />
              </div>
              <h3 className="empty-state__title">Your bag is empty</h3>
              <p className="empty-state__desc">
                Discover handcrafted Ethiopian goods, electronics, and everyday essentials from
                local sellers.
              </p>
              <Link to="/shop" className="btn btn--primary" onClick={closeCartDrawer}>
                Explore Shop
              </Link>
            </div>
          ) : (
            <>
              <div className="delivery-threshold">
                <div>
                  {cartSummary.qualifiesFreeDelivery ? (
                    <>
                      <strong>Free delivery unlocked!</strong> Your order qualifies for free Addis
                      delivery.
                    </>
                  ) : (
                    <>
                      Add <strong>{formatETB(cartSummary.remainingForFree)}</strong> more for{' '}
                      <strong>Free Delivery</strong>.
                    </>
                  )}
                </div>
                <div
                  className="delivery-threshold__bar"
                  role="progressbar"
                  aria-valuenow={cartSummary.progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="delivery-threshold__fill"
                    style={{ width: `${cartSummary.progressPct}%` }}
                  />
                </div>
              </div>

              {cartSummary.items.map(({ key, product, color, size, quantity, lineTotal }) => {
                const cat = getCategoryBySlug(product.category);
                const variantText = [color, size].filter(Boolean).join(' · ');
                return (
                  <article key={key} className="cart-item">
                    <div className="cart-item__thumb">
                      <MediaFrame
                        image={product.image}
                        alt={product.name}
                        label={cat?.name || 'Item'}
                        iconName={cat?.icon || 'package'}
                        frameClass="media-frame--square"
                        hint=""
                      />
                    </div>
                    <div>
                      <div className="flex-between gap-8">
                        <button
                          type="button"
                          className="cart-item__title"
                          onClick={() => {
                            closeCartDrawer();
                            openProductModal(product.id);
                          }}
                        >
                          {product.name}
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--sm"
                          aria-label={`Remove ${product.name}`}
                          onClick={() => removeFromCart(key)}
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                      {variantText ? <p className="cart-item__variant">{variantText}</p> : null}
                      <p className="cart-item__variant">{formatETB(product.price)} each</p>
                      <div className="cart-item__controls">
                        <div className="qty-stepper" aria-label="Quantity selector">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateCartItemQuantity(key, -1)}
                          >
                            -
                          </button>
                          <span>{quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateCartItemQuantity(key, 1)}
                          >
                            +
                          </button>
                        </div>
                        <strong className="text-lg">{formatETB(lineTotal)}</strong>
                      </div>
                    </div>
                  </article>
                );
              })}
            </>
          )}
        </div>

        {cartSummary.items.length > 0 ? (
          <div className="drawer__footer" id="hc-cart-footer">
            {cartSummary.promoCode ? (
              <div className="cart-promo-pill">
                <span>Code {cartSummary.promoCode} applied</span>
                <button
                  type="button"
                  id="hc-remove-promo"
                  aria-label="Remove promo code"
                  className="cart-promo-remove"
                  onClick={() => {
                    clearPromoCode();
                    showToast('Promo code removed.', 'success');
                  }}
                >
                  Remove
                </button>
              </div>
            ) : (
              <form className="promo-form" id="hc-promo-form" onSubmit={handlePromoSubmit}>
                <label htmlFor="hc-promo-input" className="sr-only">
                  Promo code
                </label>
                <input
                  type="text"
                  id="hc-promo-input"
                  className="input"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
                <button type="submit" className="btn btn--outline btn--sm">
                  Apply
                </button>
              </form>
            )}

            <div className="cart-summary-rows">
              <div className="flex-between">
                <span className="text-muted">Subtotal</span>
                <strong>{formatETB(cartSummary.subtotal)}</strong>
              </div>
              {cartSummary.discountAmount > 0 ? (
                <div className="flex-between text-success">
                  <span>Promo ({cartSummary.promoCode})</span>
                  <strong>-{formatETB(cartSummary.discountAmount)}</strong>
                </div>
              ) : null}
              <div className="flex-between">
                <span className="text-muted">Estimated Delivery</span>
                <strong>
                  {cartSummary.deliveryFee === 0 ? 'Free' : formatETB(cartSummary.deliveryFee)}
                </strong>
              </div>
              <div className="cart-summary-total">
                <strong>Total</strong>
                <strong className="text-primary">{formatETB(cartSummary.total)}</strong>
              </div>
            </div>

            <div className="flex-col gap-8">
              <button
                type="button"
                className="btn btn--primary btn--full"
                id="hc-proceed-checkout"
                onClick={() => {
                  closeCartDrawer();
                  openCheckoutModal();
                }}
              >
                Proceed to Checkout <Icon name="arrowRight" size={16} />
              </button>
              <button
                type="button"
                className="btn btn--outline btn--full"
                onClick={closeCartDrawer}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
