import { useEffect, useState } from 'react';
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

export default function SellerDashboard({ activeTab, onChangeTab }) {
  const {
    currentUser,
    categories,
    getSellerStore,
    saveSellerStore,
    getSellerProducts,
    uploadSellerProduct,
    updateSellerProduct,
    deleteSellerProduct,
    getSellerOrders,
    updateOrderStatus,
  } = useApp();
  const { showToast } = useToast();

  const store = getSellerStore(currentUser);
  const myProducts = getSellerProducts(currentUser);
  const myOrders = getSellerOrders(currentUser);

  // Store Form State
  const [storeName, setStoreName] = useState(store?.name || '');
  const [originCity, setOriginCity] = useState(store?.originCity || 'Addis Ababa');
  const [storeCat, setStoreCat] = useState(
    store?.category || categories[0]?.slug || 'fashion-clothing'
  );
  const [storeDesc, setStoreDesc] = useState(store?.description || '');

  // Product Upload State
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState(categories[0]?.slug || 'fashion-clothing');
  const [prodPrice, setProdPrice] = useState('');
  const [prodPrev, setProdPrev] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImgPath, setProdImgPath] = useState('assets/images/products/habesha-kemis-2.jpg');
  const [uploadedImageDataUrl, setUploadedImageDataUrl] = useState('');

  // Inline Edit Maps for Inventory & Orders
  const [editValues, setEditValues] = useState({});
  const [orderStatusMap, setOrderStatusMap] = useState({});

  useEffect(() => {
    setStoreName(store?.name || '');
    setOriginCity(store?.originCity || 'Addis Ababa');
    setStoreCat(store?.category || categories[0]?.slug || 'fashion-clothing');
    setStoreDesc(store?.description || '');
  }, [store?.id, store?.name, store?.originCity, store?.category, store?.description]);

  function handleSaveStore(e) {
    e.preventDefault();
    const res = saveSellerStore({
      name: storeName,
      originCity,
      category: storeCat,
      description: storeDesc,
    });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast('Seller store saved!', 'success');
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setUploadedImageDataUrl(dataUrl);
      showToast(`Loaded image "${file.name}".`, 'success', 2000);
    };
    reader.readAsDataURL(file);
  }

  function handleUploadProduct(e) {
    e.preventDefault();
    const res = uploadSellerProduct({
      name: prodName,
      category: prodCat,
      price: prodPrice,
      previousPrice: prodPrev,
      stock: prodStock,
      description: prodDesc,
      image: uploadedImageDataUrl || prodImgPath.trim(),
    });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    setProdName('');
    setProdPrice('');
    setProdPrev('');
    setProdStock('10');
    setProdDesc('');
    setUploadedImageDataUrl('');
    showToast('Product uploaded! Submitted for Administrator approval.', 'success');
  }

  function getEditedProduct(p) {
    return editValues[p.id] || { price: p.price, stock: p.stock };
  }

  function setProductField(id, field, val, fallbackProd) {
    setEditValues((prev) => ({
      ...prev,
      [id]: {
        price: prev[id]?.price ?? fallbackProd.price,
        stock: prev[id]?.stock ?? fallbackProd.stock,
        [field]: val,
      },
    }));
  }

  return (
    <div className="portal-shell">
      <div className="portal-header">
        <div>
          <span className="badge badge--gold">Seller Studio · Vendor Workspace</span>
          <h2 className="portal-title">{store?.name || `${currentUser.name}'s Store`}</h2>
          <p className="portal-sub">
            Signed in as <strong>{currentUser.name}</strong> ({currentUser.email})
          </p>
        </div>
        <div>
          {store ? (
            <StatusBadge status={store.status} />
          ) : (
            <span className="badge badge--stock-low">No Store Yet</span>
          )}
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'store' ? 'is-active' : ''}`}
          onClick={() => onChangeTab('store')}
        >
          My Store
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'products' ? 'is-active' : ''}`}
          onClick={() => onChangeTab('products')}
        >
          Products &amp; Upload ({myProducts.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'orders' ? 'is-active' : ''}`}
          onClick={() => onChangeTab('orders')}
        >
          Customer Orders ({myOrders.length})
        </button>
      </div>

      <div id="hc-seller-tab-content">
        {activeTab === 'store' ? (
          <form id="hc-seller-store-form" className="portal-form" onSubmit={handleSaveStore}>
            <div className="portal-grid-2">
              <div className="field">
                <label className="field__label" htmlFor="ss-name">
                  Store Name
                </label>
                <input
                  className="input"
                  id="ss-name"
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="ss-city">
                  Origin City
                </label>
                <input
                  className="input"
                  id="ss-city"
                  type="text"
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="ss-category">
                Primary Category
              </label>
              <select
                className="select"
                id="ss-category"
                value={storeCat}
                onChange={(e) => setStoreCat(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="ss-desc">
                Store Description
              </label>
              <textarea
                className="textarea"
                id="ss-desc"
                rows={2}
                value={storeDesc}
                onChange={(e) => setStoreDesc(e.target.value)}
              />
            </div>

            {store?.status === 'pending' ? (
              <p className="portal-notice">
                Your store is pending Administrator approval. An Admin can approve it in Admin
                Console → Approvals.
              </p>
            ) : store?.status === 'rejected' ? (
              <p className="portal-notice portal-notice--danger">
                Your store application was rejected. Update your details or contact support.
              </p>
            ) : null}

            <div>
              <button type="submit" className="btn btn--primary">
                {store ? 'Save Store Settings' : 'Create Store'}
              </button>
            </div>
          </form>
        ) : activeTab === 'products' ? (
          <>
            <div className="portal-section">
              <h3 className="portal-section__title">Upload New Product</h3>
              {!store || store.status !== 'approved' ? (
                <p className="portal-notice">
                  Create an approved store first before uploading new products (
                  {store ? `current status: ${store.status}` : 'no store created'}).
                </p>
              ) : (
                <form
                  id="hc-seller-upload-form"
                  className="portal-form"
                  onSubmit={handleUploadProduct}
                >
                  <div className="portal-grid-2">
                    <div className="field">
                      <label className="field__label" htmlFor="sp-name">
                        Product Name
                      </label>
                      <input
                        className="input"
                        id="sp-name"
                        type="text"
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="sp-cat">
                        Category
                      </label>
                      <select
                        className="select"
                        id="sp-cat"
                        value={prodCat}
                        onChange={(e) => setProdCat(e.target.value)}
                      >
                        {categories.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="portal-grid-3">
                    <div className="field">
                      <label className="field__label" htmlFor="sp-price">
                        Price (ETB)
                      </label>
                      <input
                        className="input"
                        id="sp-price"
                        type="number"
                        min="1"
                        value={prodPrice}
                        onChange={(e) => setProdPrice(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="sp-prev">
                        Old Price (Optional)
                      </label>
                      <input
                        className="input"
                        id="sp-prev"
                        type="number"
                        min="1"
                        value={prodPrev}
                        onChange={(e) => setProdPrev(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="sp-stock">
                        Stock Quantity
                      </label>
                      <input
                        className="input"
                        id="sp-stock"
                        type="number"
                        min="0"
                        value={prodStock}
                        onChange={(e) => setProdStock(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label className="field__label" htmlFor="sp-desc">
                      One-Line Description
                    </label>
                    <input
                      className="input"
                      id="sp-desc"
                      type="text"
                      value={prodDesc}
                      onChange={(e) => setProdDesc(e.target.value)}
                      required
                    />
                  </div>

                  <div className="portal-grid-2">
                    <div className="field">
                      <label className="field__label" htmlFor="sp-file">
                        Upload Product Image
                      </label>
                      <input
                        className="input"
                        id="sp-file"
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                      />
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="sp-img-path">
                        Or Existing Image Path / URL
                      </label>
                      <input
                        className="input"
                        id="sp-img-path"
                        type="text"
                        value={prodImgPath}
                        onChange={(e) => setProdImgPath(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <button type="submit" className="btn btn--primary">
                      Upload Product (Requires Admin Approval)
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="portal-section mt-18">
              <h3 className="portal-section__title">Manage Store Inventory, Prices &amp; Stock</h3>
              <div className="portal-list">
                {myProducts.length === 0 ? (
                  <p className="text-sm text-muted">No products in your store yet.</p>
                ) : (
                  myProducts.map((p) => {
                    const edited = getEditedProduct(p);
                    return (
                      <div key={p.id} className="portal-row">
                        <div className="portal-row__thumb">
                          <MediaFrame
                            image={p.image}
                            alt={p.name}
                            label=""
                            frameClass="media-frame--square"
                            imageFit={p.imageFit || 'cover'}
                          />
                        </div>
                        <div className="portal-row__main">
                          <div className="flex-row gap-8">
                            <strong>{p.name}</strong>
                            <StatusBadge status={p.status} />
                          </div>
                          <p className="text-xs text-muted">{p.description}</p>
                        </div>
                        <div className="portal-row__controls">
                          <label className="portal-inline-field">
                            <span>ETB</span>
                            <input
                              type="number"
                              className="input input--compact"
                              value={edited.price}
                              min="1"
                              onChange={(e) => setProductField(p.id, 'price', e.target.value, p)}
                            />
                          </label>
                          <label className="portal-inline-field">
                            <span>Qty</span>
                            <input
                              type="number"
                              className="input input--compact"
                              value={edited.stock}
                              min="0"
                              onChange={(e) => setProductField(p.id, 'stock', e.target.value, p)}
                            />
                          </label>
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={() => {
                              const res = updateSellerProduct(p.id, edited);
                              if (!res.ok) showToast(res.error, 'error');
                              else showToast('Product price & stock updated.', 'success');
                            }}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            aria-label="Delete product"
                            onClick={() => {
                              const res = deleteSellerProduct(p.id);
                              if (!res.ok) showToast(res.error, 'error');
                              else showToast('Product removed from store.', 'success');
                            }}
                          >
                            <Icon name="trash" size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="portal-section">
            <h3 className="portal-section__title">Process Customer Orders</h3>
            <div className="portal-list">
              {myOrders.length === 0 ? (
                <p className="text-sm text-muted">No customer orders for your store yet.</p>
              ) : (
                myOrders.map((ord) => {
                  const selectedStatus = orderStatusMap[ord.orderId] || ord.status;
                  return (
                    <div key={ord.orderId} className="portal-row">
                      <div className="portal-row__main">
                        <div className="flex-row gap-8">
                          <strong>{ord.orderId}</strong>
                          <StatusBadge status={ord.status} />
                          <span className="fw-700 text-primary">{formatETB(ord.total)}</span>
                        </div>
                        <p className="text-xs text-muted mt-4">
                          Buyer: {ord.buyerName || 'Customer'} · {ord.city || ''} · {ord.date}
                        </p>
                        <p className="text-xs text-subtle mt-4">
                          {(ord.items || []).map((it) => `${it.name} × ${it.quantity}`).join(', ')}
                        </p>
                      </div>
                      <div className="portal-row__controls">
                        <select
                          className="select select--compact"
                          value={selectedStatus}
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
                          className="btn btn--primary btn--sm"
                          onClick={() => {
                            const res = updateOrderStatus(ord.orderId, selectedStatus);
                            if (!res.ok) showToast(res.error, 'error');
                            else
                              showToast(
                                `Order ${ord.orderId} updated to ${selectedStatus}.`,
                                'success'
                              );
                          }}
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
