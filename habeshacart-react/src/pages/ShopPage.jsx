import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import ProductCard from '../components/ProductCard.jsx';
import RecentlyViewedSection from '../components/RecentlyViewedSection.jsx';
import { useApp } from '../context/AppContext.jsx';
import { ITEMS_PER_PAGE } from '../data/constants.js';

export default function ShopPage() {
  const { categories, approvedProducts, categoryCounts, getCategoryBySlug } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || 'all');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [dealsOnly, setDealsOnly] = useState(() => searchParams.get('deals') === 'true');
  const [sort, setSort] = useState('popularity');
  const [view, setView] = useState('grid');
  const [page, setPage] = useState(1);
  const [mobileFiltersCollapsed, setMobileFiltersCollapsed] = useState(true);
  const [isLoadingSkeleton, setIsLoadingSkeleton] = useState(false);

  const skeletonTimerRef = useRef(null);

  useEffect(() => {
    document.title = 'Shop All Products — HabeshaCart';
  }, []);

  // Respond to navigation clicks to /shop?category=... or /shop?search=... or /shop?deals=true
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlCategory = searchParams.get('category') || 'all';
    const urlDeals = searchParams.get('deals') === 'true';

    if (urlSearch !== searchQuery) {
      setSearchInput(urlSearch);
      setSearchQuery(urlSearch);
    }
    if (urlCategory !== category) {
      setCategory(urlCategory);
    }
    if (urlDeals !== dealsOnly) {
      setDealsOnly(urlDeals);
    }
  }, [searchParams]);

  // Keep URL synced with active filters
  useEffect(() => {
    const next = new URLSearchParams();
    if (searchQuery.trim()) next.set('search', searchQuery.trim());
    if (category !== 'all') next.set('category', category);
    if (dealsOnly) next.set('deals', 'true');
    const nextStr = next.toString();
    const curStr = searchParams.toString();
    if (nextStr !== curStr) {
      setSearchParams(next, { replace: true });
    }
  }, [searchQuery, category, dealsOnly, searchParams, setSearchParams]);

  // Debounce search input
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (searchInput !== searchQuery) {
        setSearchQuery(searchInput);
        setPage(1);
      }
    }, 200);
    return () => window.clearTimeout(t);
  }, [searchInput, searchQuery]);

  // Debounce min price input
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (minPriceInput !== minPrice) {
        setMinPrice(minPriceInput);
        setPage(1);
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [minPriceInput, minPrice]);

  // Debounce max price input
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (maxPriceInput !== maxPrice) {
        setMaxPrice(maxPriceInput);
        setPage(1);
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [maxPriceInput, maxPrice]);

  useEffect(() => {
    return () => {
      if (skeletonTimerRef.current) window.clearTimeout(skeletonTimerRef.current);
    };
  }, []);

  function triggerBriefSkeleton() {
    if (skeletonTimerRef.current) window.clearTimeout(skeletonTimerRef.current);
    setIsLoadingSkeleton(true);
    skeletonTimerRef.current = window.setTimeout(() => {
      setIsLoadingSkeleton(false);
    }, 140);
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice !== '' ? Number(minPrice) : 0;
    const maxP = maxPrice !== '' ? Number(maxPrice) : Infinity;

    const list = approvedProducts.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (dealsOnly && !p.isFlashDeal && !p.previousPrice) return false;
      if (p.price < minP || p.price > maxP) return false;
      if (p.rating < minRating) return false;
      if (q) {
        const haystack = `${p.name} ${p.description} ${p.seller} ${p.originCity} ${p.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'popularity':
      default:
        list.sort((a, b) => b.popularity - a.popularity);
        break;
    }

    return list;
  }, [approvedProducts, category, dealsOnly, minPrice, maxPrice, minRating, searchQuery, sort]);

  const total = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
  const pageItems = filteredProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const activeChips = [];
  if (searchQuery.trim()) {
    activeChips.push({ key: 'search', label: `Search: "${searchQuery.trim()}"` });
  }
  if (category !== 'all') {
    const cat = getCategoryBySlug(category);
    activeChips.push({ key: 'category', label: `Category: ${cat?.name || category}` });
  }
  if (minPrice !== '') {
    activeChips.push({
      key: 'minPrice',
      label: `Min: ${Number(minPrice).toLocaleString('en-US')} ETB`,
    });
  }
  if (maxPrice !== '') {
    activeChips.push({
      key: 'maxPrice',
      label: `Max: ${Number(maxPrice).toLocaleString('en-US')} ETB`,
    });
  }
  if (minRating > 0) {
    activeChips.push({ key: 'minRating', label: `Rating: ${minRating}★ & up` });
  }
  if (dealsOnly) {
    activeChips.push({ key: 'dealsOnly', label: 'Flash Deals & Discounts' });
  }

  function resetAllFilters() {
    setSearchInput('');
    setSearchQuery('');
    setCategory('all');
    setMinPriceInput('');
    setMaxPriceInput('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating(0);
    setDealsOnly(false);
    setSort('popularity');
    setPage(1);
    triggerBriefSkeleton();
  }

  function removeFilterChip(key) {
    if (key === 'search') {
      setSearchInput('');
      setSearchQuery('');
    } else if (key === 'category') {
      setCategory('all');
    } else if (key === 'minPrice') {
      setMinPriceInput('');
      setMinPrice('');
    } else if (key === 'maxPrice') {
      setMaxPriceInput('');
      setMaxPrice('');
    } else if (key === 'minRating') {
      setMinRating(0);
    } else if (key === 'dealsOnly') {
      setDealsOnly(false);
    }
    setPage(1);
    triggerBriefSkeleton();
  }

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Shop Catalogue</span>
          </nav>
          <h1 className="page-hero__title">Ethiopian Marketplace Catalogue</h1>
          <p className="page-hero__subtitle">
            Filter by department, ETB price range, customer rating, or search across verified local
            sellers.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {/* Quick Category Pills Strip */}
          <div className="category-pills" id="hc-quick-category-pills" aria-label="Quick category filter">
            <button
              type="button"
              className={`category-pill ${category === 'all' ? 'is-active' : ''}`}
              onClick={() => {
                setCategory('all');
                setPage(1);
                triggerBriefSkeleton();
              }}
            >
              All ({approvedProducts.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                className={`category-pill ${category === cat.slug ? 'is-active' : ''}`}
                onClick={() => {
                  setCategory(cat.slug);
                  setPage(1);
                  triggerBriefSkeleton();
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="shop-layout">
            {/* Filter Sidebar */}
            <aside className="filter-sidebar" aria-label="Product filters">
              <div className="filter-sidebar__header">
                <h2 className="filter-heading-sm">Filters</h2>
                <div className="flex-row gap-6">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={resetAllFilters}
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm mobile-filter-toggle"
                    id="hc-mobile-filter-toggle"
                    aria-expanded={!mobileFiltersCollapsed}
                    onClick={() => setMobileFiltersCollapsed((v) => !v)}
                  >
                    {mobileFiltersCollapsed ? 'Show' : 'Hide'}
                  </button>
                </div>
              </div>

              <div
                className={`filter-sidebar__body ${
                  mobileFiltersCollapsed ? 'is-collapsed-mobile' : ''
                }`}
                id="hc-filter-sidebar-body"
              >
                <div className="filter-group">
                  <label className="filter-group__title filter-search-label" htmlFor="hc-filter-search">
                    Search
                  </label>
                  <input
                    type="search"
                    id="hc-filter-search"
                    className="input"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </div>

                <div className="filter-group">
                  <h3 className="filter-group__title">Category</h3>
                  <div className="filter-options" id="hc-filter-categories">
                    <label className="filter-radio">
                      <span>
                        <input
                          type="radio"
                          name="filter-category"
                          value="all"
                          checked={category === 'all'}
                          onChange={() => {
                            setCategory('all');
                            setPage(1);
                            triggerBriefSkeleton();
                          }}
                        />
                        All Categories
                      </span>
                      <span className="text-muted text-xs">{approvedProducts.length}</span>
                    </label>
                    {categories.map((cat) => (
                      <label key={cat.slug} className="filter-radio">
                        <span>
                          <input
                            type="radio"
                            name="filter-category"
                            value={cat.slug}
                            checked={category === cat.slug}
                            onChange={() => {
                              setCategory(cat.slug);
                              setPage(1);
                              triggerBriefSkeleton();
                            }}
                          />
                          {cat.name}
                        </span>
                        <span className="text-muted text-xs">{categoryCounts[cat.slug] || 0}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="filter-group">
                  <h3 className="filter-group__title">Price Range (ETB)</h3>
                  <div className="price-inputs">
                    <div className="field">
                      <label className="sr-only" htmlFor="hc-filter-min-price">
                        Minimum price
                      </label>
                      <input
                        type="number"
                        id="hc-filter-min-price"
                        className="input"
                        min="0"
                        value={minPriceInput}
                        onChange={(e) => setMinPriceInput(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label className="sr-only" htmlFor="hc-filter-max-price">
                        Maximum price
                      </label>
                      <input
                        type="number"
                        id="hc-filter-max-price"
                        className="input"
                        min="0"
                        value={maxPriceInput}
                        onChange={(e) => setMaxPriceInput(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="filter-group">
                  <h3 className="filter-group__title">Minimum Rating</h3>
                  <div className="filter-options">
                    {[
                      { val: 0, label: 'All Ratings' },
                      { val: 4.5, label: '4.5 ★ & up' },
                      { val: 4, label: '4.0 ★ & up' },
                      { val: 3.5, label: '3.5 ★ & up' },
                    ].map((r) => (
                      <label key={r.val} className="filter-radio">
                        <span>
                          <input
                            type="radio"
                            name="filter-rating"
                            value={r.val}
                            checked={minRating === r.val}
                            onChange={() => {
                              setMinRating(r.val);
                              setPage(1);
                              triggerBriefSkeleton();
                            }}
                          />
                          {r.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="filter-group">
                  <h3 className="filter-group__title">Offers</h3>
                  <label className="filter-radio">
                    <span>
                      <input
                        type="checkbox"
                        id="hc-filter-deals"
                        checked={dealsOnly}
                        onChange={(e) => {
                          setDealsOnly(e.target.checked);
                          setPage(1);
                          triggerBriefSkeleton();
                        }}
                      />
                      Discounted &amp; Flash Deals Only
                    </span>
                  </label>
                </div>

                <button
                  type="button"
                  className="btn btn--outline btn--full btn--sm"
                  onClick={resetAllFilters}
                >
                  Reset All Filters
                </button>
              </div>
            </aside>

            {/* Catalogue Results */}
            <div>
              <div className="shop-toolbar">
                <div id="hc-result-count" className="shop-result-count">
                  Showing <strong>{pageItems.length}</strong> of <strong>{total}</strong> products
                </div>
                <div className="shop-toolbar__controls">
                  <label htmlFor="hc-sort-select" className="sr-only">
                    Sort products
                  </label>
                  <select
                    id="hc-sort-select"
                    className="select shop-sort-select"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setPage(1);
                      triggerBriefSkeleton();
                    }}
                  >
                    <option value="popularity">Sort: Most Popular</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="newest">Sort: Newest Arrivals</option>
                    <option value="rating">Sort: Highest Rating</option>
                  </select>

                  <div className="view-toggle" role="group" aria-label="Product layout view">
                    <button
                      type="button"
                      className={`view-toggle__btn ${view === 'grid' ? 'is-active' : ''}`}
                      id="hc-view-grid"
                      aria-label="Grid view"
                      title="Grid view"
                      onClick={() => setView('grid')}
                    >
                      <Icon name="grid" size={16} />
                    </button>
                    <button
                      type="button"
                      className={`view-toggle__btn ${view === 'list' ? 'is-active' : ''}`}
                      id="hc-view-list"
                      aria-label="List view"
                      title="List view"
                      onClick={() => setView('list')}
                    >
                      <Icon name="list" size={16} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="active-filters" id="hc-active-filters" aria-live="polite">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className="active-filter-chip"
                    aria-label={`Remove ${chip.label}`}
                    onClick={() => removeFilterChip(chip.key)}
                  >
                    <span>{chip.label}</span>
                    <Icon name="x" size={13} />
                  </button>
                ))}
              </div>

              {isLoadingSkeleton ? (
                <div
                  className={view === 'list' ? 'products-grid products-grid--list' : 'products-grid'}
                  id="hc-shop-grid"
                >
                  {[1, 2, 3, 4].map((idx) => (
                    <div key={idx} className="skeleton-card">
                      <div className="skeleton-box skeleton-box--media" />
                      <div className="skeleton-box skeleton-box--meta" />
                      <div className="skeleton-box skeleton-box--title" />
                      <div className="skeleton-box skeleton-box--btn" />
                    </div>
                  ))}
                </div>
              ) : total === 0 ? (
                <div id="hc-shop-grid">
                  <div className="empty-state">
                    <div className="empty-state__icon">
                      <Icon name="search" size={24} />
                    </div>
                    <h3 className="empty-state__title">No matching products found</h3>
                    <p className="empty-state__desc">
                      Try broadening your price range, clearing the search term, or browsing all
                      Ethiopian categories.
                    </p>
                    <button
                      type="button"
                      className="btn btn--primary"
                      id="hc-empty-reset"
                      onClick={resetAllFilters}
                    >
                      Clear All Filters
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={view === 'list' ? 'products-grid products-grid--list' : 'products-grid'}
                  id="hc-shop-grid"
                >
                  {pageItems.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}

              <nav className="pagination" id="hc-pagination" aria-label="Catalogue pagination">
                {!isLoadingSkeleton && totalPages > 1 ? (
                  <>
                    <button
                      type="button"
                      className="page-btn"
                      disabled={safePage === 1}
                      onClick={() => {
                        setPage(safePage - 1);
                        triggerBriefSkeleton();
                        window.scrollTo({ top: 180, behavior: 'smooth' });
                      }}
                    >
                      Prev
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`page-btn ${num === safePage ? 'is-active' : ''}`}
                        onClick={() => {
                          setPage(num);
                          triggerBriefSkeleton();
                          window.scrollTo({ top: 180, behavior: 'smooth' });
                        }}
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="page-btn"
                      disabled={safePage === totalPages}
                      onClick={() => {
                        setPage(safePage + 1);
                        triggerBriefSkeleton();
                        window.scrollTo({ top: 180, behavior: 'smooth' });
                      }}
                    >
                      Next
                    </button>
                  </>
                ) : null}
              </nav>
            </div>
          </div>
        </div>
      </section>

      <RecentlyViewedSection subtitle="Continue Exploring" />
    </main>
  );
}
