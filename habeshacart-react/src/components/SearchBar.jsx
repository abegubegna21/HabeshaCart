import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { formatETB } from '../utils/format.js';
import Icon from './Icon.jsx';
import MediaFrame from './MediaFrame.jsx';

export default function SearchBar({ isOpen, onClose }) {
  const { approvedProducts, getCategoryBySlug, openProductModal } = useApp();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 150);
    return () => window.clearTimeout(t);
  }, [query]);

  const matches = useMemo(() => {
    if (debouncedQuery.length < 2) return [];
    return approvedProducts
      .filter((p) =>
        `${p.name} ${p.seller} ${p.originCity} ${p.category}`.toLowerCase().includes(debouncedQuery)
      )
      .slice(0, 6);
  }, [approvedProducts, debouncedQuery]);

  function handleSubmit(e) {
    e.preventDefault();
    const q = query.trim();
    onClose();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  }

  return (
    <div
      className={`search-overlay ${isOpen ? 'is-open' : ''}`}
      id="hc-search-overlay"
      aria-hidden={!isOpen}
    >
      <div className="container">
        <form className="search-overlay__form" id="hc-global-search-form" onSubmit={handleSubmit}>
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            type="search"
            className="search-overlay__input"
            id="hc-global-search-input"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn--primary btn--sm">
            Search
          </button>
          <button
            type="button"
            className="icon-btn"
            id="hc-search-close"
            aria-label="Close search"
            onClick={onClose}
          >
            <Icon name="x" size={18} />
          </button>
        </form>

        <div className="search-results-dropdown" id="hc-global-search-results">
          {debouncedQuery.length >= 2 && matches.length === 0 ? (
            <p className="text-sm text-muted mt-6 mb-6">
              No products found for &quot;{debouncedQuery}&quot;. Try &quot;Kemis&quot;,
              &quot;Coffee&quot;, or &quot;Leather&quot;.
            </p>
          ) : null}

          {matches.map((p) => {
            const cat = getCategoryBySlug(p.category);
            return (
              <button
                key={p.id}
                type="button"
                className="search-result-item"
                onClick={() => {
                  onClose();
                  openProductModal(p.id);
                }}
              >
                <div className="search-result-item__thumb">
                  <MediaFrame
                    image={p.image}
                    alt={p.name}
                    label=""
                    iconName={cat?.icon || 'package'}
                    frameClass="media-frame--square"
                    hint=""
                  />
                </div>
                <div className="search-result-item__meta">
                  <div className="search-result-item__title">{p.name}</div>
                  <div className="search-result-item__sub">
                    {formatETB(p.price)} · {p.originCity}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
