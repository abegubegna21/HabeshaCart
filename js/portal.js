/**
 * HabeshaCart Role Workspaces Module
 * Renders the Seller Studio (Vendor) and Admin Console (Administrator) modals
 * with strict role-based access enforcement.
 */

import { getAllProducts, getCategories } from './products.js';
import {
  ROLES,
  addCategory,
  deleteSellerProduct,
  getAllOrders,
  getAllStores,
  getAllUsers,
  getCurrentUser,
  getPlatformReport,
  getSellerOrders,
  getSellerProducts,
  getSellerStore,
  moderateProduct,
  moderateSeller,
  removeCategory,
  saveSellerStore,
  setUserStatus,
  updateOrderStatus,
  updateSellerProduct,
  uploadSellerProduct,
} from './roles.js';
import { escapeHTML, formatETB, icon, renderMediaFrame, showToast } from './utils.js';

function statusBadge(status) {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'approved' || s === 'active' || s === 'delivered') {
    return `<span class="badge badge--stock-in">${escapeHTML(status)}</span>`;
  }
  if (s === 'rejected' || s === 'suspended' || s === 'cancelled') {
    return `<span class="badge badge--stock-out">${escapeHTML(status)}</span>`;
  }
  return `<span class="badge badge--gold">${escapeHTML(status)}</span>`;
}

function openPortalModal() {
  const modal = document.getElementById('hc-portal-modal');
  if (!modal) return;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

/* ==========================================================================
   Seller (Vendor) Studio
   ========================================================================== */
export function openSellerPortal(initialTab = 'store') {
  const user = getCurrentUser();
  if (!user.loggedIn || user.role !== ROLES.SELLER) {
    showToast('Seller access required. Please sign in as a Seller.', 'warning');
    window.dispatchEvent(new CustomEvent('hc:open-auth', { detail: { role: 'seller', tab: 'login' } }));
    return;
  }

  const body = document.getElementById('hc-portal-body');
  if (!body) return;

  let activeTab = initialTab;
  let uploadedImageDataUrl = '';

  function render() {
    const store = getSellerStore(user);
    const myProducts = getSellerProducts(user);
    const myOrders = getSellerOrders(user);
    const categories = getCategories();

    body.innerHTML = `
      <div class="portal-shell">
        <div class="portal-header">
          <div>
            <span class="badge badge--gold">Seller Studio · Vendor Workspace</span>
            <h2 class="portal-title">${escapeHTML(store?.name || `${user.name}'s Store`)}</h2>
            <p class="portal-sub">Signed in as <strong>${escapeHTML(user.name)}</strong> (${escapeHTML(user.email)})</p>
          </div>
          <div>
            ${store ? statusBadge(store.status) : `<span class="badge badge--stock-low">No Store Yet</span>`}
          </div>
        </div>

        <div class="tabs">
          <button type="button" class="tab-btn ${activeTab === 'store' ? 'is-active' : ''}" data-seller-tab="store">My Store</button>
          <button type="button" class="tab-btn ${activeTab === 'products' ? 'is-active' : ''}" data-seller-tab="products">Products &amp; Upload (${myProducts.length})</button>
          <button type="button" class="tab-btn ${activeTab === 'orders' ? 'is-active' : ''}" data-seller-tab="orders">Customer Orders (${myOrders.length})</button>
        </div>

        <div id="hc-seller-tab-content">
          ${
            activeTab === 'store'
              ? `
            <form id="hc-seller-store-form" class="portal-form">
              <div class="portal-grid-2">
                <div class="field">
                  <label class="field__label" for="ss-name">Store Name</label>
                  <input class="input" id="ss-name" type="text" value="${escapeHTML(store?.name || '')}" placeholder="e.g. Addis Heritage Crafts" required>
                </div>
                <div class="field">
                  <label class="field__label" for="ss-city">Origin City</label>
                  <input class="input" id="ss-city" type="text" value="${escapeHTML(store?.originCity || 'Addis Ababa')}" placeholder="e.g. Addis Ababa, Hawassa" required>
                </div>
              </div>
              <div class="field">
                <label class="field__label" for="ss-category">Primary Category</label>
                <select class="select" id="ss-category">
                  ${categories
                    .map(
                      (c) =>
                        `<option value="${escapeHTML(c.slug)}" ${store?.category === c.slug ? 'selected' : ''}>${escapeHTML(c.name)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="field">
                <label class="field__label" for="ss-desc">Store Description</label>
                <textarea class="textarea" id="ss-desc" rows="2" placeholder="Describe what your store makes or sells...">${escapeHTML(store?.description || '')}</textarea>
              </div>
              ${
                store?.status === 'pending'
                  ? `<p class="portal-notice">Your store is pending Administrator approval. An Admin can approve it in Admin Console → Approvals.</p>`
                  : store?.status === 'rejected'
                  ? `<p class="portal-notice portal-notice--danger">Your store application was rejected. Update your details or contact support.</p>`
                  : ''
              }
              <div>
                <button type="submit" class="btn btn--primary">${store ? 'Save Store Settings' : 'Create Store'}</button>
              </div>
            </form>
          `
              : activeTab === 'products'
              ? `
            <div class="portal-section">
              <h3 class="portal-section__title">Upload New Product</h3>
              ${
                !store || store.status !== 'approved'
                  ? `<p class="portal-notice">Create an approved store first before uploading new products (${store ? `current status: ${escapeHTML(store.status)}` : 'no store created'}).</p>`
                  : `
                <form id="hc-seller-upload-form" class="portal-form">
                  <div class="portal-grid-2">
                    <div class="field">
                      <label class="field__label" for="sp-name">Product Name</label>
                      <input class="input" id="sp-name" type="text" placeholder="e.g. Handwoven Netela Scarf" required>
                    </div>
                    <div class="field">
                      <label class="field__label" for="sp-cat">Category</label>
                      <select class="select" id="sp-cat">
                        ${categories
                          .map((c) => `<option value="${escapeHTML(c.slug)}">${escapeHTML(c.name)}</option>`)
                          .join('')}
                      </select>
                    </div>
                  </div>
                  <div class="portal-grid-3">
                    <div class="field">
                      <label class="field__label" for="sp-price">Price (ETB)</label>
                      <input class="input" id="sp-price" type="number" min="1" placeholder="2500" required>
                    </div>
                    <div class="field">
                      <label class="field__label" for="sp-prev">Old Price (Optional)</label>
                      <input class="input" id="sp-prev" type="number" min="1" placeholder="3000">
                    </div>
                    <div class="field">
                      <label class="field__label" for="sp-stock">Stock Quantity</label>
                      <input class="input" id="sp-stock" type="number" min="0" value="10" required>
                    </div>
                  </div>
                  <div class="field">
                    <label class="field__label" for="sp-desc">One-Line Description</label>
                    <input class="input" id="sp-desc" type="text" placeholder="Short summary shown on product cards" required>
                  </div>
                  <div class="portal-grid-2">
                    <div class="field">
                      <label class="field__label" for="sp-file">Upload Product Image</label>
                      <input class="input" id="sp-file" type="file" accept="image/*">
                    </div>
                    <div class="field">
                      <label class="field__label" for="sp-img-path">Or Existing Image Path / URL</label>
                      <input class="input" id="sp-img-path" type="text" value="assets/images/products/habesha-kemis-2.jpg" placeholder="assets/images/products/...">
                    </div>
                  </div>
                  <div>
                    <button type="submit" class="btn btn--primary">Upload Product (Requires Admin Approval)</button>
                  </div>
                </form>
              `
              }
            </div>

            <div class="portal-section" style="margin-top:18px;">
              <h3 class="portal-section__title">Manage Store Inventory, Prices &amp; Stock</h3>
              <div class="portal-list">
                ${
                  myProducts.length === 0
                    ? `<p style="font-size:0.86rem; color:var(--color-text-muted);">No products in your store yet.</p>`
                    : myProducts
                        .map(
                          (p) => `
                  <div class="portal-row" data-seller-prod="${p.id}">
                    <div class="portal-row__thumb">
                      ${renderMediaFrame({
                        image: p.image,
                        alt: p.name,
                        label: '',
                        frameClass: 'media-frame--square',
                        imageFit: p.imageFit || 'cover',
                      })}
                    </div>
                    <div class="portal-row__main">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>${escapeHTML(p.name)}</strong>
                        ${statusBadge(p.status)}
                      </div>
                      <p style="font-size:0.78rem; color:var(--color-text-muted);">${escapeHTML(p.description)}</p>
                    </div>
                    <div class="portal-row__controls">
                      <label class="portal-inline-field">
                        <span>ETB</span>
                        <input type="number" class="input input--compact" data-edit-price="${p.id}" value="${p.price}" min="1">
                      </label>
                      <label class="portal-inline-field">
                        <span>Qty</span>
                        <input type="number" class="input input--compact" data-edit-stock="${p.id}" value="${p.stock}" min="0">
                      </label>
                      <button type="button" class="btn btn--outline btn--sm" data-save-prod="${p.id}">Save</button>
                      <button type="button" class="btn btn--ghost btn--sm" data-del-prod="${p.id}" aria-label="Delete product">${icon('trash', 15)}</button>
                    </div>
                  </div>
                `
                        )
                        .join('')
                }
              </div>
            </div>
          `
              : `
            <div class="portal-section">
              <h3 class="portal-section__title">Process Customer Orders</h3>
              <div class="portal-list">
                ${
                  myOrders.length === 0
                    ? `<p style="font-size:0.86rem; color:var(--color-text-muted);">No customer orders for your store yet.</p>`
                    : myOrders
                        .map(
                          (ord) => `
                  <div class="portal-row">
                    <div class="portal-row__main">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>${escapeHTML(ord.orderId)}</strong>
                        ${statusBadge(ord.status)}
                        <span style="font-weight:700; color:var(--color-primary);">${formatETB(ord.total)}</span>
                      </div>
                      <p style="font-size:0.8rem; color:var(--color-text-muted); margin-top:2px;">
                        Buyer: ${escapeHTML(ord.buyerName || 'Customer')} · ${escapeHTML(ord.city || '')} · ${escapeHTML(ord.date)}
                      </p>
                      <p style="font-size:0.78rem; color:var(--color-text-subtle); margin-top:4px;">
                        ${(ord.items || []).map((it) => `${escapeHTML(it.name)} × ${it.quantity}`).join(', ')}
                      </p>
                    </div>
                    <div class="portal-row__controls">
                      <select class="select select--compact" data-order-status="${escapeHTML(ord.orderId)}">
                        ${['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
                          .map((st) => `<option value="${st}" ${ord.status === st ? 'selected' : ''}>${st}</option>`)
                          .join('')}
                      </select>
                      <button type="button" class="btn btn--primary btn--sm" data-update-order="${escapeHTML(ord.orderId)}">Update</button>
                    </div>
                  </div>
                `
                        )
                        .join('')
                }
              </div>
            </div>
          `
          }
        </div>
      </div>
    `;

    body.querySelectorAll('[data-seller-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.sellerTab;
        render();
      });
    });

    document.getElementById('hc-seller-store-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = saveSellerStore({
        name: document.getElementById('ss-name').value,
        originCity: document.getElementById('ss-city').value,
        category: document.getElementById('ss-category').value,
        description: document.getElementById('ss-desc').value,
      });
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      showToast('Seller store saved!', 'success');
      render();
    });

    document.getElementById('sp-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        uploadedImageDataUrl = typeof reader.result === 'string' ? reader.result : '';
        showToast(`Loaded image "${file.name}".`, 'success', 2000);
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('hc-seller-upload-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = uploadSellerProduct({
        name: document.getElementById('sp-name').value,
        category: document.getElementById('sp-cat').value,
        price: document.getElementById('sp-price').value,
        previousPrice: document.getElementById('sp-prev').value,
        stock: document.getElementById('sp-stock').value,
        description: document.getElementById('sp-desc').value,
        image: uploadedImageDataUrl || document.getElementById('sp-img-path').value.trim(),
      });
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      uploadedImageDataUrl = '';
      showToast('Product uploaded! Submitted for Administrator approval.', 'success');
      render();
    });

    body.querySelectorAll('[data-save-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.saveProd;
        const price = body.querySelector(`[data-edit-price="${id}"]`)?.value;
        const stock = body.querySelector(`[data-edit-stock="${id}"]`)?.value;
        const res = updateSellerProduct(id, { price, stock });
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast('Product price & stock updated.', 'success');
          render();
        }
      });
    });

    body.querySelectorAll('[data-del-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = deleteSellerProduct(btn.dataset.delProd);
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast('Product removed from store.', 'success');
          render();
        }
      });
    });

    body.querySelectorAll('[data-update-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orderId = btn.dataset.updateOrder;
        const nextStatus = body.querySelector(`[data-order-status="${orderId}"]`)?.value;
        const res = updateOrderStatus(orderId, nextStatus);
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast(`Order ${orderId} updated to ${nextStatus}.`, 'success');
          render();
        }
      });
    });
  }

  render();
  openPortalModal();
}

/* ==========================================================================
   Administrator Console
   ========================================================================== */
export function openAdminPortal(initialTab = 'approvals') {
  const user = getCurrentUser();
  if (!user.loggedIn || user.role !== ROLES.ADMIN) {
    showToast('Administrator access required.', 'error');
    window.dispatchEvent(new CustomEvent('hc:open-auth', { detail: { role: 'admin', tab: 'login' } }));
    return;
  }

  const body = document.getElementById('hc-portal-body');
  if (!body) return;

  let activeTab = initialTab;

  function render() {
    const stores = getAllStores();
    const users = getAllUsers();
    const allProducts = getAllProducts();
    const pendingProducts = allProducts.filter((p) => p.status === 'pending');
    const orders = getAllOrders();
    const categories = getCategories();
    const report = getPlatformReport();

    body.innerHTML = `
      <div class="portal-shell">
        <div class="portal-header">
          <div>
            <span class="badge badge--gold">Administrator Console · Platform Governance</span>
            <h2 class="portal-title">HabeshaCart Control Center</h2>
            <p class="portal-sub">Signed in as <strong>${escapeHTML(user.name)}</strong> (${escapeHTML(user.email)})</p>
          </div>
          <span class="badge badge--stock-in">Full Access</span>
        </div>

        <div class="tabs">
          <button type="button" class="tab-btn ${activeTab === 'approvals' ? 'is-active' : ''}" data-admin-tab="approvals">
            Approvals (${stores.filter((s) => s.status === 'pending').length + pendingProducts.length})
          </button>
          <button type="button" class="tab-btn ${activeTab === 'users' ? 'is-active' : ''}" data-admin-tab="users">Users (${users.length})</button>
          <button type="button" class="tab-btn ${activeTab === 'transactions' ? 'is-active' : ''}" data-admin-tab="transactions">Transactions (${orders.length})</button>
          <button type="button" class="tab-btn ${activeTab === 'reports' ? 'is-active' : ''}" data-admin-tab="reports">Categories &amp; Reports</button>
        </div>

        <div>
          ${
            activeTab === 'approvals'
              ? `
            <div class="portal-section">
              <h3 class="portal-section__title">Seller Store Approvals</h3>
              <div class="portal-list">
                ${stores
                  .map(
                    (s) => `
                  <div class="portal-row">
                    <div class="portal-row__main">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>${escapeHTML(s.name)}</strong>
                        ${statusBadge(s.status)}
                      </div>
                      <p style="font-size:0.79rem; color:var(--color-text-muted);">
                        Owner: ${escapeHTML(s.ownerEmail)} · ${escapeHTML(s.originCity)}
                      </p>
                    </div>
                    <div class="portal-row__controls">
                      <button type="button" class="btn btn--primary btn--sm" data-mod-seller="${s.id}" data-decision="approved" ${s.status === 'approved' ? 'disabled' : ''}>Approve</button>
                      <button type="button" class="btn btn--outline btn--sm" data-mod-seller="${s.id}" data-decision="rejected" ${s.status === 'rejected' ? 'disabled' : ''}>Reject</button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="portal-section" style="margin-top:18px;">
              <h3 class="portal-section__title">Product Approvals (${pendingProducts.length} Pending)</h3>
              <div class="portal-list">
                ${
                  pendingProducts.length === 0
                    ? `<p style="font-size:0.85rem; color:var(--color-text-muted);">No pending seller product uploads. Sellers can upload products in Seller Studio to test moderation.</p>`
                    : pendingProducts
                        .map(
                          (p) => `
                  <div class="portal-row">
                    <div class="portal-row__thumb">
                      ${renderMediaFrame({
                        image: p.image,
                        alt: p.name,
                        label: '',
                        frameClass: 'media-frame--square',
                      })}
                    </div>
                    <div class="portal-row__main">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>${escapeHTML(p.name)}</strong>
                        ${statusBadge(p.status)}
                      </div>
                      <p style="font-size:0.79rem; color:var(--color-text-muted);">
                        ${escapeHTML(p.seller)} · ${formatETB(p.price)} · Stock: ${p.stock}
                      </p>
                    </div>
                    <div class="portal-row__controls">
                      <button type="button" class="btn btn--primary btn--sm" data-mod-prod="${p.id}" data-decision="approved">Approve</button>
                      <button type="button" class="btn btn--outline btn--sm" data-mod-prod="${p.id}" data-decision="rejected">Reject</button>
                    </div>
                  </div>
                `
                        )
                        .join('')
                }
              </div>
            </div>
          `
              : activeTab === 'users'
              ? `
            <div class="portal-section">
              <h3 class="portal-section__title">Manage Customers, Sellers &amp; Staff</h3>
              <div class="portal-list">
                ${users
                  .map(
                    (u) => `
                  <div class="portal-row">
                    <div class="portal-row__main">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>${escapeHTML(u.name)}</strong>
                        <span class="badge">${escapeHTML(u.role.toUpperCase())}</span>
                        ${statusBadge(u.status)}
                      </div>
                      <p style="font-size:0.79rem; color:var(--color-text-muted);">${escapeHTML(u.email)} · ${escapeHTML(u.phone || '')}</p>
                    </div>
                    <div class="portal-row__controls">
                      ${
                        u.id === user.id
                          ? `<span style="font-size:0.78rem; color:var(--color-text-muted);">Current Session</span>`
                          : u.status === 'suspended'
                          ? `<button type="button" class="btn btn--primary btn--sm" data-user-status="${u.id}" data-next="active">Activate</button>`
                          : `<button type="button" class="btn btn--outline btn--sm" data-user-status="${u.id}" data-next="suspended">Suspend</button>`
                      }
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : activeTab === 'transactions'
              ? `
            <div class="portal-section">
              <h3 class="portal-section__title">Monitor Platform Transactions</h3>
              <div class="portal-list">
                ${orders
                  .map(
                    (ord) => `
                  <div class="portal-row">
                    <div class="portal-row__main">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong>${escapeHTML(ord.orderId)}</strong>
                        ${statusBadge(ord.status)}
                        <span style="font-weight:700; color:var(--color-primary);">${formatETB(ord.total)}</span>
                      </div>
                      <p style="font-size:0.79rem; color:var(--color-text-muted);">
                        ${escapeHTML(ord.buyerName || 'Customer')} (${escapeHTML(ord.buyerEmail || 'demo')}) · ${escapeHTML(ord.paymentMethod)} · ${escapeHTML(ord.date)}
                      </p>
                      <p style="font-size:0.76rem; color:var(--color-text-subtle);">
                        ${(ord.items || []).map((it) => `${escapeHTML(it.name)} × ${it.quantity}`).join(', ')}
                      </p>
                    </div>
                    <div class="portal-row__controls">
                      <select class="select select--compact" data-admin-order-status="${escapeHTML(ord.orderId)}">
                        ${['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
                          .map((st) => `<option value="${st}" ${ord.status === st ? 'selected' : ''}>${st}</option>`)
                          .join('')}
                      </select>
                      <button type="button" class="btn btn--outline btn--sm" data-admin-save-order="${escapeHTML(ord.orderId)}">Set</button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : `
            <div class="portal-kpis">
              <div class="portal-kpi">
                <span>Total Revenue</span>
                <strong>${formatETB(report?.totalRevenue || 0)}</strong>
              </div>
              <div class="portal-kpi">
                <span>Orders</span>
                <strong>${report?.totalOrders || 0}</strong>
              </div>
              <div class="portal-kpi">
                <span>Customers / Sellers</span>
                <strong>${report?.customerCount || 0} / ${report?.sellerCount || 0}</strong>
              </div>
              <div class="portal-kpi">
                <span>Live / Pending Items</span>
                <strong>${report?.approvedProducts || 0} / ${report?.pendingProducts || 0}</strong>
              </div>
            </div>

            <div class="portal-section" style="margin-top:16px;">
              <h3 class="portal-section__title">Manage Categories</h3>
              <form id="hc-admin-cat-form" class="portal-form" style="margin-bottom:12px;">
                <div class="portal-grid-3">
                  <input class="input" id="ac-name" type="text" placeholder="New category name" required>
                  <input class="input" id="ac-desc" type="text" placeholder="Short description">
                  <button type="submit" class="btn btn--primary btn--sm">Add Category</button>
                </div>
              </form>
              <div class="portal-list">
                ${categories
                  .map((c) => {
                    const itemCount =
                      report?.categoryBreakdown.find((b) => b.slug === c.slug)?.count || 0;
                    return `
                  <div class="portal-row">
                    <div class="portal-row__main">
                      <strong>${escapeHTML(c.name)}</strong>
                      <span style="font-size:0.78rem; color:var(--color-text-muted); margin-left:8px;">${itemCount} live products</span>
                    </div>
                    <div class="portal-row__controls">
                      <button type="button" class="btn btn--ghost btn--sm" data-del-cat="${escapeHTML(c.slug)}" ${itemCount > 0 ? 'disabled title="Category has active products"' : ''}>
                        ${icon('trash', 15)}
                      </button>
                    </div>
                  </div>
                `;
                  })
                  .join('')}
              </div>
            </div>
          `
          }
        </div>
      </div>
    `;

    body.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.adminTab;
        render();
      });
    });

    body.querySelectorAll('[data-mod-seller]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = moderateSeller(btn.dataset.modSeller, btn.dataset.decision);
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast(`Seller store marked ${btn.dataset.decision}.`, 'success');
          render();
        }
      });
    });

    body.querySelectorAll('[data-mod-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = moderateProduct(btn.dataset.modProd, btn.dataset.decision);
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast(`Product ${btn.dataset.decision}.`, 'success');
          render();
        }
      });
    });

    body.querySelectorAll('[data-user-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = setUserStatus(btn.dataset.userStatus, btn.dataset.next);
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast(`User account set to ${btn.dataset.next}.`, 'success');
          render();
        }
      });
    });

    body.querySelectorAll('[data-admin-save-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.adminSaveOrder;
        const st = body.querySelector(`[data-admin-order-status="${id}"]`)?.value;
        const res = updateOrderStatus(id, st);
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast(`Order ${id} updated to ${st}.`, 'success');
          render();
        }
      });
    });

    document.getElementById('hc-admin-cat-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const res = addCategory({
        name: document.getElementById('ac-name').value,
        description: document.getElementById('ac-desc').value,
      });
      if (!res.ok) showToast(res.error, 'error');
      else {
        showToast(`Category "${res.category.name}" added.`, 'success');
        render();
      }
    });

    body.querySelectorAll('[data-del-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = removeCategory(btn.dataset.delCat);
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast('Category removed.', 'success');
          render();
        }
      });
    });
  }

  render();
  openPortalModal();
}
