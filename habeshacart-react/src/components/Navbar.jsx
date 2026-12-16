import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { resolveAssetUrl } from '../utils/format.js';
import AccountDropdown from './AccountDropdown.jsx';
import Icon from './Icon.jsx';
import SearchBar from './SearchBar.jsx';

export default function Navbar() {
  const {
    ROLES,
    ROLE_LABELS,
    currentUser,
    cartSummary,
    wishlist,
    compareList,
    openCartDrawer,
    openCompareModal,
    openAccountModal,
    openSellerPortal,
    openAdminPortal,
  } = useApp();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('click', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('click', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Determine Active Navigation Link matching original getEffectiveNavKey()
  const pathname = location.pathname.toLowerCase();
  const searchParams = new URLSearchParams(location.search);
  let activeNavKey = 'home';
  if (pathname.includes('shop')) {
    activeNavKey = searchParams.get('deals') === 'true' ? 'deals' : 'shop';
  } else if (pathname.includes('wishlist')) {
    activeNavKey = 'wishlist';
  } else if (pathname.includes('about')) {
    activeNavKey = 'about';
  } else if (pathname.includes('contact')) {
    activeNavKey = 'contact';
  }

  function handleNavAction(key) {
    setMobileMenuOpen(false);
    if (key === 'categories') {
      if (activeNavKey === 'home') {
        document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/#categories');
      }
      return;
    }
    if (key === 'deals') {
      if (activeNavKey === 'home') {
        document.getElementById('flash-deals')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/shop?deals=true');
      }
    }
  }

  function openActivePortal() {
    if (currentUser.role === ROLES.SELLER) openSellerPortal();
    else if (currentUser.role === ROLES.ADMIN) openAdminPortal();
    else openAccountModal();
  }

  const navItems = [
    { key: 'home', label: 'Home', to: '/' },
    { key: 'shop', label: 'Shop', to: '/shop' },
    { key: 'categories', label: 'Categories', to: '/#categories' },
    { key: 'deals', label: 'Deals', to: activeNavKey === 'home' ? '/#flash-deals' : '/shop?deals=true' },
    { key: 'about', label: 'About', to: '/about' },
    { key: 'contact', label: 'Contact', to: '/contact' },
  ];

  const portalLabel =
    currentUser.role === ROLES.SELLER
      ? 'Seller Studio'
      : currentUser.role === ROLES.ADMIN
      ? 'Admin Console'
      : '';

  return (
    <>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`} id="hc-site-header">
        <div className="container navbar">
          <div className="flex-row gap-12">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              id="hc-mobile-menu-open"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Icon name="menu" size={21} />
            </button>
            <Link to="/" className="brand-logo" aria-label="HabeshaCart Home">
              <img
                src={resolveAssetUrl('assets/icons/habeshacart-logo.png')}
                alt="HabeshaCart — Discover Ethiopia"
                className="brand-logo__img"
              />
            </Link>
          </div>

          <nav className="nav-links" aria-label="Main navigation">
            {navItems.map((item) =>
              item.key === 'categories' || item.key === 'deals' ? (
                <a
                  key={item.key}
                  href={item.to}
                  className={`nav-link ${activeNavKey === item.key ? 'is-active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavAction(item.key);
                  }}
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.key}
                  to={item.to}
                  className={`nav-link ${activeNavKey === item.key ? 'is-active' : ''}`}
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="icon-btn"
              id="hc-search-toggle"
              aria-label="Search products"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
            >
              <Icon name="search" size={18} />
            </button>

            <button
              type="button"
              className="icon-btn"
              id="hc-compare-open-header"
              aria-label="Compare products"
              title="Compare products"
              onClick={openCompareModal}
            >
              <Icon name="scale" size={18} />
              <span className={`icon-btn__badge ${compareList.length === 0 ? 'is-empty' : ''}`}>
                {compareList.length}
              </span>
            </button>

            <Link
              to="/wishlist"
              className={`icon-btn ${activeNavKey === 'wishlist' ? 'is-active' : ''}`}
              aria-label="Wishlist"
              title="Wishlist"
            >
              <Icon name="heart" size={18} />
              <span className={`icon-btn__badge ${wishlist.length === 0 ? 'is-empty' : ''}`}>
                {wishlist.length}
              </span>
            </Link>

            <button
              type="button"
              className="icon-btn"
              id="hc-cart-open"
              aria-label="Shopping bag"
              title="Shopping bag"
              onClick={openCartDrawer}
            >
              <Icon name="bag" size={18} />
              <span className={`icon-btn__badge ${cartSummary.itemCount === 0 ? 'is-empty' : ''}`}>
                {cartSummary.itemCount}
              </span>
            </button>

            {portalLabel ? (
              <button
                type="button"
                className="btn btn--outline btn--sm role-workspace-btn"
                id="hc-portal-btn"
                onClick={openActivePortal}
              >
                {portalLabel}
              </button>
            ) : null}

            <div className="account-menu-wrap" id="hc-account-menu-wrap" ref={accountMenuRef}>
              <button
                type="button"
                className={`icon-btn ${currentUser.loggedIn ? 'is-active' : ''}`}
                id="hc-account-open"
                aria-label="Account"
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
                title={
                  currentUser.loggedIn
                    ? `${currentUser.name} (${ROLE_LABELS[currentUser.role]})`
                    : 'Sign in / Register'
                }
                onClick={(e) => {
                  e.stopPropagation();
                  setDropdownOpen((v) => !v);
                }}
              >
                <Icon name="user" size={18} />
              </button>
              <AccountDropdown isOpen={dropdownOpen} onClose={() => setDropdownOpen(false)} />
            </div>

            <button
              type="button"
              className="icon-btn"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              onClick={toggleTheme}
            >
              <Icon name={isDark ? 'sun' : 'moon'} size={18} />
            </button>
          </div>
        </div>

        <SearchBar isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      </header>

      {/* Mobile Drawer Navigation */}
      <div
        className={`mobile-nav ${mobileMenuOpen ? 'is-open' : ''}`}
        id="hc-mobile-nav"
        aria-hidden={!mobileMenuOpen}
      >
        <div className="mobile-nav__backdrop" onClick={() => setMobileMenuOpen(false)} />
        <aside className="mobile-nav__panel" aria-label="Mobile navigation">
          <div className="mobile-nav__header">
            <span className="brand-logo__name">
              Habesha<span>Cart</span>
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close menu"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Icon name="x" size={20} />
            </button>
          </div>
          <nav className="mobile-nav__links">
            {navItems.map((item) =>
              item.key === 'categories' || item.key === 'deals' ? (
                <a
                  key={item.key}
                  href={item.to}
                  className={`mobile-nav__link ${activeNavKey === item.key ? 'is-active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavAction(item.key);
                  }}
                >
                  <span>{item.label}</span>
                  <Icon name="chevronRight" size={16} />
                </a>
              ) : (
                <Link
                  key={item.key}
                  to={item.to}
                  className={`mobile-nav__link ${activeNavKey === item.key ? 'is-active' : ''}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <span>{item.label}</span>
                  <Icon name="chevronRight" size={16} />
                </Link>
              )
            )}
            <Link
              to="/wishlist"
              className={`mobile-nav__link ${activeNavKey === 'wishlist' ? 'is-active' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span>Wishlist</span>
              <Icon name="heart" size={16} />
            </Link>
          </nav>
          <div className="mobile-nav__footer">
            {portalLabel ? (
              <button
                type="button"
                className="btn btn--outline btn--full"
                id="hc-mobile-portal-btn"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openActivePortal();
                }}
              >
                Open {portalLabel}
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn--primary btn--full"
              id="hc-mobile-account-btn"
              onClick={() => {
                setMobileMenuOpen(false);
                openAccountModal();
              }}
            >
              {currentUser.loggedIn
                ? `${currentUser.name} (${ROLE_LABELS[currentUser.role]})`
                : 'Sign in / Register'}
            </button>
            <button type="button" className="btn btn--outline btn--full" onClick={toggleTheme}>
              Toggle Dark / Light Mode
            </button>
          </div>
        </aside>
      </div>

      {/* Frosted iPhone-Style Mobile Bottom Tab Bar */}
      <nav className="mobile-tabbar" aria-label="Mobile quick navigation">
        <Link to="/" className={`mobile-tabbar__item ${activeNavKey === 'home' ? 'is-active' : ''}`}>
          <Icon name="home" size={19} />
          <span>Home</span>
        </Link>
        <Link
          to="/shop"
          className={`mobile-tabbar__item ${
            activeNavKey === 'shop' || activeNavKey === 'deals' ? 'is-active' : ''
          }`}
        >
          <Icon name="grid" size={19} />
          <span>Shop</span>
        </Link>
        <button
          type="button"
          className="mobile-tabbar__item"
          id="hc-tab-search"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setSearchOpen(true);
          }}
        >
          <Icon name="search" size={19} />
          <span>Search</span>
        </button>
        <Link
          to="/wishlist"
          className={`mobile-tabbar__item ${activeNavKey === 'wishlist' ? 'is-active' : ''}`}
        >
          <Icon name="heart" size={19} />
          <span className={`mobile-tabbar__badge ${wishlist.length === 0 ? 'is-empty' : ''}`}>
            {wishlist.length}
          </span>
          <span>Wishlist</span>
        </Link>
        <button
          type="button"
          className="mobile-tabbar__item"
          id="hc-tab-bag"
          onClick={openCartDrawer}
        >
          <Icon name="bag" size={19} />
          <span
            className={`mobile-tabbar__badge ${cartSummary.itemCount === 0 ? 'is-empty' : ''}`}
          >
            {cartSummary.itemCount}
          </span>
          <span>Bag</span>
        </button>
      </nav>
    </>
  );
}
