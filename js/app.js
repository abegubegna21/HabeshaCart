/**
 * HabeshaCart Main Application Controller
 * Renders shared layout shells (Navbar, Search Overlay, Cart Drawer, Mobile Tab Bar, Modals, Footer),
 * initializes homepage sections, interactive hero showcase, product quick-view modal,
 * account demo UI, countdown timer, scroll reveal, recently viewed items, and dark mode.
 */

import {
  getApprovedProducts,
  getCategories,
  getCategoryBySlug,
  getCategoryCounts,
  getDiscountPercent,
  getProductById,
} from './products.js';
import {
  ROLES,
  ROLE_LABELS,
  getAllStores,
  getCurrentUser,
  getCustomerOrders,
  getPlatformReport,
  getProductReviews,
  getSellerOrders,
  getSellerProducts,
  getSellerStore,
  hasPermission,
  loginUser,
  logoutUser,
  registerUser,
  submitProductReview,
} from './roles.js';
import { openAdminPortal, openSellerPortal } from './portal.js';
import { STORAGE_KEYS, readStorage, writeStorage } from './storage.js';
import {
  addToCart,
  initCartDrawerEvents,
  openCartDrawer,
  renderCartDrawer,
} from './cart.js';
import {
  clearCompare,
  clearRecentlyViewed,
  getRecentlyViewedProducts,
  getWishlist,
  isCompared,
  isWishlisted,
  recordRecentlyViewed,
  removeFromCompare,
  renderCompareModalBody,
  renderCompareTray,
  renderWishlistPage,
  toggleCompare,
  toggleWishlist,
  updateWishlistBadges,
} from './wishlist.js';
import { initShopPage } from './filters.js';
import { getDemoOrders, openCheckoutModal } from './checkout.js';
import {
  FREE_DELIVERY_THRESHOLD,
  applyDynamicVisuals,
  debounce,
  escapeHTML,
  formatETB,
  icon,
  renderMediaFrame,
  renderStars,
  resolvePageUrl,
  showToast,
} from './utils.js';

/* ==========================================================================
   Theme Management (Light / Dark)
   ========================================================================== */
function applySavedTheme() {
  const saved = readStorage(STORAGE_KEYS.THEME, 'light');
  document.documentElement.setAttribute('data-theme', saved === 'dark' ? 'dark' : 'light');
  updateThemeButtonIcon();
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  writeStorage(STORAGE_KEYS.THEME, next);
  updateThemeButtonIcon();
  showToast(`Switched to ${next} mode.`, 'success', 2000);
}

function updateThemeButtonIcon() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.innerHTML = icon(isDark ? 'sun' : 'moon', 18);
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('title', isDark ? 'Light mode' : 'Dark mode');
  });
}

/* ==========================================================================
   Shared Layout Injection (Header, Mobile Nav, Tab Bar, Modals, Footer)
   ========================================================================== */
function getActivePageKey() {
  return document.body.dataset.page || 'home';
}

function getEffectiveNavKey() {
  const activePage = getActivePageKey();
  if (activePage === 'shop') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('deals') === 'true') return 'deals';
  }
  return activePage;
}

function injectShell() {
  const activePage = getActivePageKey();
  const activeNavKey = getEffectiveNavKey();
  const homeUrl = resolvePageUrl('index.html');
  const shopUrl = resolvePageUrl('pages/shop.html');
  const wishlistUrl = resolvePageUrl('pages/wishlist.html');
  const aboutUrl = resolvePageUrl('pages/about.html');
  const contactUrl = resolvePageUrl('pages/contact.html');

  const navItems = [
    { key: 'home', label: 'Home', href: homeUrl },
    { key: 'shop', label: 'Shop', href: shopUrl },
    { key: 'categories', label: 'Categories', href: activePage === 'home' ? '#categories' : `${homeUrl}#categories` },
    { key: 'deals', label: 'Deals', href: activePage === 'home' ? '#flash-deals' : `${shopUrl}?deals=true` },
    { key: 'about', label: 'About', href: aboutUrl },
    { key: 'contact', label: 'Contact', href: contactUrl },
  ];

  const headerHost = document.getElementById('hc-header-host');
  if (headerHost) {
    headerHost.innerHTML = `
      <header class="site-header" id="hc-site-header">
        <div class="container navbar">
          <div class="flex-row gap-12">
            <button type="button" class="icon-btn mobile-menu-btn" id="hc-mobile-menu-open" aria-label="Open navigation menu">
              ${icon('menu', 21)}
            </button>
            <a href="${homeUrl}" class="brand-logo" aria-label="HabeshaCart Home">
              <img src="${resolvePageUrl('assets/icons/habeshacart-logo.png')}" alt="HabeshaCart — Discover Ethiopia" class="brand-logo__img">
            </a>
          </div>

          <nav class="nav-links" aria-label="Main navigation">
            ${navItems
              .map(
                (item) => `
              <a href="${item.href}" class="nav-link ${activeNavKey === item.key ? 'is-active' : ''}">
                ${item.label}
              </a>
            `
              )
              .join('')}
          </nav>

          <div class="nav-actions">
            <button type="button" class="icon-btn" id="hc-search-toggle" aria-label="Search products" aria-expanded="false">
              ${icon('search', 18)}
            </button>
            <button type="button" class="icon-btn" id="hc-compare-open-header" aria-label="Compare products" title="Compare products">
              ${icon('scale', 18)}
              <span class="icon-btn__badge is-empty" data-compare-count>0</span>
            </button>
            <a href="${wishlistUrl}" class="icon-btn ${activePage === 'wishlist' ? 'is-active' : ''}" aria-label="Wishlist" title="Wishlist">
              ${icon('heart', 18)}
              <span class="icon-btn__badge is-empty" data-wishlist-count>0</span>
            </a>
            <button type="button" class="icon-btn" id="hc-cart-open" aria-label="Shopping bag" title="Shopping bag">
              ${icon('bag', 18)}
              <span class="icon-btn__badge is-empty" data-cart-count>0</span>
            </button>
            <button type="button" class="btn btn--outline btn--sm role-workspace-btn is-hidden" id="hc-portal-btn"></button>
            <div class="account-menu-wrap" id="hc-account-menu-wrap">
              <button type="button" class="icon-btn" id="hc-account-open" aria-label="Account" aria-expanded="false" aria-haspopup="true" title="Account">
                ${icon('user', 18)}
              </button>
              <div class="account-dropdown" id="hc-account-dropdown" aria-hidden="true"></div>
            </div>
            <button type="button" class="icon-btn" data-theme-toggle aria-label="Toggle color theme">
              ${icon('moon', 18)}
            </button>
          </div>
        </div>

        <div class="search-overlay" id="hc-search-overlay" aria-hidden="true">
          <div class="container">
            <form class="search-overlay__form" id="hc-global-search-form">
              ${icon('search', 18)}
              <input type="search" class="search-overlay__input" id="hc-global-search-input"
                     autocomplete="off">
              <button type="submit" class="btn btn--primary btn--sm">Search</button>
              <button type="button" class="icon-btn" id="hc-search-close" aria-label="Close search">
                ${icon('x', 18)}
              </button>
            </form>
            <div class="search-results-dropdown" id="hc-global-search-results"></div>
          </div>
        </div>
      </header>

      <div class="mobile-nav" id="hc-mobile-nav" aria-hidden="true">
        <div class="mobile-nav__backdrop" data-close-mobile-nav></div>
        <aside class="mobile-nav__panel" aria-label="Mobile navigation">
          <div class="mobile-nav__header">
            <span class="brand-logo__name">Habesha<span>Cart</span></span>
            <button type="button" class="icon-btn" data-close-mobile-nav aria-label="Close menu">${icon('x', 20)}</button>
          </div>
          <nav class="mobile-nav__links">
            ${navItems
              .map(
                (item) => `
              <a href="${item.href}" class="mobile-nav__link ${activeNavKey === item.key ? 'is-active' : ''}" data-close-mobile-nav>
                <span>${item.label}</span>
                ${icon('chevronRight', 16)}
              </a>
            `
              )
              .join('')}
            <a href="${wishlistUrl}" class="mobile-nav__link ${activePage === 'wishlist' ? 'is-active' : ''}">
              <span>Wishlist</span>
              ${icon('heart', 16)}
            </a>
          </nav>
          <div class="mobile-nav__footer">
            <button type="button" class="btn btn--outline btn--full is-hidden" id="hc-mobile-portal-btn"></button>
            <button type="button" class="btn btn--primary btn--full" id="hc-mobile-account-btn">Account &amp; Role</button>
            <button type="button" class="btn btn--outline btn--full" data-theme-toggle-text>Toggle Dark / Light Mode</button>
          </div>
        </aside>
      </div>
    `;
  }

  const footerHost = document.getElementById('hc-footer-host');
  if (footerHost) {
    footerHost.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <a href="${homeUrl}" class="brand-logo">
                <div class="brand-logo__mark">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M5 7h15l-1.5 9h-12L5 7Z" stroke="#FAF8F3"/>
                    <path d="M2 4h3l1 3" stroke="#C59B38"/>
                    <circle cx="9.5" cy="19.5" r="1.5" fill="#C59B38" stroke="none"/>
                    <circle cx="16.5" cy="19.5" r="1.5" fill="#C59B38" stroke="none"/>
                  </svg>
                </div>
                <div class="brand-logo__text">
                  <span class="brand-logo__name">Habesha<span>Cart</span></span>
                  <span class="brand-logo__tag">Discover Ethiopia. Shop Smarter.</span>
                </div>
              </a>
              <p class="footer-brand__desc">
                Ethiopia's curated online marketplace connecting shoppers with trusted local artisans, fashion houses, and electronics retailers across the nation.
              </p>
              <div class="footer-socials">
                <button type="button" class="footer-social-btn" data-social="Instagram (@habeshacart.et)" aria-label="Instagram">IG</button>
                <a href="https://t.me/HabeshaCartOfficial2119" class="footer-social-btn" target="_blank" rel="noopener noreferrer" aria-label="Telegram @HabeshaCartOfficial2119" title="Telegram (@HabeshaCartOfficial2119)">TG</a>
                <button type="button" class="footer-social-btn" data-social="Facebook (HabeshaCart Ethiopia)" aria-label="Facebook">FB</button>
                <button type="button" class="footer-social-btn" data-social="TikTok (@habeshacart)" aria-label="TikTok">TT</button>
              </div>
            </div>

            <div>
              <h3 class="footer-heading">Quick Links</h3>
              <ul class="footer-links">
                <li><a href="${homeUrl}">Home</a></li>
                <li><a href="${shopUrl}">All Products</a></li>
                <li><a href="${shopUrl}?deals=true">Flash Deals</a></li>
                <li><a href="${wishlistUrl}">Saved Wishlist</a></li>
                <li><a href="${aboutUrl}">About HabeshaCart</a></li>
                <li><a href="${contactUrl}">Contact Support</a></li>
              </ul>
            </div>

            <div>
              <h3 class="footer-heading">Categories</h3>
              <ul class="footer-links">
                ${getCategories()
                  .slice(0, 6)
                  .map(
                    (c) => `<li><a href="${shopUrl}?category=${c.slug}">${escapeHTML(c.name)}</a></li>`
                  )
                  .join('')}
              </ul>
            </div>

            <div>
              <h3 class="footer-heading">Stay Updated</h3>
              <p class="text-sm text-pro-muted">
                Receive new artisan drops, Addis seasonal offers, and flash deal alerts.
              </p>
              <form class="newsletter-form" id="hc-newsletter-form" novalidate>
                <div class="newsletter-form__row">
                  <label for="hc-newsletter-email" class="sr-only">Email address</label>
                  <input type="email" id="hc-newsletter-email" class="newsletter-form__input">
                  <button type="submit" class="btn btn--primary btn--sm">Subscribe</button>
                </div>
                <p class="newsletter-form__msg" id="hc-newsletter-msg" aria-live="polite"></p>
              </form>
            </div>
          </div>

          <div class="footer-bottom">
            <div class="footer-payments" aria-label="Supported payment demonstrations">
              <span class="footer-payment-pill">Cash on Delivery</span>
              <span class="footer-payment-pill">Telebirr (Demo)</span>
              <span class="footer-payment-pill">CBE Birr (Demo)</span>
              <span class="footer-payment-pill">Bank Transfer</span>
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  // Global Drawers, Modals, Compare Tray, Mobile Tab Bar & Back-to-top
  if (!document.getElementById('hc-global-overlays')) {
    const overlays = document.createElement('div');
    overlays.id = 'hc-global-overlays';
    overlays.innerHTML = `
      <!-- Frosted iPhone-Style Mobile Bottom Tab Bar -->
      <nav class="mobile-tabbar" aria-label="Mobile quick navigation">
        <a href="${homeUrl}" class="mobile-tabbar__item ${activeNavKey === 'home' ? 'is-active' : ''}">
          ${icon('home', 19)}
          <span>Home</span>
        </a>
        <a href="${shopUrl}" class="mobile-tabbar__item ${activeNavKey === 'shop' || activeNavKey === 'deals' ? 'is-active' : ''}">
          ${icon('grid', 19)}
          <span>Shop</span>
        </a>
        <button type="button" class="mobile-tabbar__item" id="hc-tab-search">
          ${icon('search', 19)}
          <span>Search</span>
        </button>
        <a href="${wishlistUrl}" class="mobile-tabbar__item ${activeNavKey === 'wishlist' ? 'is-active' : ''}">
          ${icon('heart', 19)}
          <span class="mobile-tabbar__badge is-empty" data-wishlist-count>0</span>
          <span>Wishlist</span>
        </a>
        <button type="button" class="mobile-tabbar__item" id="hc-tab-bag">
          ${icon('bag', 19)}
          <span class="mobile-tabbar__badge is-empty" data-cart-count>0</span>
          <span>Bag</span>
        </button>
      </nav>

      <!-- Shopping Cart Drawer -->
      <div class="drawer" id="hc-cart-drawer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Shopping bag">
        <div class="drawer__backdrop"></div>
        <aside class="drawer__panel">
          <div class="drawer__header">
            <h2 class="drawer__title">Shopping Bag</h2>
            <div class="flex-row gap-6">
              <button type="button" class="btn btn--ghost btn--sm is-hidden" id="hc-clear-cart-header">Clear</button>
              <button type="button" class="icon-btn" data-close-cart aria-label="Close bag">${icon('x', 20)}</button>
            </div>
          </div>
          <div class="drawer__body" id="hc-cart-body"></div>
          <div class="drawer__footer" id="hc-cart-footer"></div>
        </aside>
      </div>

      <!-- Product Details Modal -->
      <div class="modal" id="hc-product-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Product details">
        <div class="modal__backdrop" data-close-modal="hc-product-modal"></div>
        <div class="modal__dialog">
          <button type="button" class="modal__close" data-close-modal="hc-product-modal" aria-label="Close product details">${icon('x', 18)}</button>
          <div id="hc-product-modal-body"></div>
        </div>
      </div>

      <!-- Product Comparison Floating Tray & Modal -->
      <div class="compare-tray" id="hc-compare-tray" aria-live="polite">
        <span class="text-sm fw-600">
          Compare (<span id="hc-compare-count">0</span>/4)
        </span>
        <button type="button" class="btn btn--primary btn--sm" id="hc-open-compare-modal">Compare Now</button>
        <button type="button" class="icon-btn icon-btn--md" id="hc-clear-compare-tray" aria-label="Clear comparison">${icon('x', 15)}</button>
      </div>

      <div class="modal" id="hc-compare-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Product comparison">
        <div class="modal__backdrop" data-close-modal="hc-compare-modal"></div>
        <div class="modal__dialog modal__dialog--lg">
          <button type="button" class="modal__close" data-close-modal="hc-compare-modal" aria-label="Close comparison">${icon('x', 18)}</button>
          <div id="hc-compare-body"></div>
        </div>
      </div>

      <!-- Multi-Step Checkout Modal -->
      <div class="modal" id="hc-checkout-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Checkout">
        <div class="modal__backdrop" data-close-modal="hc-checkout-modal"></div>
        <div class="modal__dialog">
          <button type="button" class="modal__close" data-close-modal="hc-checkout-modal" aria-label="Close checkout">${icon('x', 18)}</button>
          <div id="hc-checkout-content"></div>
        </div>
      </div>

      <!-- User Account Modal (Demo Auth) -->
      <div class="modal" id="hc-account-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-label="User account">
        <div class="modal__backdrop" data-close-modal="hc-account-modal"></div>
        <div class="modal__dialog modal__dialog--sm">
          <button type="button" class="modal__close" data-close-modal="hc-account-modal" aria-label="Close account modal">${icon('x', 18)}</button>
          <div id="hc-account-body"></div>
        </div>
      </div>

      <!-- Role Workspace Modal (Seller Studio & Admin Console) -->
      <div class="modal" id="hc-portal-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Role Workspace">
        <div class="modal__backdrop" data-close-modal="hc-portal-modal"></div>
        <div class="modal__dialog modal__dialog--lg">
          <button type="button" class="modal__close" data-close-modal="hc-portal-modal" aria-label="Close workspace">${icon('x', 18)}</button>
          <div id="hc-portal-body"></div>
        </div>
      </div>

      <!-- Back to Top Button -->
      <button type="button" class="back-to-top" id="hc-back-to-top" aria-label="Back to top" title="Back to top">
        ${icon('arrowUp', 19)}
      </button>
    `;
    document.body.appendChild(overlays);
  }
}

/* ==========================================================================
   Reusable Product Card Renderer
   ========================================================================== */
export function renderProductCard(product, options = {}) {
  const cat = getCategoryBySlug(product.category);
  const discount = getDiscountPercent(product);
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);
  const isOut = product.stock <= 0;
  const isLow = product.stock > 0 && product.stock <= 6;

  let stockBadge = `<span class="badge badge--stock-in">In Stock</span>`;
  if (isOut) stockBadge = `<span class="badge badge--stock-out">Out of Stock</span>`;
  else if (isLow) stockBadge = `<span class="badge badge--stock-low">Only ${product.stock} left</span>`;

  let progressHTML = '';
  if (options.isFlashDeal && product.stockTotal) {
    const claimedPct = Math.min(
      95,
      Math.max(15, Math.round(((product.stockTotal - product.stock) / product.stockTotal) * 100))
    );
    progressHTML = `
      <div class="stock-progress">
        <div class="stock-progress__meta">
          <span>${claimedPct}% claimed</span>
          <span>${product.stock} remaining</span>
        </div>
        <div class="stock-progress__track">
          <div class="stock-progress__fill" data-width="${claimedPct}%"></div>
        </div>
      </div>
    `;
  }

  const swatchesHTML =
    product.colors.length > 0
      ? `<div class="product-card__swatches" aria-label="Available finishes">${product.colors
          .slice(0, 4)
          .map(
            (c) =>
              `<span class="product-card__swatch-dot" data-bg="${escapeHTML(c.hex)}" title="${escapeHTML(c.name)}"></span>`
          )
          .join('')}</div>`
      : '';

  return `
    <article class="product-card" data-product-id="${product.id}">
      <div class="product-card__media">
        <div class="product-card__badges">
          ${discount > 0 ? `<span class="badge badge--discount">-${discount}%</span>` : ''}
          ${stockBadge}
        </div>
        <div class="product-card__quick-actions">
          <button type="button" class="card-action-btn ${wishlisted ? 'is-active' : ''}" data-toggle-wish="${product.id}"
                  aria-label="${wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}" title="Wishlist">
            ${icon('heart', 15, '', wishlisted ? 'currentColor' : 'none')}
          </button>
          <button type="button" class="card-action-btn ${compared ? 'is-compared' : ''}" data-toggle-compare="${product.id}"
                  aria-label="Compare product" title="Compare">
            ${icon('scale', 15)}
          </button>
          <button type="button" class="card-action-btn" data-quick-view="${product.id}"
                  aria-label="Quick view ${escapeHTML(product.name)}" title="Quick View">
            ${icon('eye', 15)}
          </button>
        </div>
        <button type="button" class="btn-block-media" data-quick-view="${product.id}" aria-label="View details for ${escapeHTML(product.name)}">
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
        <div class="product-card__meta-row">
          <span class="product-card__category">${escapeHTML(cat?.name || '')}</span>
          ${swatchesHTML}
        </div>
        <button type="button" class="product-card__title" data-quick-view="${product.id}">
          ${escapeHTML(product.name)}
        </button>
        <p class="product-card__seller">${escapeHTML(product.seller)} · ${escapeHTML(product.originCity)}</p>
        <p class="product-card__desc" title="${escapeHTML(product.description)}">${escapeHTML(product.description)}</p>
        <div class="product-card__rating">
          ${renderStars(product.rating)}
          <span>${product.rating} (${product.reviewCount})</span>
        </div>
        ${progressHTML}
        <div class="product-card__pricing">
          <span class="product-card__price">${formatETB(product.price)}</span>
          ${product.previousPrice ? `<span class="product-card__old-price">${formatETB(product.previousPrice)}</span>` : ''}
        </div>
        <div class="product-card__footer">
          <button type="button" class="btn btn--primary btn--sm btn--full" data-add-cart="${product.id}" ${isOut ? 'disabled' : ''}>
            ${icon('bag', 15)} ${isOut ? 'Unavailable' : 'Add to Bag'}
          </button>
          <button type="button" class="btn btn--outline btn--sm" data-quick-view="${product.id}">
            Details
          </button>
        </div>
      </div>
    </article>
  `;
}

/* ==========================================================================
   Product Details Modal (Quick View + Buy Now Configurator)
   ========================================================================== */
export function openProductModal(productId) {
  const product = getProductById(productId);
  const modal = document.getElementById('hc-product-modal');
  const body = document.getElementById('hc-product-modal-body');
  if (!product || !modal || !body) return;

  recordRecentlyViewed(product.id);

  const cat = getCategoryBySlug(product.category);
  const discount = getDiscountPercent(product);
  let selectedColor = product.colors[0]?.name || '';
  let selectedSize = product.sizes[0] || '';
  let quantity = 1;

  function renderModalContent() {
    const liveProduct = getProductById(product.id) || product;
    const liveCat = getCategoryBySlug(liveProduct.category);
    const liveDiscount = getDiscountPercent(liveProduct);
    const wishlisted = isWishlisted(liveProduct.id);
    const compared = isCompared(liveProduct.id);
    const isOut = liveProduct.stock <= 0;
    const canReview = hasPermission('review_product');
    const reviews = getProductReviews(liveProduct.id);
    const currentUser = getCurrentUser();
    const freeShippingNote =
      liveProduct.price * quantity >= FREE_DELIVERY_THRESHOLD
        ? 'Qualifies for Free Addis Delivery'
        : 'Add 5,000 ETB+ in bag for Free Addis Delivery';

    body.innerHTML = `
      <div class="product-modal__grid">
        <div>
          ${renderMediaFrame({
            image: liveProduct.image,
            alt: liveProduct.name,
            label: liveCat?.name || 'Marketplace Item',
            iconName: liveCat?.icon || 'package',
            imageFit: liveProduct.imageFit || 'cover',
            hint: liveProduct.seller,
          })}
        </div>

        <div class="flex-col gap-14">
          <div class="flex-row gap-8">
            <span class="badge badge--gold">${escapeHTML(liveCat?.name || '')}</span>
            ${liveDiscount > 0 ? `<span class="badge badge--discount">Save ${liveDiscount}%</span>` : ''}
            ${
              isOut
                ? `<span class="badge badge--stock-out">Out of Stock</span>`
                : `<span class="badge badge--stock-in">${liveProduct.stock} available</span>`
            }
          </div>

          <h2 class="pm-title">${escapeHTML(liveProduct.name)}</h2>

          <div class="flex-row gap-8 text-sm text-muted">
            ${renderStars(liveProduct.rating)}
            <span><strong>${liveProduct.rating}</strong> (${liveProduct.reviewCount} reviews)</span>
            <span>·</span>
            <span>Sold by <strong>${escapeHTML(liveProduct.seller)}</strong> (${escapeHTML(liveProduct.originCity)})</span>
          </div>

          <div class="flex-row gap-12">
            <span class="pm-price">${formatETB(liveProduct.price)}</span>
            ${
              liveProduct.previousPrice
                ? `<span class="pm-old-price">${formatETB(liveProduct.previousPrice)}</span>`
                : ''
            }
          </div>

          <p class="text-md text-subtle">${escapeHTML(liveProduct.description)}</p>

          ${
            liveProduct.colors.length > 0
              ? `
            <div>
              <div class="field__label">Finish / Color: <span class="pm-option-value">${escapeHTML(selectedColor)}</span></div>
              <div class="swatch-group">
                ${liveProduct.colors
                  .map(
                    (c) => `
                  <button type="button" class="swatch-btn ${selectedColor === c.name ? 'is-selected' : ''}" data-select-color="${escapeHTML(c.name)}">
                    <span class="swatch-dot" data-bg="${escapeHTML(c.hex)}"></span>
                    ${escapeHTML(c.name)}
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }

          ${
            liveProduct.sizes.length > 0
              ? `
            <div>
              <div class="field__label">Option / Size: <span class="pm-option-value">${escapeHTML(selectedSize)}</span></div>
              <div class="size-group">
                ${liveProduct.sizes
                  .map(
                    (sz) => `
                  <button type="button" class="size-btn ${selectedSize === sz ? 'is-selected' : ''}" data-select-size="${escapeHTML(sz)}">
                    ${escapeHTML(sz)}
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }

          <div class="flex-row gap-8 mt-4">
            <div class="qty-stepper" aria-label="Quantity">
              <button type="button" id="pm-qty-dec" aria-label="Decrease quantity">-</button>
              <span id="pm-qty-val">${quantity}</span>
              <button type="button" id="pm-qty-inc" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="btn btn--primary btn-flex-1" id="pm-add-cart" ${isOut ? 'disabled' : ''}>
              ${icon('bag', 16)} ${isOut ? 'Out of Stock' : 'Add to Bag'}
            </button>
            <button type="button" class="btn btn--ink" id="pm-buy-now" ${isOut ? 'disabled' : ''}>
              Buy Now
            </button>
          </div>

          <div class="flex-between">
            <div class="flex-row gap-8">
              <button type="button" class="btn btn--outline btn--sm" id="pm-toggle-wish" aria-label="Save to wishlist">
                ${icon('heart', 15, '', wishlisted ? 'currentColor' : 'none')} ${wishlisted ? 'Saved' : 'Wishlist'}
              </button>
              <button type="button" class="btn btn--ghost btn--sm" id="pm-toggle-compare">
                ${icon('scale', 15)} ${compared ? 'In Compare' : 'Compare'}
              </button>
            </div>
            <span class="flex-row gap-6 text-xs text-muted">
              ${icon('truck', 14)} ${freeShippingNote}
            </span>
          </div>

          <div class="pm-highlights">
            <div class="field__label mb-8">Product Highlights</div>
            <ul class="pm-features-list">
              ${(liveProduct.features || []).map((f) => `<li>• ${escapeHTML(f)}</li>`).join('')}
            </ul>
          </div>

          <div class="reviews-box">
            <div class="flex-between">
              <div class="field__label m-0">Customer Reviews (${reviews.length})</div>
              <span class="role-pill role-pill--${escapeHTML(currentUser.role)}">${escapeHTML(ROLE_LABELS[currentUser.role] || 'Guest')}</span>
            </div>
            ${
              canReview
                ? `
              <form id="pm-review-form" class="flex-col gap-8">
                <div class="flex-row gap-8">
                  <label for="pm-review-rating" class="text-xs text-muted">Rating:</label>
                  <select class="select select--compact" id="pm-review-rating">
                    <option value="5">5 ★ Excellent</option>
                    <option value="4">4 ★ Very Good</option>
                    <option value="3">3 ★ Good</option>
                    <option value="2">2 ★ Fair</option>
                    <option value="1">1 ★ Poor</option>
                  </select>
                </div>
                <div class="flex-row gap-8">
                  <input class="input" id="pm-review-comment" type="text" required>
                  <button type="submit" class="btn btn--primary btn--sm">Post</button>
                </div>
              </form>
            `
                : `
              <p class="text-xs text-muted">
                ${
                  currentUser.loggedIn
                    ? 'Only Customer accounts can submit product reviews.'
                    : 'Guest visitors can browse & view details. <button type="button" id="pm-signin-review" class="link-inline-primary">Sign in as a Customer</button> to write a review.'
                }
              </p>
            `
            }
            ${
              reviews.length > 0
                ? `<div class="pm-reviews-scroll">
                    ${reviews
                      .map(
                        (r) => `
                      <div class="review-item">
                        <div class="flex-between">
                          <strong>${escapeHTML(r.author)}</strong>
                          <span class="text-primary fw-700">${'★'.repeat(r.rating)}</span>
                        </div>
                        <p class="text-subtle mt-4">${escapeHTML(r.comment)}</p>
                      </div>
                    `
                      )
                      .join('')}
                  </div>`
                : `<p class="text-xs text-muted">No customer reviews added yet — be the first Customer to review!</p>`
            }
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-select-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedColor = btn.dataset.selectColor;
        renderModalContent();
      });
    });

    body.querySelectorAll('[data-select-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSize = btn.dataset.selectSize;
        renderModalContent();
      });
    });

    document.getElementById('pm-qty-dec')?.addEventListener('click', () => {
      quantity = Math.max(1, quantity - 1);
      renderModalContent();
    });

    document.getElementById('pm-qty-inc')?.addEventListener('click', () => {
      quantity = Math.min(Math.max(1, liveProduct.stock), quantity + 1);
      renderModalContent();
    });

    document.getElementById('pm-add-cart')?.addEventListener('click', () => {
      if (addToCart(liveProduct.id, { color: selectedColor, size: selectedSize, quantity })) {
        closeModal('hc-product-modal');
        openCartDrawer();
      }
    });

    document.getElementById('pm-buy-now')?.addEventListener('click', () => {
      if (addToCart(liveProduct.id, { color: selectedColor, size: selectedSize, quantity })) {
        closeModal('hc-product-modal');
        openCheckoutModal();
      }
    });

    document.getElementById('pm-toggle-wish')?.addEventListener('click', () => {
      toggleWishlist(liveProduct.id);
      renderModalContent();
    });

    document.getElementById('pm-toggle-compare')?.addEventListener('click', () => {
      toggleCompare(liveProduct.id);
      renderModalContent();
    });

    document.getElementById('pm-signin-review')?.addEventListener('click', () => {
      closeModal('hc-product-modal');
      openAccountModal({ tab: 'login', role: ROLES.CUSTOMER });
    });

    document.getElementById('pm-review-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const ratingVal = document.getElementById('pm-review-rating')?.value;
      const commentVal = document.getElementById('pm-review-comment')?.value;
      const res = submitProductReview(liveProduct.id, { rating: ratingVal, comment: commentVal });
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      showToast('Thank you! Your review has been published.', 'success');
      renderModalContent();
    });
  }

  renderModalContent();
  openModal('hc-product-modal');
}

/* ==========================================================================
   User Account & Role-Based Access Modal (Guest, Customer, Seller, Admin)
   ========================================================================== */
function openAccountModal(options = {}) {
  const body = document.getElementById('hc-account-body');
  if (!body) return;

  let activeTab = options.tab || 'login';
  let registerRole = options.role === ROLES.SELLER ? ROLES.SELLER : ROLES.CUSTOMER;
  const sellerOnly = Boolean(options.sellerOnly);
  let formErrors = {};

  function renderAccount() {
    const user = getCurrentUser();

    if (user.loggedIn) {
      const roleLabel = ROLE_LABELS[user.role] || 'Customer';
      let rolePanelHTML = '';

      if (user.role === ROLES.CUSTOMER) {
        const orders = getCustomerOrders(user);
        const wishCount = getWishlist().length;
        rolePanelHTML = `
          <div class="role-banner role-banner--customer">
            <strong>Customer Access:</strong> Browse &amp; search products, add to cart, place orders, pay, and review products.
          </div>
          <div class="acc-stats-grid">
            <div class="acc-stat-box">
              <div class="text-xs text-muted">My Orders</div>
              <strong class="acc-stat-val">${orders.length}</strong>
            </div>
            <div class="acc-stat-box">
              <div class="text-xs text-muted">Saved Wishlist</div>
              <strong class="acc-stat-val">${wishCount}</strong>
            </div>
          </div>
          <h3 class="text-md fw-600 mb-8">My Order History</h3>
          <div class="acc-orders-scroll">
            ${
              orders.length === 0
                ? `<p class="text-sm text-muted">No orders placed yet. Add items to your bag and check out!</p>`
                : orders
                    .map(
                      (ord) => `
              <div class="acc-order-card">
                <div class="flex-between fw-600">
                  <span>${escapeHTML(ord.orderId)}</span>
                  <span class="text-primary">${formatETB(ord.total)}</span>
                </div>
                <div class="text-muted mt-4">
                  ${escapeHTML(ord.date)} · ${escapeHTML(ord.status)} · ${escapeHTML(ord.paymentMethod)}
                </div>
                ${
                  Array.isArray(ord.items) && ord.items.length > 0
                    ? `<div class="mt-4 text-xs text-subtle">
                        ${ord.items.map((it) => `${escapeHTML(it.name)} × ${it.quantity}`).join(', ')}
                      </div>`
                    : ''
                }
              </div>
            `
                    )
                    .join('')
            }
          </div>
        `;
      } else if (user.role === ROLES.SELLER) {
        const store = getSellerStore(user);
        const myProducts = getSellerProducts(user);
        const myOrders = getSellerOrders(user);
        rolePanelHTML = `
          <div class="role-banner role-banner--seller">
            <strong>Seller Access:</strong> Manage store, upload products &amp; images, set prices &amp; stock, and process customer orders.
          </div>
          <div class="acc-stats-grid">
            <div class="acc-stat-box">
              <div class="text-xs text-muted">Store Status</div>
              <strong class="acc-stat-val">${escapeHTML(store?.status || 'Not Created')}</strong>
            </div>
            <div class="acc-stat-box">
              <div class="text-xs text-muted">Products / Orders</div>
              <strong class="acc-stat-val">${myProducts.length} / ${myOrders.length}</strong>
            </div>
          </div>
          <button type="button" class="btn btn--primary btn--full" id="hc-acc-open-seller">Open Seller Studio</button>
        `;
      } else if (user.role === ROLES.ADMIN) {
        const report = getPlatformReport();
        const stores = getAllStores();
        const pendingCount =
          stores.filter((s) => s.status === 'pending').length + (report?.pendingProducts || 0);
        rolePanelHTML = `
          <div class="role-banner role-banner--admin">
            <strong>Administrator Access:</strong> Approve/reject sellers &amp; products, manage users, monitor transactions, categories &amp; reports.
          </div>
          <div class="acc-stats-grid">
            <div class="acc-stat-box">
              <div class="text-xs text-muted">Pending Approvals</div>
              <strong class="acc-stat-val">${pendingCount}</strong>
            </div>
            <div class="acc-stat-box">
              <div class="text-xs text-muted">Total Revenue</div>
              <strong class="acc-stat-val">${formatETB(report?.totalRevenue || 0)}</strong>
            </div>
          </div>
          <button type="button" class="btn btn--primary btn--full" id="hc-acc-open-admin">Open Admin Console</button>
        `;
      }

      body.innerHTML = `
        <div>
          <div class="acc-header-row">
            <div>
              <span class="role-pill role-pill--${escapeHTML(user.role)}">${escapeHTML(roleLabel)}</span>
              <h2 class="portal-title mt-6">${escapeHTML(user.name)}</h2>
              <p class="text-sm text-muted">${escapeHTML(user.email)}</p>
            </div>
            <button type="button" class="btn btn--outline btn--sm" id="hc-demo-logout">Log Out</button>
          </div>
          ${rolePanelHTML}
        </div>
      `;

      document.getElementById('hc-acc-open-seller')?.addEventListener('click', () => {
        closeModal('hc-account-modal');
        openSellerPortal();
      });

      document.getElementById('hc-acc-open-admin')?.addEventListener('click', () => {
        closeModal('hc-account-modal');
        openAdminPortal();
      });

      document.getElementById('hc-demo-logout')?.addEventListener('click', () => {
        logoutUser();
        showToast('Signed out — browsing as Guest Visitor.', 'success');
        renderAccount();
      });
      return;
    }

    body.innerHTML = `
      <div>
        ${
          sellerOnly
            ? `<h2 class="portal-title mb-12">Register as Seller</h2>`
            : `
          <div class="tabs">
            <button type="button" class="tab-btn ${activeTab === 'login' ? 'is-active' : ''}" data-auth-tab="login">Sign In</button>
            <button type="button" class="tab-btn ${activeTab === 'register' ? 'is-active' : ''}" data-auth-tab="register">Register</button>
          </div>
        `
        }

        <form id="hc-auth-form" novalidate class="flex-col">
          ${
            activeTab === 'register'
              ? `
            ${
              sellerOnly
                ? ''
                : `
              <div class="field">
                <label class="field__label" for="auth-role">Register As</label>
                <select class="select" id="auth-role">
                  <option value="customer" ${registerRole === 'customer' ? 'selected' : ''}>Customer (Buyer)</option>
                  <option value="seller" ${registerRole === 'seller' ? 'selected' : ''}>Seller (Vendor)</option>
                </select>
              </div>
            `
            }
            <div class="field">
              <label class="field__label" for="auth-name">Full Name</label>
              <input class="input ${formErrors.name ? 'is-error' : ''}" id="auth-name" type="text">
              <span class="field__error">${escapeHTML(formErrors.name || '')}</span>
            </div>
            ${
              registerRole === 'seller'
                ? `
              <div class="portal-grid-2">
                <div class="field">
                  <label class="field__label" for="auth-store">Store Name</label>
                  <input class="input ${formErrors.storeName ? 'is-error' : ''}" id="auth-store" type="text">
                  <span class="field__error">${escapeHTML(formErrors.storeName || '')}</span>
                </div>
                <div class="field">
                  <label class="field__label" for="auth-city">City</label>
                  <input class="input" id="auth-city" type="text" value="Addis Ababa">
                </div>
              </div>
            `
                : ''
            }
            <div class="field">
              <label class="field__label" for="auth-phone">Phone (Optional)</label>
              <input class="input" id="auth-phone" type="tel">
            </div>
          `
              : ''
          }
          <div class="field">
            <label class="field__label" for="auth-email">Email Address</label>
            <input class="input ${formErrors.email ? 'is-error' : ''}" id="auth-email" type="email">
            <span class="field__error">${escapeHTML(formErrors.email || '')}</span>
          </div>
          <div class="field">
            <label class="field__label" for="auth-pass">Password</label>
            <div class="password-wrap">
              <input class="input ${formErrors.password ? 'is-error' : ''}" id="auth-pass" type="password">
              <button type="button" class="password-toggle" id="auth-pass-toggle" aria-label="Show password">
                ${icon('eye', 16)}
              </button>
            </div>
            <span class="field__error">${escapeHTML(formErrors.password || '')}</span>
          </div>
          <button type="submit" class="btn btn--primary btn--full mt-4">
            ${activeTab === 'login' ? 'Sign In' : `Register as ${registerRole === 'seller' ? 'Seller' : 'Customer'}`}
          </button>
        </form>
      </div>
    `;

    body.querySelectorAll('[data-auth-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeTab = tab.dataset.authTab;
        formErrors = {};
        renderAccount();
      });
    });

    document.getElementById('auth-role')?.addEventListener('change', (e) => {
      registerRole = e.target.value === ROLES.SELLER ? ROLES.SELLER : ROLES.CUSTOMER;
      renderAccount();
    });

    const passInput = document.getElementById('auth-pass');
    const passToggle = document.getElementById('auth-pass-toggle');
    passToggle?.addEventListener('click', () => {
      const hidden = passInput.type === 'password';
      passInput.type = hidden ? 'text' : 'password';
      passToggle.innerHTML = icon(hidden ? 'eyeOff' : 'eye', 16);
      passToggle.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
    });

    document.getElementById('hc-auth-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      formErrors = {};

      const email = document.getElementById('auth-email').value.trim();
      const password = passInput.value;

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        formErrors.email = 'Please enter a valid email address.';
      }
      if (password.length < 6) {
        formErrors.password = 'Password must be at least 6 characters.';
      }

      if (activeTab === 'register') {
        const name = document.getElementById('auth-name')?.value.trim() || '';
        const phone = document.getElementById('auth-phone')?.value.trim() || '';
        const storeName = document.getElementById('auth-store')?.value.trim() || '';
        const originCity = document.getElementById('auth-city')?.value.trim() || 'Addis Ababa';

        if (name.length < 3) {
          formErrors.name = 'Please enter your full name.';
        }
        if (registerRole === ROLES.SELLER && storeName.length < 3) {
          formErrors.storeName = 'Please enter your store name.';
        }
        if (Object.keys(formErrors).length > 0) {
          renderAccount();
          return;
        }
        const res = registerUser({
          name,
          email,
          phone,
          password,
          role: registerRole,
          storeName,
          originCity,
        });
        if (!res.ok) {
          formErrors.email = res.error;
          renderAccount();
          return;
        }
        showToast(
          registerRole === ROLES.SELLER
            ? `Seller account created! Store "${storeName}" is pending Admin approval.`
            : `Welcome, ${name}! Customer account created.`,
          'success'
        );
        renderAccount();
        return;
      }

      if (Object.keys(formErrors).length > 0) {
        renderAccount();
        return;
      }

      const res = loginUser(email, password);
      if (!res.ok) {
        formErrors.password = res.error;
        renderAccount();
        return;
      }
      showToast(`Signed in as ${res.user.name} (${ROLE_LABELS[res.user.role]}).`, 'success');
      renderAccount();
    });
  }

  renderAccount();
  openModal('hc-account-modal');
}

/* ==========================================================================
   Modal & Overlay Helpers
   ========================================================================== */
function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
}

function closeAllOverlays() {
  document.querySelectorAll('.modal.is-open').forEach((m) => closeModal(m.id));
  document.getElementById('hc-cart-drawer')?.classList.remove('is-open');
  document.getElementById('hc-mobile-nav')?.classList.remove('is-open');
  document.getElementById('hc-search-overlay')?.classList.remove('is-open');
  closeAccountDropdown();
}

function closeAccountDropdown() {
  const dd = document.getElementById('hc-account-dropdown');
  const btn = document.getElementById('hc-account-open');
  if (dd) {
    dd.classList.remove('is-open');
    dd.setAttribute('aria-hidden', 'true');
  }
  if (btn) {
    btn.setAttribute('aria-expanded', 'false');
  }
}

function renderAccountDropdown() {
  const dd = document.getElementById('hc-account-dropdown');
  if (!dd) return;
  const user = getCurrentUser();
  const wishlistUrl = resolvePageUrl('pages/wishlist.html');

  if (!user.loggedIn) {
    dd.innerHTML = `
      <button type="button" class="account-dropdown__signin" data-dd-action="signin">Sign in</button>
      <button type="button" class="account-dropdown__register" data-dd-action="register">Register</button>
      <div class="account-dropdown__divider"></div>
      <button type="button" class="account-dropdown__item" data-dd-action="orders">
        ${icon('package', 16)} <span>My Orders</span>
      </button>
      <a href="${wishlistUrl}" class="account-dropdown__item" data-dd-close>
        ${icon('heart', 16)} <span>Wish List</span>
      </a>
      <button type="button" class="account-dropdown__item" data-dd-action="bag">
        ${icon('bag', 16)} <span>Shopping Bag</span>
      </button>
    `;
    return;
  }

  const roleLabel = ROLE_LABELS[user.role] || 'Customer';
  let roleLinks = '';
  if (user.role === ROLES.CUSTOMER) {
    roleLinks = `
      <button type="button" class="account-dropdown__item" data-dd-action="account">
        ${icon('package', 16)} <span>My Orders</span>
      </button>
      <a href="${wishlistUrl}" class="account-dropdown__item" data-dd-close>
        ${icon('heart', 16)} <span>Wish List</span>
      </a>
      <button type="button" class="account-dropdown__item" data-dd-action="bag">
        ${icon('bag', 16)} <span>Shopping Bag</span>
      </button>
    `;
  } else if (user.role === ROLES.SELLER) {
    roleLinks = `
      <button type="button" class="account-dropdown__item" data-dd-action="seller-store">
        ${icon('home', 16)} <span>My Store</span>
      </button>
      <button type="button" class="account-dropdown__item" data-dd-action="seller-products">
        ${icon('package', 16)} <span>Products &amp; Upload</span>
      </button>
      <button type="button" class="account-dropdown__item" data-dd-action="seller-orders">
        ${icon('truck', 16)} <span>Customer Orders</span>
      </button>
    `;
  } else if (user.role === ROLES.ADMIN) {
    roleLinks = `
      <button type="button" class="account-dropdown__item" data-dd-action="admin-approvals">
        ${icon('shield', 16)} <span>Seller &amp; Product Approvals</span>
      </button>
      <button type="button" class="account-dropdown__item" data-dd-action="admin-transactions">
        ${icon('sliders', 16)} <span>Transactions &amp; Users</span>
      </button>
      <button type="button" class="account-dropdown__item" data-dd-action="admin-reports">
        ${icon('sparkles', 16)} <span>Categories &amp; Reports</span>
      </button>
    `;
  }

  dd.innerHTML = `
    <div class="account-dropdown__user">
      <div>
        <span class="role-pill role-pill--${escapeHTML(user.role)}">${escapeHTML(roleLabel)}</span>
        <div class="account-dropdown__user-name">${escapeHTML(user.name)}</div>
        <div class="account-dropdown__user-email">${escapeHTML(user.email)}</div>
      </div>
      <button type="button" class="btn btn--outline btn--sm" data-dd-action="logout">Sign out</button>
    </div>
    <div class="account-dropdown__divider"></div>
    ${roleLinks}
    <div class="account-dropdown__divider"></div>
    <button type="button" class="account-dropdown__item account-dropdown__item--muted" data-dd-action="account">
      ${icon('user', 16)} <span>My Account</span>
    </button>
  `;
}

function toggleAccountDropdown() {
  const dd = document.getElementById('hc-account-dropdown');
  const btn = document.getElementById('hc-account-open');
  if (!dd || !btn) return;
  const willOpen = !dd.classList.contains('is-open');
  if (willOpen) {
    renderAccountDropdown();
    dd.classList.add('is-open');
    dd.setAttribute('aria-hidden', 'false');
    btn.setAttribute('aria-expanded', 'true');
  } else {
    closeAccountDropdown();
  }
}

/* ==========================================================================
   Hero Interactive Showcase (iPhone Configurator Style)
   ========================================================================== */
function initHeroShowcase() {
  const stage = document.getElementById('hc-hero-stage');
  const slidesEl = document.getElementById('hc-hero-slides');
  const dotsEl = document.getElementById('hc-hero-dots');
  const cards = document.querySelectorAll('[data-hero-product]');
  if (!stage || !slidesEl) return;

  const slideProductIds = [
    'hc-001',
    'hc-006',
    'hc-004',
    'hc-010',
    'hc-023',
    'hc-029',
    'hc-044',
    'hc-046',
    'hc-048',
    'hc-056',
  ];
  const heroProducts = slideProductIds.map((id) => getProductById(id)).filter(Boolean);
  if (heroProducts.length === 0) return;

  let currentIndex = 0;
  let activeProductId = heroProducts[0].id;
  let autoTimer = null;

  slidesEl.innerHTML = heroProducts
    .map(
      (p, idx) => `
      <div class="hero-showcase__slide ${idx === 0 ? 'is-active' : ''}" data-slide-index="${idx}">
        <img src="${escapeHTML(resolvePageUrl(p.image))}" alt="${escapeHTML(p.name)}" decoding="async">
      </div>
    `
    )
    .join('');

  if (dotsEl) {
    dotsEl.innerHTML = heroProducts
      .map(
        (p, idx) => `
        <button type="button" class="hero-showcase__dot ${idx === 0 ? 'is-active' : ''}" data-slide-dot="${idx}" aria-label="Show ${escapeHTML(p.name)}"></button>
      `
      )
      .join('');
  }

  const slideEls = slidesEl.querySelectorAll('.hero-showcase__slide');
  const dotEls = dotsEl ? dotsEl.querySelectorAll('.hero-showcase__dot') : [];
  const tagEl = document.getElementById('hc-hero-tag');
  const counterEl = document.getElementById('hc-hero-counter');
  const priceEl = document.getElementById('hc-hero-price');
  const titleEl = document.getElementById('hc-hero-title');
  const descEl = document.getElementById('hc-hero-desc');
  const swatchesEl = document.getElementById('hc-hero-swatches');

  function showSlide(index) {
    currentIndex = (index + heroProducts.length) % heroProducts.length;
    const product = heroProducts[currentIndex];
    if (!product) return;
    activeProductId = product.id;

    slideEls.forEach((el, idx) => el.classList.toggle('is-active', idx === currentIndex));
    dotEls.forEach((dot, idx) => dot.classList.toggle('is-active', idx === currentIndex));

    const cat = getCategoryBySlug(product.category);
    if (tagEl) tagEl.textContent = `${cat?.name || 'Featured'} · ${product.originCity}`;
    if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${heroProducts.length}`;
    if (priceEl) priceEl.textContent = formatETB(product.price);
    if (titleEl) titleEl.textContent = product.name;
    if (descEl) descEl.textContent = product.description;
    if (swatchesEl) {
      swatchesEl.innerHTML = product.colors
        .map(
          (c) =>
            `<span class="hero-showcase__swatch" data-bg="${escapeHTML(c.hex)}" title="${escapeHTML(c.name)}"></span>`
        )
        .join('');
    }

    cards.forEach((btn) => {
      const selected = btn.dataset.heroProduct === product.id;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-selected', String(selected));
    });
  }

  function startAutoPlay() {
    stopAutoPlay();
    autoTimer = window.setInterval(() => showSlide(currentIndex + 1), 2400);
  }

  function stopAutoPlay() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  cards.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = heroProducts.findIndex((p) => p.id === btn.dataset.heroProduct);
      if (idx !== -1) {
        showSlide(idx);
        startAutoPlay();
      }
    });
  });

  dotEls.forEach((dot) => {
    dot.addEventListener('click', () => {
      showSlide(Number(dot.dataset.slideDot) || 0);
      startAutoPlay();
    });
  });

  document.getElementById('hc-hero-quick-view')?.addEventListener('click', () => {
    openProductModal(activeProductId);
  });

  document.getElementById('hc-hero-add-cart')?.addEventListener('click', () => {
    if (addToCart(activeProductId)) {
      openCartDrawer();
    }
  });

  showSlide(0);
  startAutoPlay();
}

/* ==========================================================================
   Homepage Sections & Countdown Timer
   ========================================================================== */
function renderHomeSections() {
  const categoriesGrid = document.getElementById('hc-categories-grid');
  if (categoriesGrid) {
    const counts = getCategoryCounts();
    const shopUrl = resolvePageUrl('pages/shop.html');
    categoriesGrid.innerHTML = getCategories()
      .map(
        (cat) => `
      <a href="${shopUrl}?category=${cat.slug}" class="category-card">
        ${renderMediaFrame({
          image: cat.image,
          alt: cat.name,
          label: cat.name,
          iconName: cat.icon,
          frameClass: 'media-frame--landscape',
          imageFit: cat.imageFit || 'cover',
          hint: `${counts[cat.slug] || 0} curated items`,
        })}
        <div class="category-card__body">
          <div>
            <h3 class="category-card__title">${escapeHTML(cat.name)}</h3>
            <p class="category-card__count">${counts[cat.slug] || 0} products</p>
          </div>
          <span class="category-card__arrow">${icon('arrowRight', 15)}</span>
        </div>
      </a>
    `
      )
      .join('');
  }

  const approvedProducts = getApprovedProducts();

  const featuredGrid = document.getElementById('hc-featured-grid');
  if (featuredGrid) {
    const featured = approvedProducts.filter((p) => p.isFeatured);
    featuredGrid.innerHTML = featured.map((p) => renderProductCard(p)).join('');
  }

  const flashGrid = document.getElementById('hc-flash-grid');
  if (flashGrid) {
    const flashDeals = approvedProducts.filter((p) => p.isFlashDeal);
    flashGrid.innerHTML = flashDeals
      .map((p) => renderProductCard(p, { isFlashDeal: true }))
      .join('');
  }
}

function initHomePage() {
  renderHomeSections();
  initHeroShowcase();
  initFlashCountdown();
}

function initFlashCountdown() {
  const hoursEl = document.getElementById('hc-cd-hours');
  const minsEl = document.getElementById('hc-cd-mins');
  const secsEl = document.getElementById('hc-cd-secs');
  if (!hoursEl || !minsEl || !secsEl) return;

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

    const hrs = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    hoursEl.textContent = String(hrs).padStart(2, '0');
    minsEl.textContent = String(mins).padStart(2, '0');
    secsEl.textContent = String(secs).padStart(2, '0');
  }

  tick();
  setInterval(tick, 1000);
}

/* ==========================================================================
   Scroll Reveal Observer
   ========================================================================== */
function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal-on-scroll');
  if (targets.length === 0) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
  );

  targets.forEach((el) => observer.observe(el));
}

/* ==========================================================================
   Recently Viewed Section
   ========================================================================== */
export function renderRecentlyViewedSection() {
  const section = document.getElementById('hc-recent-section');
  const grid = document.getElementById('hc-recent-grid');
  if (!section || !grid) return;

  const items = getRecentlyViewedProducts().slice(0, 4);
  if (items.length === 0) {
    section.classList.add('is-hidden');
    return;
  }

  section.classList.remove('is-hidden');
  grid.innerHTML = items.map((p) => renderProductCard(p)).join('');
}

/* ==========================================================================
   Contact Page Form & FAQ Accordion
   ========================================================================== */
function initContactPage() {
  const form = document.getElementById('hc-contact-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('ct-name').value.trim();
      const email = document.getElementById('ct-email').value.trim();
      const subject = document.getElementById('ct-subject').value.trim();
      const message = document.getElementById('ct-message').value.trim();
      const feedback = document.getElementById('hc-contact-feedback');

      let valid = true;
      document.getElementById('ct-name-err').textContent =
        name.length < 2 ? ((valid = false), 'Enter your name.') : '';
      document.getElementById('ct-email-err').textContent = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email
      )
        ? ((valid = false), 'Enter a valid email address.')
        : '';
      document.getElementById('ct-subject-err').textContent =
        subject.length < 3 ? ((valid = false), 'Enter a brief subject.') : '';
      document.getElementById('ct-message-err').textContent =
        message.length < 10 ? ((valid = false), 'Message must be at least 10 characters.') : '';

      if (!valid) return;

      form.reset();
      if (feedback) {
        feedback.textContent = `Thank you, ${name}. Your demo inquiry has been recorded by HabeshaCart Support.`;
        feedback.style.color = 'var(--color-success)';
      }
      showToast('Message sent to HabeshaCart Support (Demo).', 'success');
    });
  }

  document.querySelectorAll('.accordion-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.accordion-item');
      const expanded = item.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(expanded));
    });
  });
}

/* ==========================================================================
   Global Event Delegation & Interactions
   ========================================================================== */
function bindGlobalInteractions() {
  const header = document.getElementById('hc-site-header');
  const backTop = document.getElementById('hc-back-to-top');

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      header?.classList.toggle('is-scrolled', y > 10);
      backTop?.classList.toggle('is-visible', y > 400);
    },
    { passive: true }
  );

  backTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Theme Toggle buttons
  document.querySelectorAll('[data-theme-toggle], [data-theme-toggle-text]').forEach((btn) => {
    btn.addEventListener('click', toggleTheme);
  });

  // Mobile Menu
  const mobileNav = document.getElementById('hc-mobile-nav');
  document.getElementById('hc-mobile-menu-open')?.addEventListener('click', () => {
    mobileNav?.classList.add('is-open');
    mobileNav?.setAttribute('aria-hidden', 'false');
  });

  document.querySelectorAll('[data-close-mobile-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      mobileNav?.classList.remove('is-open');
      mobileNav?.setAttribute('aria-hidden', 'true');
    });
  });

  document.getElementById('hc-mobile-account-btn')?.addEventListener('click', () => {
    mobileNav?.classList.remove('is-open');
    openAccountModal();
  });

  // Search Overlay & Live Matching
  const searchOverlay = document.getElementById('hc-search-overlay');
  const searchToggle = document.getElementById('hc-search-toggle');
  const searchClose = document.getElementById('hc-search-close');
  const searchInput = document.getElementById('hc-global-search-input');
  const searchResults = document.getElementById('hc-global-search-results');
  const searchForm = document.getElementById('hc-global-search-form');

  function openSearchOverlay() {
    searchOverlay?.classList.add('is-open');
    searchToggle?.setAttribute('aria-expanded', 'true');
    searchOverlay?.setAttribute('aria-hidden', 'false');
    setTimeout(() => searchInput?.focus(), 60);
  }

  searchToggle?.addEventListener('click', () => {
    const isOpen = searchOverlay?.classList.toggle('is-open');
    searchToggle.setAttribute('aria-expanded', String(Boolean(isOpen)));
    searchOverlay?.setAttribute('aria-hidden', String(!isOpen));
    if (isOpen) {
      setTimeout(() => searchInput?.focus(), 60);
    }
  });

  searchClose?.addEventListener('click', () => {
    searchOverlay?.classList.remove('is-open');
    searchToggle?.setAttribute('aria-expanded', 'false');
    searchOverlay?.setAttribute('aria-hidden', 'true');
  });

  // Mobile Tab Bar Actions
  document.getElementById('hc-tab-search')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    openSearchOverlay();
  });

  document.getElementById('hc-tab-bag')?.addEventListener('click', openCartDrawer);

  searchInput?.addEventListener(
    'input',
    debounce((e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!searchResults) return;
      if (q.length < 2) {
        searchResults.innerHTML = '';
        return;
      }

      const matches = getApprovedProducts()
        .filter((p) =>
          `${p.name} ${p.seller} ${p.originCity} ${p.category}`.toLowerCase().includes(q)
        )
        .slice(0, 6);

      if (matches.length === 0) {
        searchResults.innerHTML = `<p class="text-sm text-muted mt-6 mb-6">No products found for "${escapeHTML(q)}". Try "Kemis", "Coffee", or "Leather".</p>`;
        return;
      }

      searchResults.innerHTML = matches
        .map((p) => {
          const cat = getCategoryBySlug(p.category);
          return `
          <button type="button" class="search-result-item" data-search-pick="${p.id}">
            <div class="search-result-item__thumb">
              ${renderMediaFrame({
                image: p.image,
                alt: p.name,
                label: '',
                iconName: cat?.icon || 'package',
                frameClass: 'media-frame--square',
                hint: '',
              })}
            </div>
            <div class="search-result-item__meta">
              <div class="search-result-item__title">${escapeHTML(p.name)}</div>
              <div class="search-result-item__sub">${formatETB(p.price)} · ${escapeHTML(p.originCity)}</div>
            </div>
          </button>
        `;
        })
        .join('');
    }, 150)
  );

  searchResults?.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-search-pick]');
    if (!pick) return;
    searchOverlay?.classList.remove('is-open');
    openProductModal(pick.dataset.searchPick);
  });

  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = searchInput?.value.trim() || '';
    const shopUrl = resolvePageUrl('pages/shop.html');
    window.location.href = q ? `${shopUrl}?search=${encodeURIComponent(q)}` : shopUrl;
  });

  // Cart, Account & Role Workspace Triggers
  document.getElementById('hc-cart-open')?.addEventListener('click', openCartDrawer);
  document.getElementById('hc-account-open')?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleAccountDropdown();
  });

  document.getElementById('hc-account-dropdown')?.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-dd-action]');
    const closeLink = e.target.closest('[data-dd-close]');
    if (closeLink) {
      closeAccountDropdown();
      return;
    }
    if (!actionBtn) return;
    const action = actionBtn.dataset.ddAction;
    closeAccountDropdown();

    if (action === 'signin') openAccountModal({ tab: 'login' });
    else if (action === 'register') openAccountModal({ tab: 'register', role: ROLES.CUSTOMER });
    else if (action === 'orders') openAccountModal({ tab: 'login', role: ROLES.CUSTOMER });
    else if (action === 'bag') openCartDrawer();
    else if (action === 'account') openAccountModal();
    else if (action === 'seller-store') openSellerPortal('store');
    else if (action === 'seller-products') openSellerPortal('products');
    else if (action === 'seller-orders') openSellerPortal('orders');
    else if (action === 'admin-approvals') openAdminPortal('approvals');
    else if (action === 'admin-transactions') openAdminPortal('transactions');
    else if (action === 'admin-reports') openAdminPortal('reports');
    else if (action === 'logout') {
      logoutUser();
      showToast('Signed out.', 'success');
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#hc-account-menu-wrap')) {
      closeAccountDropdown();
    }
  });

  function openActivePortal() {
    const user = getCurrentUser();
    if (user.role === ROLES.SELLER) openSellerPortal();
    else if (user.role === ROLES.ADMIN) openAdminPortal();
    else openAccountModal();
  }

  document.getElementById('hc-portal-btn')?.addEventListener('click', openActivePortal);
  document.getElementById('hc-mobile-portal-btn')?.addEventListener('click', () => {
    document.getElementById('hc-mobile-nav')?.classList.remove('is-open');
    openActivePortal();
  });

  window.addEventListener('hc:open-auth', (e) => {
    openAccountModal(e.detail || {});
  });

  window.addEventListener('hc:open-product', (e) => {
    if (e.detail?.productId) {
      openProductModal(e.detail.productId);
    }
  });

  // Comparison Triggers
  document.getElementById('hc-compare-open-header')?.addEventListener('click', () => {
    renderCompareModalBody();
    openModal('hc-compare-modal');
  });

  document.getElementById('hc-open-compare-modal')?.addEventListener('click', () => {
    renderCompareModalBody();
    openModal('hc-compare-modal');
  });

  document.getElementById('hc-clear-compare-tray')?.addEventListener('click', () => {
    clearCompare();
    showToast('Comparison list cleared.', 'success');
  });

  document.getElementById('hc-compare-modal')?.addEventListener('click', (e) => {
    const rem = e.target.closest('[data-compare-remove]');
    if (rem) {
      removeFromCompare(rem.dataset.compareRemove);
      renderCompareModalBody();
      return;
    }
    const add = e.target.closest('[data-compare-add-cart]');
    if (add) {
      addToCart(add.dataset.compareAddCart);
      return;
    }
    if (e.target.closest('#hc-clear-compare-modal')) {
      clearCompare();
      renderCompareModalBody();
    }
  });

  // Close Modals on Backdrop or Close Button
  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => closeModal(el.dataset.closeModal));
  });

  // Global Escape Key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllOverlays();
    }
  });

  // Product Card Delegation across the entire document
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-cart]');
    if (addBtn) {
      addToCart(addBtn.dataset.addCart);
      return;
    }

    const wishBtn = e.target.closest('[data-toggle-wish]');
    if (wishBtn) {
      const active = toggleWishlist(wishBtn.dataset.toggleWish);
      wishBtn.classList.toggle('is-active', active);
      wishBtn.innerHTML = icon('heart', 15, '', active ? 'currentColor' : 'none');
      return;
    }

    const cmpBtn = e.target.closest('[data-toggle-compare]');
    if (cmpBtn) {
      const active = toggleCompare(cmpBtn.dataset.toggleCompare);
      cmpBtn.classList.toggle('is-compared', active);
      return;
    }

    const qvBtn = e.target.closest('[data-quick-view]');
    if (qvBtn) {
      openProductModal(qvBtn.dataset.quickView);
    }
  });

  // Newsletter Validation
  const newsletterForm = document.getElementById('hc-newsletter-form');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailInput = document.getElementById('hc-newsletter-email');
    const msgEl = document.getElementById('hc-newsletter-msg');
    const val = emailInput.value.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      msgEl.textContent = 'Please enter a valid email address.';
      msgEl.style.color = '#FF8A80';
      return;
    }

    const list = readStorage(STORAGE_KEYS.NEWSLETTER, []);
    if (!list.includes(val)) {
      writeStorage(STORAGE_KEYS.NEWSLETTER, [...list, val]);
    }
    emailInput.value = '';
    msgEl.textContent = 'Subscribed! Welcome to HabeshaCart updates.';
    msgEl.style.color = '#7AE7B0';
    showToast('Subscribed to HabeshaCart newsletter!', 'success');
  });

  // Footer social buttons
  document.querySelectorAll('[data-social]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showToast(`Follow us on ${btn.dataset.social}`, 'success', 2600);
    });
  });

  // Sync live state updates across cards & badges
  window.addEventListener('hc:wishlist-updated', () => {
    updateWishlistBadges();
    document.querySelectorAll('[data-toggle-wish]').forEach((btn) => {
      const active = isWishlisted(btn.dataset.toggleWish);
      btn.classList.toggle('is-active', active);
      btn.innerHTML = icon('heart', 15, '', active ? 'currentColor' : 'none');
    });
  });

  window.addEventListener('hc:compare-updated', () => {
    renderCompareTray();
    document.querySelectorAll('[data-toggle-compare]').forEach((btn) => {
      btn.classList.toggle('is-compared', isCompared(btn.dataset.toggleCompare));
    });
  });

  window.addEventListener('hc:recent-updated', () => {
    renderRecentlyViewedSection();
  });

  window.addEventListener('hc:auth-updated', () => {
    syncRoleHeaderUI();
  });

  window.addEventListener('hc:catalog-updated', () => {
    if (getActivePageKey() === 'home') {
      renderHomeSections();
    }
    renderRecentlyViewedSection();
  });

  document.getElementById('hc-clear-recent')?.addEventListener('click', () => {
    clearRecentlyViewed();
    showToast('Recently viewed history cleared.', 'success');
  });

  // External image error fallback (replaces inline onerror attribute)
  document.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (img instanceof HTMLImageElement && img.matches('.media-frame img[data-media-img]')) {
        img.classList.add('is-hidden');
        img.nextElementSibling?.classList.remove('is-hidden');
      }
    },
    true
  );

  // Hydrate dynamic data-bg and data-width attributes without inline style attributes
  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => applyDynamicVisuals(document));
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

function syncRoleHeaderUI() {
  const user = getCurrentUser();
  const accBtn = document.getElementById('hc-account-open');
  const portalBtn = document.getElementById('hc-portal-btn');
  const mobilePortalBtn = document.getElementById('hc-mobile-portal-btn');
  const mobileAccBtn = document.getElementById('hc-mobile-account-btn');

  if (accBtn) {
    accBtn.classList.toggle('is-active', Boolean(user.loggedIn));
    accBtn.setAttribute(
      'title',
      user.loggedIn ? `${user.name} (${ROLE_LABELS[user.role]})` : 'Sign in / Register'
    );
  }

  renderAccountDropdown();

  if (portalBtn) {
    if (user.role === ROLES.SELLER) {
      portalBtn.classList.remove('is-hidden');
      portalBtn.textContent = 'Seller Studio';
    } else if (user.role === ROLES.ADMIN) {
      portalBtn.classList.remove('is-hidden');
      portalBtn.textContent = 'Admin Console';
    } else {
      portalBtn.classList.add('is-hidden');
    }
  }

  if (mobilePortalBtn) {
    if (user.role === ROLES.SELLER) {
      mobilePortalBtn.classList.remove('is-hidden');
      mobilePortalBtn.textContent = 'Open Seller Studio';
    } else if (user.role === ROLES.ADMIN) {
      mobilePortalBtn.classList.remove('is-hidden');
      mobilePortalBtn.textContent = 'Open Admin Console';
    } else {
      mobilePortalBtn.classList.add('is-hidden');
    }
  }

  if (mobileAccBtn) {
    mobileAccBtn.textContent = user.loggedIn
      ? `${user.name} (${ROLE_LABELS[user.role]})`
      : 'Sign in / Register';
  }
}

/* ==========================================================================
   Bootstrap Application
   ========================================================================== */
function bootstrap() {
  injectShell();
  syncRoleHeaderUI();
  applySavedTheme();
  bindGlobalInteractions();

  initCartDrawerEvents(() => openCheckoutModal());
  updateWishlistBadges();
  renderCompareTray();

  const page = getActivePageKey();
  if (page === 'home') {
    initHomePage();
  } else if (page === 'shop') {
    initShopPage((p) => renderProductCard(p));
  } else if (page === 'wishlist') {
    renderWishlistPage(openProductModal);
    document.getElementById('hc-move-all-cart')?.addEventListener('click', () => {
      const ids = getWishlist();
      let moved = 0;
      ids.forEach((id) => {
        if (addToCart(id)) moved += 1;
      });
      if (moved > 0) {
        writeStorage(STORAGE_KEYS.WISHLIST, []);
        window.dispatchEvent(new CustomEvent('hc:wishlist-updated'));
        renderWishlistPage(openProductModal);
        openCartDrawer();
      }
    });
  } else if (page === 'contact') {
    initContactPage();
  }

  renderRecentlyViewedSection();
  renderCartDrawer();
  applyDynamicVisuals(document);
  initScrollReveal();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
