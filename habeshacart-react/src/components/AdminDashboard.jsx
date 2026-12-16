import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatETB } from '../utils/format.js';
import Icon from './Icon.jsx';
import MediaFrame from './MediaFrame.jsx';

function StatusBadge({ status }) {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'approved' || s === 'active' || s === 'delivered') {
    return <span className="badge badge--stock-in">{status}</span>;
  }
  if (s === 'rejected' || s === 'suspended' || s === 'cancelled') {
    return <span className="badge badge--stock-out">{status}</span>;
  }
  return <span className="badge badge--gold">{status}</span>;
}

export default function AdminDashboard({ activeTab, onChangeTab }) {
  const {
    currentUser,
    stores,
    users,
    allProducts,
    orders,
    categories,
    getPlatformReport,
    moderateSeller,
    moderateProduct,
    setUserStatus,
    updateOrderStatus,
    addCategory,
    removeCategory,
  } = useApp();
  const { showToast } = useToast();

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [orderStatusMap, setOrderStatusMap] = useState({});

  const pendingProducts = allProducts.filter((p) => p.status === 'pending');
  const report = getPlatformReport();

  function handleAddCategory(e) {
    e.preventDefault();
    const res = addCategory({ name: catName, description: catDesc });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    setCatName('');
    setCatDesc('');
    showToast(`Category "${res.category.name}" added.`, 'success');
  }

  return (
    <div className="portal-shell">
      <div className="portal-header">
        <div>
          <span className="badge badge--gold">Administrator Console · Platform Governance</span>
          <h2 className="portal-title">HabeshaCart Control Center</h2>
          <p className="portal-sub">
            Signed in as <strong>{currentUser.name}</strong> ({currentUser.email})
          </p>
        </div>
        <span className="badge badge--stock-in">Full Access</span>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'approvals' ? 'is-active' : ''}`}
          onClick={() => onChangeTab('approvals')}
        >
          Approvals (
          {stores.filter((s) => s.status === 'pending').length + pendingProducts.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'is-active' : ''}`}
          onClick={() => onChangeTab('users')}
        >
          Users ({users.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'transactions' ? 'is-active' : ''}`}
          onClick={() => onChangeTab('transactions')}
        >
          Transactions ({orders.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'reports' ? 'is-active' : ''}`}
          onClick={() => onChangeTab('reports')}
        >
          Categories &amp; Reports
        </button>
      </div>

      <div>
        {activeTab === 'approvals' ? (
          <>
            <div className="portal-section">
              <h3 className="portal-section__title">Seller Store Approvals</h3>
              <div className="portal-list">
                {stores.map((s) => (
                  <div key={s.id} className="portal-row">
                    <div className="portal-row__main">
                      <div className="flex-row gap-8">
                        <strong>{s.name}</strong>
                        <StatusBadge status={s.status} />
                      </div>
                      <p className="text-xs text-muted">
                        Owner: {s.ownerEmail} · {s.originCity}
                      </p>
                    </div>
                    <div className="portal-row__controls">
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={s.status === 'approved'}
                        onClick={() => {
                          const res = moderateSeller(s.id, 'approved');
                          if (!res.ok) showToast(res.error, 'error');
                          else showToast('Seller store marked approved.', 'success');
                        }}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={s.status === 'rejected'}
                        onClick={() => {
                          const res = moderateSeller(s.id, 'rejected');
                          if (!res.ok) showToast(res.error, 'error');
                          else showToast('Seller store marked rejected.', 'success');
                        }}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="portal-section mt-18">
              <h3 className="portal-section__title">
                Product Approvals ({pendingProducts.length} Pending)
              </h3>
              <div className="portal-list">
                {pendingProducts.length === 0 ? (
                  <p className="text-sm text-muted">
                    No pending seller product uploads. Sellers can upload products in Seller Studio
                    to test moderation.
                  </p>
                ) : (
                  pendingProducts.map((p) => (
                    <div key={p.id} className="portal-row">
                      <div className="portal-row__thumb">
                        <MediaFrame
                          image={p.image}
                          alt={p.name}
                          label=""
                          frameClass="media-frame--square"
                        />
                      </div>
                      <div className="portal-row__main">
                        <div className="flex-row gap-8">
                          <strong>{p.name}</strong>
                          <StatusBadge status={p.status} />
                        </div>
                        <p className="text-xs text-muted">
                          {p.seller} · {formatETB(p.price)} · Stock: {p.stock}
                        </p>
                      </div>
                      <div className="portal-row__controls">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => {
                            const res = moderateProduct(p.id, 'approved');
                            if (!res.ok) showToast(res.error, 'error');
                            else showToast('Product approved.', 'success');
                          }}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => {
                            const res = moderateProduct(p.id, 'rejected');
                            if (!res.ok) showToast(res.error, 'error');
                            else showToast('Product rejected.', 'success');
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        ) : activeTab === 'users' ? (
          <div className="portal-section">
            <h3 className="portal-section__title">Manage Customers, Sellers &amp; Staff</h3>
            <div className="portal-list">
              {users.map((u) => (
                <div key={u.id} className="portal-row">
                  <div className="portal-row__main">
                    <div className="flex-row gap-8">
                      <strong>{u.name}</strong>
                      <span className="badge">{u.role.toUpperCase()}</span>
                      <StatusBadge status={u.status} />
                    </div>
                    <p className="text-xs text-muted">
                      {u.email} · {u.phone || ''}
                    </p>
                  </div>
                  <div className="portal-row__controls">
                    {u.id === currentUser.id ? (
                      <span className="text-xs text-muted">Current Session</span>
                    ) : u.status === 'suspended' ? (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => {
                          const res = setUserStatus(u.id, 'active');
                          if (!res.ok) showToast(res.error, 'error');
                          else showToast('User account set to active.', 'success');
                        }}
                      >
                        Activate
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => {
                          const res = setUserStatus(u.id, 'suspended');
                          if (!res.ok) showToast(res.error, 'error');
                          else showToast('User account set to suspended.', 'success');
                        }}
                      >
                        Suspend
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === 'transactions' ? (
          <div className="portal-section">
            <h3 className="portal-section__title">Monitor Platform Transactions</h3>
            <div className="portal-list">
              {orders.map((ord) => {
                const selectedSt = orderStatusMap[ord.orderId] || ord.status;
                return (
                  <div key={ord.orderId} className="portal-row">
                    <div className="portal-row__main">
                      <div className="flex-row gap-8">
                        <strong>{ord.orderId}</strong>
                        <StatusBadge status={ord.status} />
                        <span className="fw-700 text-primary">{formatETB(ord.total)}</span>
                      </div>
                      <p className="text-xs text-muted">
                        {ord.buyerName || 'Customer'} ({ord.buyerEmail || 'demo'}) ·{' '}
                        {ord.paymentMethod} · {ord.date}
                      </p>
                      <p className="text-xs text-subtle">
                        {(ord.items || []).map((it) => `${it.name} × ${it.quantity}`).join(', ')}
                      </p>
                    </div>
                    <div className="portal-row__controls">
                      <select
                        className="select select--compact"
                        value={selectedSt}
                        onChange={(e) =>
                          setOrderStatusMap((prev) => ({
                            ...prev,
                            [ord.orderId]: e.target.value,
                          }))
                        }
                      >
                        {['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          )
                        )}
                      </select>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => {
                          const res = updateOrderStatus(ord.orderId, selectedSt);
                          if (!res.ok) showToast(res.error, 'error');
                          else
                            showToast(`Order ${ord.orderId} updated to ${selectedSt}.`, 'success');
                        }}
                      >
                        Set
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            <div className="portal-kpis">
              <div className="portal-kpi">
                <span>Total Revenue</span>
                <strong>{formatETB(report?.totalRevenue || 0)}</strong>
              </div>
              <div className="portal-kpi">
                <span>Orders</span>
                <strong>{report?.totalOrders || 0}</strong>
              </div>
              <div className="portal-kpi">
                <span>Customers / Sellers</span>
                <strong>
                  {report?.customerCount || 0} / {report?.sellerCount || 0}
                </strong>
              </div>
              <div className="portal-kpi">
                <span>Live / Pending Items</span>
                <strong>
                  {report?.approvedProducts || 0} / {report?.pendingProducts || 0}
                </strong>
              </div>
            </div>

            <div className="portal-section mt-16">
              <h3 className="portal-section__title">Manage Categories</h3>
              <form
                id="hc-admin-cat-form"
                className="portal-form mb-12"
                onSubmit={handleAddCategory}
              >
                <div className="portal-grid-3">
                  <input
                    className="input"
                    id="ac-name"
                    type="text"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    required
                  />
                  <input
                    className="input"
                    id="ac-desc"
                    type="text"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                  />
                  <button type="submit" className="btn btn--primary btn--sm">
                    Add Category
                  </button>
                </div>
              </form>

              <div className="portal-list">
                {categories.map((c) => {
                  const itemCount =
                    report?.categoryBreakdown.find((b) => b.slug === c.slug)?.count || 0;
                  return (
                    <div key={c.slug} className="portal-row">
                      <div className="portal-row__main">
                        <strong>{c.name}</strong>
                        <span className="text-xs text-muted ml-8">{itemCount} live products</span>
                      </div>
                      <div className="portal-row__controls">
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          disabled={itemCount > 0}
                          title={itemCount > 0 ? 'Category has active products' : undefined}
                          onClick={() => {
                            const res = removeCategory(c.slug);
                            if (!res.ok) showToast(res.error, 'error');
                            else showToast('Category removed.', 'success');
                          }}
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
