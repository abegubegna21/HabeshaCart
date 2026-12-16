import { useApp } from '../context/AppContext.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import Icon from './Icon.jsx';
import SellerDashboard from './SellerDashboard.jsx';

export default function RolePortalModal() {
  const { portalModalState, closePortalModal, setPortalTab } = useApp();
  const isOpen = portalModalState.isOpen;

  return (
    <div
      className={`modal ${isOpen ? 'is-open' : ''}`}
      id="hc-portal-modal"
      aria-hidden={!isOpen}
      role="dialog"
      aria-modal="true"
      aria-label="Role Workspace"
    >
      <div className="modal__backdrop" onClick={closePortalModal} />
      <div className="modal__dialog modal__dialog--lg">
        <button
          type="button"
          className="modal__close"
          aria-label="Close workspace"
          onClick={closePortalModal}
        >
          <Icon name="x" size={18} />
        </button>

        <div id="hc-portal-body">
          {isOpen && portalModalState.type === 'seller' ? (
            <SellerDashboard activeTab={portalModalState.tab} onChangeTab={setPortalTab} />
          ) : null}
          {isOpen && portalModalState.type === 'admin' ? (
            <AdminDashboard activeTab={portalModalState.tab} onChangeTab={setPortalTab} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
