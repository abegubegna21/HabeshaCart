import { useApp } from '../context/AppContext.jsx';
import { MAX_COMPARE_ITEMS } from '../data/constants.js';
import Icon from './Icon.jsx';

export default function CompareTray() {
  const { compareList, openCompareModal, clearCompare } = useApp();

  return (
    <div
      className={`compare-tray ${compareList.length > 0 ? 'is-visible' : ''}`}
      id="hc-compare-tray"
      aria-live="polite"
    >
      <span className="text-sm fw-600">
        Compare (<span id="hc-compare-count">{compareList.length}</span>/{MAX_COMPARE_ITEMS})
      </span>
      <button
        type="button"
        className="btn btn--primary btn--sm"
        id="hc-open-compare-modal"
        onClick={openCompareModal}
      >
        Compare Now
      </button>
      <button
        type="button"
        className="icon-btn icon-btn--md"
        id="hc-clear-compare-tray"
        aria-label="Clear comparison"
        onClick={clearCompare}
      >
        <Icon name="x" size={15} />
      </button>
    </div>
  );
}
