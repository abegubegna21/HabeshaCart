import { useApp } from '../context/AppContext.jsx';
import { MAX_COMPARE_ITEMS } from '../data/constants.js';
import { formatETB } from '../utils/format.js';
import Icon from './Icon.jsx';
import MediaFrame from './MediaFrame.jsx';
import Stars from './Stars.jsx';

export default function CompareModal() {
  const {
    isCompareOpen,
    closeCompareModal,
    compareList,
    getProductById,
    getCategoryBySlug,
    removeFromCompare,
    clearCompare,
    addToCart,
    openCartDrawer,
  } = useApp();

  const products = compareList.map((id) => getProductById(id)).filter(Boolean);

  return (
    <div
      className={`modal ${isCompareOpen ? 'is-open' : ''}`}
      id="hc-compare-modal"
      aria-hidden={!isCompareOpen}
      role="dialog"
      aria-modal="true"
      aria-label="Product comparison"
    >
      <div className="modal__backdrop" onClick={closeCompareModal} />
      <div className="modal__dialog modal__dialog--lg">
        <button
          type="button"
          className="modal__close"
          aria-label="Close comparison"
          onClick={closeCompareModal}
        >
          <Icon name="x" size={18} />
        </button>

        <div id="hc-compare-body">
          {products.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Icon name="scale" size={24} />
              </div>
              <h3 className="empty-state__title">No products selected for comparison</h3>
              <p className="empty-state__desc">
                Click the compare icon on any product card to compare prices, ratings, features,
                and availability side by side.
              </p>
            </div>
          ) : (
            <>
              <div className="flex-between mb-12">
                <div>
                  <h2 className="font-display-h2 m-0">Product Comparison</h2>
                  <p className="text-sm text-muted">
                    Comparing {products.length} of {MAX_COMPARE_ITEMS} maximum products
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  id="hc-clear-compare-modal"
                  onClick={clearCompare}
                >
                  Clear All
                </button>
              </div>

              <div className="compare-table-wrap">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th>Attribute</th>
                      {products.map((p) => {
                        const cat = getCategoryBySlug(p.category);
                        return (
                          <td key={p.id} className="compare-col-cell">
                            <div className="flex-between mb-10">
                              <strong className="text-lg">{p.name}</strong>
                              <button
                                type="button"
                                className="icon-btn icon-btn--sm"
                                aria-label={`Remove ${p.name}`}
                                onClick={() => removeFromCompare(p.id)}
                              >
                                <Icon name="x" size={15} />
                              </button>
                            </div>
                            <div className="compare-thumb">
                              <MediaFrame
                                image={p.image}
                                alt={p.name}
                                label={cat?.name || 'Item'}
                                iconName={cat?.icon || 'package'}
                                frameClass="media-frame--square"
                                hint=""
                              />
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th>Price</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          <strong className="text-primary">{formatETB(p.price)}</strong>
                          {p.previousPrice ? (
                            <div className="text-xs text-muted line-through">
                              {formatETB(p.previousPrice)}
                            </div>
                          ) : null}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th>Category</th>
                      {products.map((p) => (
                        <td key={p.id}>{getCategoryBySlug(p.category)?.name || p.category}</td>
                      ))}
                    </tr>
                    <tr>
                      <th>Rating</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          <div className="flex-row gap-6">
                            <Stars rating={p.rating} />{' '}
                            <span>
                              {p.rating} ({p.reviewCount})
                            </span>
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th>Seller</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          {p.seller}
                          <br />
                          <small className="text-muted">{p.originCity}</small>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th>Availability</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          {p.stock <= 0 ? (
                            <span className="badge badge--stock-out">Out of Stock</span>
                          ) : p.stock <= 6 ? (
                            <span className="badge badge--stock-low">Low Stock ({p.stock} left)</span>
                          ) : (
                            <span className="badge badge--stock-in">In Stock ({p.stock})</span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th>Key Features</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          <ul className="compare-features">
                            {(p.features || []).map((f, idx) => (
                              <li key={idx}>• {f}</li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th>Action</th>
                      {products.map((p) => (
                        <td key={p.id}>
                          <button
                            type="button"
                            className="btn btn--primary btn--sm btn--full"
                            disabled={p.stock <= 0}
                            onClick={() => {
                              if (addToCart(p.id)) {
                                closeCompareModal();
                                openCartDrawer();
                              }
                            }}
                          >
                            {p.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
