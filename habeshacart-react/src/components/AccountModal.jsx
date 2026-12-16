import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatETB } from '../utils/format.js';
import Icon from './Icon.jsx';

export default function AccountModal() {
  const {
    ROLES,
    ROLE_LABELS,
    accountModalState,
    closeAccountModal,
    currentUser,
    getCustomerOrders,
    wishlist,
    getSellerStore,
    getSellerProducts,
    getSellerOrders,
    getPlatformReport,
    stores,
    openSellerPortal,
    openAdminPortal,
    loginUser,
    registerUser,
    logoutUser,
  } = useApp();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('login');
  const [registerRole, setRegisterRole] = useState(ROLES.CUSTOMER);
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (accountModalState.isOpen) {
      setActiveTab(accountModalState.tab || 'login');
      setRegisterRole(accountModalState.role === ROLES.SELLER ? ROLES.SELLER : ROLES.CUSTOMER);
      setName('');
      setStoreName('');
      setCity('Addis Ababa');
      setPhone('');
      setEmail('');
      setPassword('');
      setShowPass(false);
      setFormErrors({});
    }
  }, [accountModalState.isOpen, accountModalState.tab, accountModalState.role, ROLES.SELLER, ROLES.CUSTOMER]);

  function handleSubmit(e) {
    e.preventDefault();
    const errors = {};

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (activeTab === 'register') {
      if (name.trim().length < 3) {
        errors.name = 'Please enter your full name.';
      }
      if (registerRole === ROLES.SELLER && storeName.trim().length < 3) {
        errors.storeName = 'Please enter your store name.';
      }
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }

      const res = registerUser({
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        password,
        role: registerRole,
        storeName: storeName.trim(),
        originCity: city.trim() || 'Addis Ababa',
      });
      if (!res.ok) {
        setFormErrors({ email: res.error });
        return;
      }
      setFormErrors({});
      showToast(
        registerRole === ROLES.SELLER
          ? `Seller account created! Store "${storeName.trim()}" is pending Admin approval.`
          : `Welcome, ${name.trim()}! Customer account created.`,
        'success'
      );
      return;
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const res = loginUser(cleanEmail, password);
    if (!res.ok) {
      setFormErrors({ password: res.error });
      return;
    }
    setFormErrors({});
    showToast(`Signed in as ${res.user.name} (${ROLE_LABELS[res.user.role]}).`, 'success');
  }

  const isOpen = accountModalState.isOpen;
  const sellerOnly = accountModalState.sellerOnly;

  const customerOrders = currentUser.loggedIn && currentUser.role === ROLES.CUSTOMER ? getCustomerOrders(currentUser) : [];
  const sellerStore = currentUser.loggedIn && currentUser.role === ROLES.SELLER ? getSellerStore(currentUser) : null;
  const sellerProducts = currentUser.loggedIn && currentUser.role === ROLES.SELLER ? getSellerProducts(currentUser) : [];
  const sellerOrders = currentUser.loggedIn && currentUser.role === ROLES.SELLER ? getSellerOrders(currentUser) : [];
  const adminReport = currentUser.loggedIn && currentUser.role === ROLES.ADMIN ? getPlatformReport() : null;
  const adminPendingCount =
    stores.filter((s) => s.status === 'pending').length + (adminReport?.pendingProducts || 0);

  return (
    <div
      className={`modal ${isOpen ? 'is-open' : ''}`}
      id="hc-account-modal"
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-label="User account"
    >
      <div className="modal__backdrop" onClick={closeAccountModal} />
      <div className="modal__dialog modal__dialog--sm">
        <button
          type="button"
          className="modal__close"
          aria-label="Close account modal"
          onClick={closeAccountModal}
        >
          <Icon name="x" size={18} />
        </button>

        <div id="hc-account-body">
          {currentUser.loggedIn ? (
            <div>
              <div className="acc-header-row">
                <div>
                  <span className={`role-pill role-pill--${currentUser.role}`}>
                    {ROLE_LABELS[currentUser.role] || 'Customer'}
                  </span>
                  <h2 className="portal-title mt-6">{currentUser.name}</h2>
                  <p className="text-sm text-muted">{currentUser.email}</p>
                </div>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  id="hc-demo-logout"
                  onClick={() => {
                    logoutUser();
                    showToast('Signed out — browsing as Guest Visitor.', 'success');
                  }}
                >
                  Log Out
                </button>
              </div>

              {currentUser.role === ROLES.CUSTOMER ? (
                <>
                  <div className="role-banner role-banner--customer">
                    <strong>Customer Access:</strong> Browse &amp; search products, add to cart, place
                    orders, pay, and review products.
                  </div>
                  <div className="acc-stats-grid">
                    <div className="acc-stat-box">
                      <div className="text-xs text-muted">My Orders</div>
                      <strong className="acc-stat-val">{customerOrders.length}</strong>
                    </div>
                    <div className="acc-stat-box">
                      <div className="text-xs text-muted">Saved Wishlist</div>
                      <strong className="acc-stat-val">{wishlist.length}</strong>
                    </div>
                  </div>
                  <h3 className="text-md fw-600 mb-8">My Order History</h3>
                  <div className="acc-orders-scroll">
                    {customerOrders.length === 0 ? (
                      <p className="text-sm text-muted">
                        No orders placed yet. Add items to your bag and check out!
                      </p>
                    ) : (
                      customerOrders.map((ord) => (
                        <div key={ord.orderId} className="acc-order-card">
                          <div className="flex-between fw-600">
                            <span>{ord.orderId}</span>
                            <span className="text-primary">{formatETB(ord.total)}</span>
                          </div>
                          <div className="text-muted mt-4">
                            {ord.date} · {ord.status} · {ord.paymentMethod}
                          </div>
                          {Array.isArray(ord.items) && ord.items.length > 0 ? (
                            <div className="mt-4 text-xs text-subtle">
                              {ord.items.map((it) => `${it.name} × ${it.quantity}`).join(', ')}
                            </div>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : null}

              {currentUser.role === ROLES.SELLER ? (
                <>
                  <div className="role-banner role-banner--seller">
                    <strong>Seller Access:</strong> Manage store, upload products &amp; images, set
                    prices &amp; stock, and process customer orders.
                  </div>
                  <div className="acc-stats-grid">
                    <div className="acc-stat-box">
                      <div className="text-xs text-muted">Store Status</div>
                      <strong className="acc-stat-val">
                        {sellerStore?.status || 'Not Created'}
                      </strong>
                    </div>
                    <div className="acc-stat-box">
                      <div className="text-xs text-muted">Products / Orders</div>
                      <strong className="acc-stat-val">
                        {sellerProducts.length} / {sellerOrders.length}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary btn--full"
                    id="hc-acc-open-seller"
                    onClick={() => {
                      closeAccountModal();
                      openSellerPortal();
                    }}
                  >
                    Open Seller Studio
                  </button>
                </>
              ) : null}

              {currentUser.role === ROLES.ADMIN ? (
                <>
                  <div className="role-banner role-banner--admin">
                    <strong>Administrator Access:</strong> Approve/reject sellers &amp; products,
                    manage users, monitor transactions, categories &amp; reports.
                  </div>
                  <div className="acc-stats-grid">
                    <div className="acc-stat-box">
                      <div className="text-xs text-muted">Pending Approvals</div>
                      <strong className="acc-stat-val">{adminPendingCount}</strong>
                    </div>
                    <div className="acc-stat-box">
                      <div className="text-xs text-muted">Total Revenue</div>
                      <strong className="acc-stat-val">
                        {formatETB(adminReport?.totalRevenue || 0)}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary btn--full"
                    id="hc-acc-open-admin"
                    onClick={() => {
                      closeAccountModal();
                      openAdminPortal();
                    }}
                  >
                    Open Admin Console
                  </button>
                </>
              ) : null}
            </div>
          ) : (
            <div>
              {sellerOnly ? (
                <h2 className="portal-title mb-12">Register as Seller</h2>
              ) : (
                <div className="tabs">
                  <button
                    type="button"
                    className={`tab-btn ${activeTab === 'login' ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveTab('login');
                      setFormErrors({});
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${activeTab === 'register' ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveTab('register');
                      setFormErrors({});
                    }}
                  >
                    Register
                  </button>
                </div>
              )}

              <form id="hc-auth-form" noValidate className="flex-col" onSubmit={handleSubmit}>
                {activeTab === 'register' ? (
                  <>
                    {!sellerOnly ? (
                      <div className="field">
                        <label className="field__label" htmlFor="auth-role">
                          Register As
                        </label>
                        <select
                          className="select"
                          id="auth-role"
                          value={registerRole}
                          onChange={(e) =>
                            setRegisterRole(
                              e.target.value === ROLES.SELLER ? ROLES.SELLER : ROLES.CUSTOMER
                            )
                          }
                        >
                          <option value="customer">Customer (Buyer)</option>
                          <option value="seller">Seller (Vendor)</option>
                        </select>
                      </div>
                    ) : null}

                    <div className="field">
                      <label className="field__label" htmlFor="auth-name">
                        Full Name
                      </label>
                      <input
                        className={`input ${formErrors.name ? 'is-error' : ''}`}
                        id="auth-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                      <span className="field__error">{formErrors.name || ''}</span>
                    </div>

                    {registerRole === ROLES.SELLER ? (
                      <div className="portal-grid-2">
                        <div className="field">
                          <label className="field__label" htmlFor="auth-store">
                            Store Name
                          </label>
                          <input
                            className={`input ${formErrors.storeName ? 'is-error' : ''}`}
                            id="auth-store"
                            type="text"
                            value={storeName}
                            onChange={(e) => setStoreName(e.target.value)}
                          />
                          <span className="field__error">{formErrors.storeName || ''}</span>
                        </div>
                        <div className="field">
                          <label className="field__label" htmlFor="auth-city">
                            City
                          </label>
                          <input
                            className="input"
                            id="auth-city"
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                          />
                        </div>
                      </div>
                    ) : null}

                    <div className="field">
                      <label className="field__label" htmlFor="auth-phone">
                        Phone (Optional)
                      </label>
                      <input
                        className="input"
                        id="auth-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </>
                ) : null}

                <div className="field">
                  <label className="field__label" htmlFor="auth-email">
                    Email Address
                  </label>
                  <input
                    className={`input ${formErrors.email ? 'is-error' : ''}`}
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <span className="field__error">{formErrors.email || ''}</span>
                </div>

                <div className="field">
                  <label className="field__label" htmlFor="auth-pass">
                    Password
                  </label>
                  <div className="password-wrap">
                    <input
                      className={`input ${formErrors.password ? 'is-error' : ''}`}
                      id="auth-pass"
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      id="auth-pass-toggle"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPass((v) => !v)}
                    >
                      <Icon name={showPass ? 'eyeOff' : 'eye'} size={16} />
                    </button>
                  </div>
                  <span className="field__error">{formErrors.password || ''}</span>
                </div>

                <button type="submit" className="btn btn--primary btn--full mt-4">
                  {activeTab === 'login'
                    ? 'Sign In'
                    : `Register as ${registerRole === 'seller' ? 'Seller' : 'Customer'}`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
