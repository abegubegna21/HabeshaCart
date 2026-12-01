/**
 * HabeshaCart Shop Filters, Quick Category Pills, Active Filter Chips,
 * Sorting & Pagination Module
 * Powers the complete product catalogue on pages/shop.html.
 */

import {
  getApprovedProducts,
  getCategories,
  getCategoryBySlug,
  getCategoryCounts,
} from './products.js';
import { debounce, escapeHTML, icon } from './utils.js';

const ITEMS_PER_PAGE = 8;

export function initShopPage(renderProductCardFn) {
  const gridEl = document.getElementById('hc-shop-grid');
  if (!gridEl) return;

  const searchInput = document.getElementById('hc-filter-search');
  const categoryListEl = document.getElementById('hc-filter-categories');
  const quickPillsEl = document.getElementById('hc-quick-category-pills');
  const activeFiltersEl = document.getElementById('hc-active-filters');
  const minPriceInput = document.getElementById('hc-filter-min-price');
  const maxPriceInput = document.getElementById('hc-filter-max-price');
  const ratingRadios = document.querySelectorAll('input[name="filter-rating"]');
  const dealsCheckbox = document.getElementById('hc-filter-deals');
  const sortSelect = document.getElementById('hc-sort-select');
  const resultCountEl = document.getElementById('hc-result-count');
  const paginationEl = document.getElementById('hc-pagination');
  const clearBtns = document.querySelectorAll('[data-clear-filters]');
  const gridViewBtn = document.getElementById('hc-view-grid');
  const listViewBtn = document.getElementById('hc-view-list');
  const mobileFilterToggle = document.getElementById('hc-mobile-filter-toggle');
  const filterSidebarBody = document.getElementById('hc-filter-sidebar-body');

  mobileFilterToggle?.addEventListener('click', () => {
    const collapsed = filterSidebarBody?.classList.toggle('is-collapsed-mobile');
    mobileFilterToggle.textContent = collapsed ? 'Show' : 'Hide';
    mobileFilterToggle.setAttribute('aria-expanded', String(!collapsed));
  });

  const params = new URLSearchParams(window.location.search);

  const state = {
    search: params.get('search') || '',
    category: params.get('category') || 'all',
    minPrice: '',
    maxPrice: '',
    minRating: 0,
    dealsOnly: params.get('deals') === 'true',
    sort: 'popularity',
    view: 'grid',
    page: 1,
  };

  if (searchInput) searchInput.value = state.search;
  if (dealsCheckbox) dealsCheckbox.checked = state.dealsOnly;

  // Populate dynamic categories in sidebar
  function renderSidebarCategories() {
    if (!categoryListEl) return;
    const counts = getCategoryCounts();
    const cats = getCategories();
    const totalProds = getApprovedProducts().length;
    categoryListEl.innerHTML = `
      <label class="filter-radio">
        <span><input type="radio" name="filter-category" value="all" ${state.category === 'all' ? 'checked' : ''}>All Categories</span>
        <span style="color:var(--color-text-muted); font-size:0.78rem;">${totalProds}</span>
      </label>
      ${cats
        .map(
          (cat) => `
          <label class="filter-radio">
            <span><input type="radio" name="filter-category" value="${escapeHTML(cat.slug)}" ${state.category === cat.slug ? 'checked' : ''}>${escapeHTML(cat.name)}</span>
            <span style="color:var(--color-text-muted); font-size:0.78rem;">${counts[cat.slug] || 0}</span>
          </label>
        `
        )
        .join('')}
    `;
  }
  renderSidebarCategories();

  function renderQuickCategoryPills() {
    if (!quickPillsEl) return;
    const cats = getCategories();
    const totalProds = getApprovedProducts().length;
    quickPillsEl.innerHTML = `
      <button type="button" class="category-pill ${state.category === 'all' ? 'is-active' : ''}" data-pill-cat="all">
        All (${totalProds})
      </button>
      ${cats
        .map(
          (cat) => `
          <button type="button" class="category-pill ${state.category === cat.slug ? 'is-active' : ''}" data-pill-cat="${escapeHTML(cat.slug)}">
            ${escapeHTML(cat.name)}
          </button>
        `
        )
        .join('')}
    `;
  }

  function renderActiveFilterChips() {
    if (!activeFiltersEl) return;
    const chips = [];

    if (state.search.trim()) {
      chips.push({ key: 'search', label: `Search: "${state.search.trim()}"` });
    }
    if (state.category !== 'all') {
      const cat = getCategoryBySlug(state.category);
      chips.push({ key: 'category', label: `Category: ${cat?.name || state.category}` });
    }
    if (state.minPrice !== '') {
      chips.push({ key: 'minPrice', label: `Min: ${Number(state.minPrice).toLocaleString('en-US')} ETB` });
    }
    if (state.maxPrice !== '') {
      chips.push({ key: 'maxPrice', label: `Max: ${Number(state.maxPrice).toLocaleString('en-US')} ETB` });
    }
    if (state.minRating > 0) {
      chips.push({ key: 'minRating', label: `Rating: ${state.minRating}★ & up` });
    }
    if (state.dealsOnly) {
      chips.push({ key: 'dealsOnly', label: 'Flash Deals & Discounts' });
    }

    if (chips.length === 0) {
      activeFiltersEl.innerHTML = '';
      return;
    }

    activeFiltersEl.innerHTML = chips
      .map(
        (chip) => `
        <button type="button" class="active-filter-chip" data-remove-filter="${chip.key}" aria-label="Remove ${escapeHTML(chip.label)}">
          <span>${escapeHTML(chip.label)}</span>
          ${icon('x', 13)}
        </button>
      `
      )
      .join('');
  }

  function syncUrlParams() {
    const next = new URLSearchParams();
    if (state.search.trim()) next.set('search', state.search.trim());
    if (state.category !== 'all') next.set('category', state.category);
    if (state.dealsOnly) next.set('deals', 'true');
    const qs = next.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    window.history.replaceState({}, '', nextUrl);
  }

  function applyFilters() {
    const query = state.search.trim().toLowerCase();
    const minP = state.minPrice !== '' ? Number(state.minPrice) : 0;
    const maxP = state.maxPrice !== '' ? Number(state.maxPrice) : Infinity;

    const filtered = getApprovedProducts().filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (state.dealsOnly && !p.isFlashDeal && !p.previousPrice) return false;
      if (p.price < minP || p.price > maxP) return false;
      if (p.rating < state.minRating) return false;

      if (query) {
        const haystack = `${p.name} ${p.description} ${p.seller} ${p.originCity} ${p.category}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    switch (state.sort) {
      case 'price-asc':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        filtered.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'popularity':
      default:
        filtered.sort((a, b) => b.popularity - a.popularity);
        break;
    }

    return filtered;
  }

  function renderSkeletons() {
    gridEl.className = state.view === 'list' ? 'products-grid products-grid--list' : 'products-grid';
    gridEl.innerHTML = Array.from({ length: 4 })
      .map(
        () => `
        <div class="skeleton-card">
          <div class="skeleton-box" style="aspect-ratio:4/5; width:100%; margin-bottom:12px;"></div>
          <div class="skeleton-box" style="height:14px; width:45%; margin-bottom:8px;"></div>
          <div class="skeleton-box" style="height:18px; width:85%; margin-bottom:10px;"></div>
          <div class="skeleton-box" style="height:34px; width:100%;"></div>
        </div>
      `
      )
      .join('');
  }

  function renderResults(withSkeleton = false) {
    renderQuickCategoryPills();
    renderActiveFilterChips();
    syncUrlParams();

    if (withSkeleton) {
      renderSkeletons();
      setTimeout(() => renderResults(false), 140);
      return;
    }

    const filtered = applyFilters();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * ITEMS_PER_PAGE;
    const pageItems = filtered.slice(startIdx, startIdx + ITEMS_PER_PAGE);

    if (resultCountEl) {
      resultCountEl.innerHTML = `Showing <strong>${pageItems.length}</strong> of <strong>${total}</strong> products`;
    }

    gridEl.className = state.view === 'list' ? 'products-grid products-grid--list' : 'products-grid';

    if (total === 0) {
      gridEl.className = '';
      gridEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">${icon('search', 24)}</div>
          <h3 class="empty-state__title">No matching products found</h3>
          <p class="empty-state__desc">Try broadening your price range, clearing the search term, or browsing all Ethiopian categories.</p>
          <button type="button" class="btn btn--primary" id="hc-empty-reset">Clear All Filters</button>
        </div>
      `;
      if (paginationEl) paginationEl.innerHTML = '';
      document.getElementById('hc-empty-reset')?.addEventListener('click', resetAllFilters);
      return;
    }

    gridEl.innerHTML = pageItems.map((p) => renderProductCardFn(p)).join('');

    if (paginationEl) {
      if (totalPages <= 1) {
        paginationEl.innerHTML = '';
      } else {
        const pageButtons = [];
        pageButtons.push(
          `<button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}>Prev</button>`
        );
        for (let i = 1; i <= totalPages; i += 1) {
          pageButtons.push(
            `<button type="button" class="page-btn ${i === state.page ? 'is-active' : ''}" data-page="${i}">${i}</button>`
          );
        }
        pageButtons.push(
          `<button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page === totalPages ? 'disabled' : ''}>Next</button>`
        );
        paginationEl.innerHTML = pageButtons.join('');
      }
    }
  }

  function syncCategoryInputs() {
    const targetRadio = document.querySelector(
      `input[name="filter-category"][value="${CSS.escape(state.category)}"]`
    );
    if (targetRadio) targetRadio.checked = true;
  }

  function resetAllFilters() {
    state.search = '';
    state.category = 'all';
    state.minPrice = '';
    state.maxPrice = '';
    state.minRating = 0;
    state.dealsOnly = false;
    state.sort = 'popularity';
    state.page = 1;

    if (searchInput) searchInput.value = '';
    if (minPriceInput) minPriceInput.value = '';
    if (maxPriceInput) maxPriceInput.value = '';
    if (dealsCheckbox) dealsCheckbox.checked = false;
    if (sortSelect) sortSelect.value = 'popularity';

    syncCategoryInputs();
    const allRateRadio = document.querySelector('input[name="filter-rating"][value="0"]');
    if (allRateRadio) allRateRadio.checked = true;

    renderResults(true);
  }

  // Bind Listeners
  quickPillsEl?.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-pill-cat]');
    if (!pill) return;
    state.category = pill.dataset.pillCat;
    state.page = 1;
    syncCategoryInputs();
    renderResults(true);
  });

  activeFiltersEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-filter]');
    if (!btn) return;
    const key = btn.dataset.removeFilter;
    if (key === 'search') {
      state.search = '';
      if (searchInput) searchInput.value = '';
    } else if (key === 'category') {
      state.category = 'all';
      syncCategoryInputs();
    } else if (key === 'minPrice') {
      state.minPrice = '';
      if (minPriceInput) minPriceInput.value = '';
    } else if (key === 'maxPrice') {
      state.maxPrice = '';
      if (maxPriceInput) maxPriceInput.value = '';
    } else if (key === 'minRating') {
      state.minRating = 0;
      const allRateRadio = document.querySelector('input[name="filter-rating"][value="0"]');
      if (allRateRadio) allRateRadio.checked = true;
    } else if (key === 'dealsOnly') {
      state.dealsOnly = false;
      if (dealsCheckbox) dealsCheckbox.checked = false;
    }
    state.page = 1;
    renderResults(true);
  });

  searchInput?.addEventListener(
    'input',
    debounce((e) => {
      state.search = e.target.value;
      state.page = 1;
      renderResults();
    }, 200)
  );

  categoryListEl?.addEventListener('change', (e) => {
    const radio = e.target.closest('input[name="filter-category"]');
    if (!radio) return;
    state.category = radio.value;
    state.page = 1;
    renderResults(true);
  });

  minPriceInput?.addEventListener(
    'input',
    debounce((e) => {
      state.minPrice = e.target.value;
      state.page = 1;
      renderResults();
    }, 250)
  );

  maxPriceInput?.addEventListener(
    'input',
    debounce((e) => {
      state.maxPrice = e.target.value;
      state.page = 1;
      renderResults();
    }, 250)
  );

  ratingRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.minRating = Number(e.target.value) || 0;
      state.page = 1;
      renderResults(true);
    });
  });

  dealsCheckbox?.addEventListener('change', (e) => {
    state.dealsOnly = e.target.checked;
    state.page = 1;
    renderResults(true);
  });

  sortSelect?.addEventListener('change', (e) => {
    state.sort = e.target.value;
    state.page = 1;
    renderResults(true);
  });

  gridViewBtn?.addEventListener('click', () => {
    state.view = 'grid';
    gridViewBtn.classList.add('is-active');
    listViewBtn?.classList.remove('is-active');
    renderResults();
  });

  listViewBtn?.addEventListener('click', () => {
    state.view = 'list';
    listViewBtn.classList.add('is-active');
    gridViewBtn?.classList.remove('is-active');
    renderResults();
  });

  clearBtns.forEach((btn) => btn.addEventListener('click', resetAllFilters));

  paginationEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (!btn || btn.disabled) return;
    state.page = Number(btn.dataset.page);
    renderResults(true);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  });

  window.addEventListener('hc:wishlist-updated', () => renderResults());
  window.addEventListener('hc:compare-updated', () => renderResults());
  window.addEventListener('hc:catalog-updated', () => {
    renderSidebarCategories();
    renderResults();
  });

  renderResults();
}
