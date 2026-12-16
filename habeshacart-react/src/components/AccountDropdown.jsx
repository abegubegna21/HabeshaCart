import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Icon from './Icon.jsx';

export default function AccountDropdown({ isOpen, onClose }) {
  const {
    ROLES,
    ROLE_LABELS,
    currentUser,
    openAccountModal,
    openCartDrawer,
    openSellerPortal,
    openAdminPortal,
    logoutUser,
  } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();

  function runAndClose(fn) {
    onClose();
    fn();
  }

  return (
    <div
      className={`account-dropdown ${isOpen ? 'is-open' : ''}`}
      id="hc-account-dropdown"
      aria-hidden={!isOpen}
    >
      {!currentUser.loggedIn ? (
        <>
          <button
            type="button"
            className="account-dropdown__signin"
            onClick={() => runAndClose(() => openAccountModal({ tab: 'login' }))}
          >
            Sign in
          </button>
          <button
            type="button"
            className="account-dropdown__register"
            onClick={() =>
              runAndClose(() => openAccountModal({ tab: 'register', role: ROLES.CUSTOMER }))
            }
          >
            Register
          </button>
          <div className="account-dropdown__divider" />
          <button
            type="button"
            className="account-dropdown__item"
            onClick={() =>
              runAndClose(() => openAccountModal({ tab: 'login', role: ROLES.CUSTOMER }))
            }
          >
            <Icon name="package" size={16} /> <span>My Orders</span>
          </button>
          <button
            type="button"
            className="account-dropdown__item"
            onClick={() => runAndClose(() => navigate('/wishlist'))}
          >
            <Icon name="heart" size={16} /> <span>Wish List</span>
          </button>
          <button
            type="button"
            className="account-dropdown__item"
            onClick={() => runAndClose(openCartDrawer)}
          >
            <Icon name="bag" size={16} /> <span>Shopping Bag</span>
          </button>
        </>
      ) : (
        <>
          <div className="account-dropdown__user">
            <div>
              <span className={`role-pill role-pill--${currentUser.role}`}>
                {ROLE_LABELS[currentUser.role] || 'Customer'}
              </span>
              <div className="account-dropdown__user-name">{currentUser.name}</div>
              <div className="account-dropdown__user-email">{currentUser.email}</div>
            </div>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() =>
                runAndClose(() => {
                  logoutUser();
                  showToast('Signed out.', 'success');
                })
              }
            >
              Sign out
            </button>
          </div>
          <div className="account-dropdown__divider" />

          {currentUser.role === ROLES.CUSTOMER ? (
            <>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(() => openAccountModal())}
              >
                <Icon name="package" size={16} /> <span>My Orders</span>
              </button>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(() => navigate('/wishlist'))}
              >
                <Icon name="heart" size={16} /> <span>Wish List</span>
              </button>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(openCartDrawer)}
              >
                <Icon name="bag" size={16} /> <span>Shopping Bag</span>
              </button>
            </>
          ) : null}

          {currentUser.role === ROLES.SELLER ? (
            <>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(() => openSellerPortal('store'))}
              >
                <Icon name="home" size={16} /> <span>My Store</span>
              </button>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(() => openSellerPortal('products'))}
              >
                <Icon name="package" size={16} /> <span>Products &amp; Upload</span>
              </button>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(() => openSellerPortal('orders'))}
              >
                <Icon name="truck" size={16} /> <span>Customer Orders</span>
              </button>
            </>
          ) : null}

          {currentUser.role === ROLES.ADMIN ? (
            <>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(() => openAdminPortal('approvals'))}
              >
                <Icon name="shield" size={16} /> <span>Approvals &amp; Users</span>
              </button>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(() => openAdminPortal('transactions'))}
              >
                <Icon name="sliders" size={16} /> <span>Transactions</span>
              </button>
              <button
                type="button"
                className="account-dropdown__item"
                onClick={() => runAndClose(() => openAdminPortal('reports'))}
              >
                <Icon name="grid" size={16} /> <span>Categories &amp; Reports</span>
              </button>
            </>
          ) : null}

          <div className="account-dropdown__divider" />
          <button
            type="button"
            className="account-dropdown__item account-dropdown__item--muted"
            onClick={() => runAndClose(() => openAccountModal())}
          >
            <Icon name="user" size={16} /> <span>My Account</span>
          </button>
        </>
      )}
    </div>
  );
}
