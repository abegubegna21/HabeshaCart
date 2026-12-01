/**
 * HabeshaCart Shopping Cart Module
 * Handles cart persistence in LocalStorage, simulated promo codes,
 * subtotal/delivery calculations, and rendering/interaction of the global Cart Drawer.
 */

import { STORAGE_KEYS, readStorage, writeStorage, removeStorage } from './storage.js';
import { getProductById, getCategoryBySlug } from './products.js';
import { getCurrentUser, hasPermission } from './roles.js';
import {
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
  formatETB,
  escapeHTML,
  icon,
  renderMediaFrame,
  resolvePageUrl,
  showToast,
} from './utils.js';

const PROMO_CODES = {
  ETHIO10: { label: '10% Demo Discount', discountRate: 0.1, freeDelivery: false },
  ADDISFREE: { label: 'Free Addis Delivery (Demo)', discountRate: 0, freeDelivery: true },
};

function itemKey(item) {
  return `${item.productId}::${item.color || ''}::${item.size || ''}`;
}

export function getCart() {
  const saved = readStorage(STORAGE_KEYS.CART, []);
  return Array.isArray(saved) ? saved : [];
}

function saveCart(cart) {
  writeStorage(STORAGE_KEYS.CART, cart);
  window.dispatchEvent(new CustomEvent('hc:cart-updated', { detail: { cart } }));
}

export function getAppliedPromo() {
  const code = readStorage(STORAGE_KEYS.PROMO, '');
  return typeof code === 'string' && PROMO_CODES[code] ? code : '';
}

export function applyPromoCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    showToast('Enter a promo code (try ETHIO10 or ADDISFREE).', 'warning');
    return false;
  }
  if (!PROMO_CODES[code]) {
    showToast(`Code "${code}" not recognized. Try ETHIO10 or ADDISFREE.`, 'error');
    return false;
  }
  writeStorage(STORAGE_KEYS.PROMO, code);
  window.dispatchEvent(new CustomEvent('hc:cart-updated'));
  showToast(`Promo ${code} applied (${PROMO_CODES[code].label}).`, 'success');
  return true;
}

export function clearPromoCode() {
  removeStorage(STORAGE_KEYS.PROMO);
  window.dispatchEvent(new CustomEvent('hc:cart-updated'));
}

export function addToCart(productId, options = {}) {
  const user = getCurrentUser();
  if (!hasPermission('add_to_cart', user)) {
    const msg = user.loggedIn
      ? 'Only Customer accounts can add items to the shopping bag. Switch to a Customer account.'
      : 'Please sign in or register as a Customer to add items to your bag.';
    showToast(msg, 'warning');
    window.dispatchEvent(
      new CustomEvent('hc:open-auth', { detail: { role: 'customer', tab: user.loggedIn ? 'login' : 'register' } })
    );
    return false;
  }

  const product = getProductById(productId);
  if (!product) return false;
  if (product.status && product.status !== 'approved') {
    showToast('This product is currently awaiting Administrator approval.', 'warning');
    return false;
  }
  if (product.stock <= 0) {
    showToast('This item is currently out of stock.', 'warning');
    return false;
  }

  const color = options.color || (product.colors[0]?.name ?? '');
  const size = options.size || (product.sizes[0] ?? '');
  const qty = Math.max(1, Number(options.quantity) || 1);

  const cart = getCart();
  const key = itemKey({ productId, color, size });
  const existing = cart.find((entry) => itemKey(entry) === key);

  if (existing) {
    const nextQty = Math.min(product.stock, existing.quantity + qty);
    if (nextQty === existing.quantity) {
      showToast(`Maximum available stock (${product.stock}) reached in bag.`, 'warning');
      return false;
    }
    existing.quantity = nextQty;
  } else {
    cart.push({
      productId,
      color,
      size,
      quantity: Math.min(product.stock, qty),
    });
  }

  saveCart(cart);
  showToast(`${product.name} added to your bag.`, 'success');
  return true;
}

export function updateCartItemQuantity(key, delta) {
  const cart = getCart();
  const idx = cart.findIndex((entry) => itemKey(entry) === key);
  if (idx === -1) return;

  const product = getProductById(cart[idx].productId);
  const maxStock = product ? Math.max(1, product.stock) : 99;
  const nextQty = cart[idx].quantity + delta;

  if (nextQty <= 0) {
    cart.splice(idx, 1);
  } else if (nextQty > maxStock) {
    showToast(`Only ${maxStock} unit(s) available in stock.`, 'warning');
    return;
  } else {
    cart[idx].quantity = nextQty;
  }

  saveCart(cart);
}

export function removeFromCart(key) {
  const cart = getCart().filter((entry) => itemKey(entry) !== key);
  saveCart(cart);
  showToast('Item removed from bag.', 'success');
}

export function clearCart() {
  removeStorage(STORAGE_KEYS.PROMO);
  saveCart([]);
}

export function getCartSummary() {
  const cart = getCart();
  let itemCount = 0;
  let subtotal = 0;
  const detailedItems = [];

  for (const entry of cart) {
    const product = getProductById(entry.productId);
    if (!product) continue;
    const lineTotal = product.price * entry.quantity;
    itemCount += entry.quantity;
    subtotal += lineTotal;
    detailedItems.push({
      key: itemKey(entry),
      product,
      color: entry.color,
      size: entry.size,
      quantity: entry.quantity,
      lineTotal,
    });
  }

  const promoCode = detailedItems.length > 0 ? getAppliedPromo() : '';
  const promoRule = promoCode ? PROMO_CODES[promoCode] : null;
  const discountAmount = promoRule?.discountRate
    ? Math.round(subtotal * promoRule.discountRate)
    : 0;

  const qualifiesFreeDelivery =
    subtotal >= FREE_DELIVERY_THRESHOLD || Boolean(promoRule?.freeDelivery);
  const deliveryFee =
    detailedItems.length === 0 ? 0 : qualifiesFreeDelivery ? 0 : STANDARD_DELIVERY_FEE;
  const total = Math.max(0, subtotal - discountAmount + deliveryFee);
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progressPct = qualifiesFreeDelivery
    ? 100
    : Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  return {
    items: detailedItems,
    itemCount,
    subtotal,
    promoCode,
    promoLabel: promoRule?.label || '',
    discountAmount,
    deliveryFee,
    total,
    qualifiesFreeDelivery,
    remainingForFree,
    progressPct,
  };
}

export function renderCartDrawer() {
  const bodyEl = document.getElementById('hc-cart-body');
  const footerEl = document.getElementById('hc-cart-footer');
  const clearHeaderBtn = document.getElementById('hc-clear-cart-header');
  const countEls = document.querySelectorAll('[data-cart-count]');

  const summary = getCartSummary();

  countEls.forEach((el) => {
    el.textContent = String(summary.itemCount);
    el.classList.toggle('is-empty', summary.itemCount === 0);
  });

  if (clearHeaderBtn) {
    clearHeaderBtn.style.display = summary.items.length > 0 ? 'inline-flex' : 'none';
  }

  if (!bodyEl || !footerEl) return;

  if (summary.items.length === 0) {
    bodyEl.innerHTML = `
      <div class="empty-state" style="margin-top: 24px;">
        <div class="empty-state__icon">${icon('bag', 24)}</div>
        <h3 class="empty-state__title">Your bag is empty</h3>
        <p class="empty-state__desc">Discover handcrafted Ethiopian goods, electronics, and everyday essentials from local sellers.</p>
        <a href="${resolvePageUrl('pages/shop.html')}" class="btn btn--primary" data-close-cart>Explore Shop</a>
      </div>
    `;
    footerEl.innerHTML = '';
    return;
  }

  const thresholdBanner = `
    <div class="delivery-threshold">
      <div>
        ${
          summary.qualifiesFreeDelivery
            ? `<strong>Free delivery unlocked!</strong> Your order qualifies for free Addis delivery.`
            : `Add <strong>${formatETB(summary.remainingForFree)}</strong> more for <strong>Free Delivery</strong>.`
        }
      </div>
      <div class="delivery-threshold__bar" role="progressbar" aria-valuenow="${summary.progressPct}" aria-valuemin="0" aria-valuemax="100">
        <div class="delivery-threshold__fill" style="width:${summary.progressPct}%"></div>
      </div>
    </div>
  `;

  const itemsHTML = summary.items
    .map(({ key, product, color, size, quantity, lineTotal }) => {
      const cat = getCategoryBySlug(product.category);
      const variantText = [color, size].filter(Boolean).join(' · ');
      return `
        <article class="cart-item" data-cart-key="${escapeHTML(key)}">
          <div class="cart-item__thumb">
            ${renderMediaFrame({
              image: product.image,
              alt: product.name,
              label: cat?.name || 'Item',
              iconName: cat?.icon || 'package',
              frameClass: 'media-frame--square',
              hint: '',
            })}
          </div>
          <div>
            <div style="display:flex; justify-content:space-between; gap:8px;">
              <button type="button" class="cart-item__title" data-cart-inspect="${product.id}">${escapeHTML(product.name)}</button>
              <button type="button" class="icon-btn" style="width:28px;height:28px;flex-shrink:0;" data-cart-remove="${escapeHTML(key)}" aria-label="Remove ${escapeHTML(product.name)}">
                ${icon('trash', 15)}
              </button>
            </div>
            ${variantText ? `<p class="cart-item__variant">${escapeHTML(variantText)}</p>` : ''}
            <p class="cart-item__variant">${formatETB(product.price)} each</p>
            <div class="cart-item__controls">
              <div class="qty-stepper" aria-label="Quantity selector">
                <button type="button" data-cart-dec="${escapeHTML(key)}" aria-label="Decrease quantity">-</button>
                <span>${quantity}</span>
                <button type="button" data-cart-inc="${escapeHTML(key)}" aria-label="Increase quantity">+</button>
              </div>
              <strong style="color:var(--color-text); font-size:0.94rem;">${formatETB(lineTotal)}</strong>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  bodyEl.innerHTML = thresholdBanner + itemsHTML;

  footerEl.innerHTML = `
    ${
      summary.promoCode
        ? `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 12px; border-radius:var(--radius-pill); background:var(--color-primary-soft); color:var(--color-primary); font-size:0.8rem; font-weight:600; margin-bottom:12px;">
        <span>Code ${escapeHTML(summary.promoCode)} applied</span>
        <button type="button" id="hc-remove-promo" aria-label="Remove promo code" style="font-weight:700;">Remove</button>
      </div>
    `
        : `
      <form class="promo-form" id="hc-promo-form">
        <label for="hc-promo-input" class="sr-only">Promo code</label>
        <input type="text" id="hc-promo-input" class="input" placeholder="Promo code (try ETHIO10)">
        <button type="submit" class="btn btn--outline btn--sm">Apply</button>
      </form>
    `
    }

    <div style="display:flex; flex-direction:column; gap:7px; margin-bottom:14px; font-size:0.88rem;">
      <div style="display:flex; justify-content:space-between;">
        <span style="color:var(--color-text-muted);">Subtotal</span>
        <strong>${formatETB(summary.subtotal)}</strong>
      </div>
      ${
        summary.discountAmount > 0
          ? `
        <div style="display:flex; justify-content:space-between; color:var(--color-success);">
          <span>Promo (${escapeHTML(summary.promoCode)})</span>
          <strong>-${formatETB(summary.discountAmount)}</strong>
        </div>
      `
          : ''
      }
      <div style="display:flex; justify-content:space-between;">
        <span style="color:var(--color-text-muted);">Estimated Delivery</span>
        <strong>${summary.deliveryFee === 0 ? 'Free' : formatETB(summary.deliveryFee)}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; padding-top:8px; border-top:1px solid var(--color-border); font-size:1.05rem;">
        <strong>Total</strong>
        <strong style="color:var(--color-primary);">${formatETB(summary.total)}</strong>
      </div>
    </div>
    <div style="display:flex; flex-direction:column; gap:8px;">
      <button type="button" class="btn btn--primary btn--full" id="hc-proceed-checkout">
        Proceed to Checkout ${icon('arrowRight', 16)}
      </button>
      <button type="button" class="btn btn--outline btn--full" data-close-cart>
        Continue Shopping
      </button>
    </div>
  `;
}

export function initCartDrawerEvents(onProceedToCheckout) {
  const drawer = document.getElementById('hc-cart-drawer');
  if (!drawer) return;

  drawer.addEventListener('submit', (e) => {
    if (e.target.id === 'hc-promo-form') {
      e.preventDefault();
      const input = document.getElementById('hc-promo-input');
      applyPromoCode(input?.value || '');
    }
  });

  drawer.addEventListener('click', (e) => {
    const incBtn = e.target.closest('[data-cart-inc]');
    if (incBtn) {
      updateCartItemQuantity(incBtn.dataset.cartInc, 1);
      return;
    }

    const decBtn = e.target.closest('[data-cart-dec]');
    if (decBtn) {
      updateCartItemQuantity(decBtn.dataset.cartDec, -1);
      return;
    }

    const removeBtn = e.target.closest('[data-cart-remove]');
    if (removeBtn) {
      removeFromCart(removeBtn.dataset.cartRemove);
      return;
    }

    const inspectBtn = e.target.closest('[data-cart-inspect]');
    if (inspectBtn) {
      closeCartDrawer();
      window.dispatchEvent(
        new CustomEvent('hc:open-product', { detail: { productId: inspectBtn.dataset.cartInspect } })
      );
      return;
    }

    if (e.target.closest('#hc-remove-promo')) {
      clearPromoCode();
      showToast('Promo code removed.', 'success');
      return;
    }

    if (e.target.closest('#hc-clear-cart-header')) {
      clearCart();
      showToast('Shopping bag cleared.', 'success');
      return;
    }

    if (e.target.closest('#hc-proceed-checkout')) {
      closeCartDrawer();
      if (typeof onProceedToCheckout === 'function') {
        onProceedToCheckout();
      }
      return;
    }

    if (e.target.closest('[data-close-cart]') || e.target.classList.contains('drawer__backdrop')) {
      closeCartDrawer();
    }
  });

  window.addEventListener('hc:cart-updated', () => {
    renderCartDrawer();
  });

  renderCartDrawer();
}

export function openCartDrawer() {
  const drawer = document.getElementById('hc-cart-drawer');
  if (!drawer) return;
  renderCartDrawer();
  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
}

export function closeCartDrawer() {
  const drawer = document.getElementById('hc-cart-drawer');
  if (!drawer) return;
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
}
