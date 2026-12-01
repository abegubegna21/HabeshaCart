/**
 * HabeshaCart Wishlist, Comparison & Recently Viewed Module
 * Persists user-saved items, product comparison queue (up to 4 items),
 * and recently viewed history in LocalStorage.
 */

import { STORAGE_KEYS, readStorage, writeStorage } from './storage.js';
import { getProductById, getCategoryBySlug } from './products.js';
import { addToCart } from './cart.js';
import {
  formatETB,
  escapeHTML,
  icon,
  renderMediaFrame,
  renderStars,
  resolvePageUrl,
  showToast,
} from './utils.js';

const MAX_COMPARE_ITEMS = 4;
const MAX_RECENT_ITEMS = 8;

/* --- Wishlist --- */
export function getWishlist() {
  const saved = readStorage(STORAGE_KEYS.WISHLIST, []);
  return Array.isArray(saved) ? saved : [];
}

function saveWishlist(ids) {
  writeStorage(STORAGE_KEYS.WISHLIST, ids);
  window.dispatchEvent(new CustomEvent('hc:wishlist-updated', { detail: { ids } }));
}

export function isWishlisted(productId) {
  return getWishlist().includes(productId);
}

export function toggleWishlist(productId) {
  const product = getProductById(productId);
  if (!product) return false;

  const list = getWishlist();
  const exists = list.includes(productId);
  const next = exists ? list.filter((id) => id !== productId) : [...list, productId];
  saveWishlist(next);

  showToast(
    exists ? `${product.name} removed from wishlist.` : `${product.name} saved to wishlist.`,
    'success'
  );
  return !exists;
}

export function removeFromWishlist(productId) {
  const next = getWishlist().filter((id) => id !== productId);
  saveWishlist(next);
  showToast('Removed from wishlist.', 'success');
}

export function updateWishlistBadges() {
  const count = getWishlist().length;
  document.querySelectorAll('[data-wishlist-count]').forEach((el) => {
    el.textContent = String(count);
    el.classList.toggle('is-empty', count === 0);
  });
}

export function renderWishlistPage(openProductModalFn) {
  const container = document.getElementById('hc-wishlist-container');
  const actionsBar = document.getElementById('hc-wishlist-actions');
  if (!container) return;

  const products = getWishlist()
    .map((id) => getProductById(id))
    .filter(Boolean);

  if (actionsBar) {
    actionsBar.style.display = products.length > 0 ? 'flex' : 'none';
  }

  if (products.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">${icon('heart', 26)}</div>
        <h2 class="empty-state__title">Your wishlist is empty</h2>
        <p class="empty-state__desc">Save your favorite Ethiopian crafts, electronics, and fashion pieces to revisit or move to your cart anytime.</p>
        <a href="${resolvePageUrl('pages/shop.html')}" class="btn btn--primary">Browse Marketplace</a>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="products-grid">
      ${products
        .map((product) => {
          const cat = getCategoryBySlug(product.category);
          return `
            <article class="product-card" data-wishlist-item="${product.id}">
              <div class="product-card__media">
                <div class="product-card__quick-actions">
                  <button type="button" class="card-action-btn is-active" data-remove-wish="${product.id}" aria-label="Remove from wishlist" title="Remove">
                    ${icon('trash', 15)}
                  </button>
                </div>
                <button type="button" style="width:100%; display:block;" data-open-product="${product.id}" aria-label="View ${escapeHTML(product.name)}">
                  ${renderMediaFrame({
                    image: product.image,
                    alt: product.name,
                    label: cat?.name || 'Product',
                    iconName: cat?.icon || 'package',
                    imageFit: product.imageFit || 'cover',
                  })}
                </button>
              </div>
              <div class="product-card__body">
                <span class="product-card__category">${escapeHTML(cat?.name || '')}</span>
                <button type="button" class="product-card__title" data-open-product="${product.id}">${escapeHTML(product.name)}</button>
                <p class="product-card__desc" title="${escapeHTML(product.description)}">${escapeHTML(product.description)}</p>
                <div class="product-card__rating">
                  ${renderStars(product.rating)}
                  <span>(${product.reviewCount})</span>
                </div>
                <div class="product-card__pricing">
                  <span class="product-card__price">${formatETB(product.price)}</span>
                  ${product.previousPrice ? `<span class="product-card__old-price">${formatETB(product.previousPrice)}</span>` : ''}
                </div>
                <div class="product-card__footer">
                  <button type="button" class="btn btn--primary btn--sm btn--full" data-move-cart="${product.id}" ${product.stock <= 0 ? 'disabled' : ''}>
                    ${product.stock <= 0 ? 'Out of Stock' : 'Move to Cart'}
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  container.onclick = (e) => {
    const removeBtn = e.target.closest('[data-remove-wish]');
    if (removeBtn) {
      removeFromWishlist(removeBtn.dataset.removeWish);
      renderWishlistPage(openProductModalFn);
      return;
    }

    const moveBtn = e.target.closest('[data-move-cart]');
    if (moveBtn) {
      const id = moveBtn.dataset.moveCart;
      if (addToCart(id)) {
        removeFromWishlist(id);
        renderWishlistPage(openProductModalFn);
      }
      return;
    }

    const openBtn = e.target.closest('[data-open-product]');
    if (openBtn && typeof openProductModalFn === 'function') {
      openProductModalFn(openBtn.dataset.openProduct);
    }
  };
}

/* --- Product Comparison --- */
export function getCompareList() {
  const saved = readStorage(STORAGE_KEYS.COMPARE, []);
  return Array.isArray(saved) ? saved : [];
}

function saveCompareList(ids) {
  writeStorage(STORAGE_KEYS.COMPARE, ids);
  window.dispatchEvent(new CustomEvent('hc:compare-updated', { detail: { ids } }));
}

export function isCompared(productId) {
  return getCompareList().includes(productId);
}

export function toggleCompare(productId) {
  const product = getProductById(productId);
  if (!product) return false;

  const list = getCompareList();
  if (list.includes(productId)) {
    saveCompareList(list.filter((id) => id !== productId));
    showToast(`${product.name} removed from comparison.`, 'success');
    return false;
  }

  if (list.length >= MAX_COMPARE_ITEMS) {
    showToast(`You can compare up to ${MAX_COMPARE_ITEMS} products at a time.`, 'warning');
    return false;
  }

  saveCompareList([...list, productId]);
  showToast(`${product.name} added to comparison.`, 'success');
  return true;
}

export function removeFromCompare(productId) {
  saveCompareList(getCompareList().filter((id) => id !== productId));
}

export function clearCompare() {
  saveCompareList([]);
}

export function renderCompareTray() {
  const tray = document.getElementById('hc-compare-tray');
  const countEl = document.getElementById('hc-compare-count');
  const headerBadge = document.querySelector('[data-compare-count]');
  const ids = getCompareList();

  if (headerBadge) {
    headerBadge.textContent = String(ids.length);
    headerBadge.classList.toggle('is-empty', ids.length === 0);
  }

  if (!tray || !countEl) return;
  countEl.textContent = String(ids.length);
  tray.classList.toggle('is-visible', ids.length > 0);
}

export function renderCompareModalBody() {
  const body = document.getElementById('hc-compare-body');
  if (!body) return;

  const products = getCompareList()
    .map((id) => getProductById(id))
    .filter(Boolean);

  if (products.length === 0) {
    body.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">${icon('scale', 24)}</div>
        <h3 class="empty-state__title">No products selected for comparison</h3>
        <p class="empty-state__desc">Click the compare icon on any product card to compare prices, ratings, features, and availability side by side.</p>
      </div>
    `;
    return;
  }

  body.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
      <div>
        <h2 style="font-family:var(--font-display); font-size:1.45rem;">Product Comparison</h2>
        <p style="font-size:0.86rem; color:var(--color-text-muted);">Comparing ${products.length} of ${MAX_COMPARE_ITEMS} maximum products</p>
      </div>
      <button type="button" class="btn btn--outline btn--sm" id="hc-clear-compare-modal">Clear All</button>
    </div>
    <div class="compare-table-wrap">
      <table class="compare-table">
        <thead>
          <tr>
            <th>Attribute</th>
            ${products
              .map((p) => {
                const cat = getCategoryBySlug(p.category);
                return `
                  <td style="min-width:190px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:10px;">
                      <strong style="font-size:0.94rem;">${escapeHTML(p.name)}</strong>
                      <button type="button" class="icon-btn" style="width:28px;height:28px;" data-compare-remove="${p.id}" aria-label="Remove ${escapeHTML(p.name)}">
                        ${icon('x', 15)}
                      </button>
                    </div>
                    <div style="max-width:120px;">
                      ${renderMediaFrame({
                        image: p.image,
                        alt: p.name,
                        label: cat?.name || 'Item',
                        iconName: cat?.icon || 'package',
                        frameClass: 'media-frame--square',
                        hint: '',
                      })}
                    </div>
                  </td>
                `;
              })
              .join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>Price</th>
            ${products
              .map(
                (p) => `<td><strong style="color:var(--color-primary);">${formatETB(p.price)}</strong>${
                  p.previousPrice
                    ? `<div style="font-size:0.78rem; color:var(--color-text-muted); text-decoration:line-through;">${formatETB(p.previousPrice)}</div>`
                    : ''
                }</td>`
              )
              .join('')}
          </tr>
          <tr>
            <th>Category</th>
            ${products
              .map((p) => `<td>${escapeHTML(getCategoryBySlug(p.category)?.name || p.category)}</td>`)
              .join('')}
          </tr>
          <tr>
            <th>Rating</th>
            ${products
              .map(
                (p) =>
                  `<td><div style="display:flex; align-items:center; gap:6px;">${renderStars(p.rating)} <span>${p.rating} (${p.reviewCount})</span></div></td>`
              )
              .join('')}
          </tr>
          <tr>
            <th>Seller</th>
            ${products
              .map((p) => `<td>${escapeHTML(p.seller)}<br><small style="color:var(--color-text-muted);">${escapeHTML(p.originCity)}</small></td>`)
              .join('')}
          </tr>
          <tr>
            <th>Availability</th>
            ${products
              .map((p) => {
                if (p.stock <= 0) return `<td><span class="badge badge--stock-out">Out of Stock</span></td>`;
                if (p.stock <= 6) return `<td><span class="badge badge--stock-low">Low Stock (${p.stock} left)</span></td>`;
                return `<td><span class="badge badge--stock-in">In Stock (${p.stock})</span></td>`;
              })
              .join('')}
          </tr>
          <tr>
            <th>Key Features</th>
            ${products
              .map(
                (p) =>
                  `<td><ul style="display:flex; flex-direction:column; gap:4px; font-size:0.82rem;">${p.features
                    .map((f) => `<li>• ${escapeHTML(f)}</li>`)
                    .join('')}</ul></td>`
              )
              .join('')}
          </tr>
          <tr>
            <th>Action</th>
            ${products
              .map(
                (p) =>
                  `<td><button type="button" class="btn btn--primary btn--sm btn--full" data-compare-add-cart="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>${p.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</button></td>`
              )
              .join('')}
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

/* --- Recently Viewed --- */
export function recordRecentlyViewed(productId) {
  if (!getProductById(productId)) return;
  const current = readStorage(STORAGE_KEYS.RECENTLY_VIEWED, []);
  const list = Array.isArray(current) ? current.filter((id) => id !== productId) : [];
  list.unshift(productId);
  writeStorage(STORAGE_KEYS.RECENTLY_VIEWED, list.slice(0, MAX_RECENT_ITEMS));
  window.dispatchEvent(new CustomEvent('hc:recent-updated'));
}

export function getRecentlyViewedProducts() {
  const ids = readStorage(STORAGE_KEYS.RECENTLY_VIEWED, []);
  if (!Array.isArray(ids)) return [];
  return ids.map((id) => getProductById(id)).filter(Boolean);
}

export function clearRecentlyViewed() {
  writeStorage(STORAGE_KEYS.RECENTLY_VIEWED, []);
  window.dispatchEvent(new CustomEvent('hc:recent-updated'));
}

