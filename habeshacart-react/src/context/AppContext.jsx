import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  FREE_DELIVERY_THRESHOLD,
  MAX_COMPARE_ITEMS,
  MAX_RECENT_ITEMS,
  PROMO_CODES,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  ROLES,
  SEEDED_ORDERS,
  SEEDED_STORES,
  SEEDED_USERS,
  STANDARD_DELIVERY_FEE,
} from '../data/constants.js';
import { BASE_CATEGORIES, BASE_PRODUCTS } from '../data/products.js';
import { STORAGE_KEYS, readStorage, removeStorage, writeStorage } from '../utils/storage.js';
import { useToast } from './ToastContext.jsx';

const AppContext = createContext(null);

function cartItemKey(item) {
  return `${item.productId}::${item.color || ''}::${item.size || ''}`;
}

function initSeededList(key, fallback) {
  const existing = readStorage(key, null);
  if (!Array.isArray(existing) || existing.length === 0) {
    writeStorage(key, fallback);
    return fallback;
  }
  return existing;
}

export function AppProvider({ children }) {
  const { showToast } = useToast();

  // Persisted Marketplace Entities
  const [users, setUsers] = useState(() => initSeededList(STORAGE_KEYS.USERS, SEEDED_USERS));
  const [stores, setStores] = useState(() => initSeededList(STORAGE_KEYS.STORES, SEEDED_STORES));
  const [orders, setOrders] = useState(() => initSeededList(STORAGE_KEYS.ORDERS, SEEDED_ORDERS));
  const [accountSession, setAccountSession] = useState(() => readStorage(STORAGE_KEYS.ACCOUNT, null));

  // Catalog Extensions
  const [customProducts, setCustomProducts] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [productOverrides, setProductOverrides] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, {});
    return saved && typeof saved === 'object' ? saved : {};
  });
  const [customCategories, setCustomCategories] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [hiddenCategories, setHiddenCategories] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [reviewsByProduct, setReviewsByProduct] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.REVIEWS, {});
    return saved && typeof saved === 'object' ? saved : {};
  });

  // Shopping State
  const [cart, setCart] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.CART, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [promoCode, setPromoCode] = useState(() => {
    const code = readStorage(STORAGE_KEYS.PROMO, '');
    return typeof code === 'string' && PROMO_CODES[code] ? code : '';
  });
  const [wishlist, setWishlist] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.WISHLIST, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [compareList, setCompareList] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.COMPARE, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.RECENTLY_VIEWED, []);
    return Array.isArray(saved) ? saved : [];
  });

  // UI Overlays State
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeProductId, setActiveProductId] = useState(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [accountModalState, setAccountModalState] = useState({
    isOpen: false,
    tab: 'login',
    role: ROLES.CUSTOMER,
    sellerOnly: false,
  });
  const [portalModalState, setPortalModalState] = useState({
    isOpen: false,
    type: null,
    tab: 'store',
  });

  // Sync Derived Collections
  const categories = useMemo(() => {
    const hidden = new Set(hiddenCategories);
    const customMap = new Map(customCategories.map((c) => [c.slug, c]));
    const merged = [];
    for (const base of BASE_CATEGORIES) {
      if (hidden.has(base.slug)) continue;
      merged.push(customMap.get(base.slug) ? { ...base, ...customMap.get(base.slug) } : { ...base });
      customMap.delete(base.slug);
    }
    for (const extra of customMap.values()) {
      if (!hidden.has(extra.slug)) merged.push({ ...extra });
    }
    return merged;
  }, [customCategories, hiddenCategories]);

  const allProducts = useMemo(() => {
    const normalize = (prod) => {
      const ov = productOverrides[prod.id] || {};
      const merged = {
        status: 'approved',
        sellerId: 'seed-marketplace',
        ...prod,
        ...ov,
      };
      const productReviews = Array.isArray(reviewsByProduct[merged.id]) ? reviewsByProduct[merged.id] : [];
      if (productReviews.length > 0) {
        const baseCount = Number(prod.reviewCount) || 0;
        const baseSum = (Number(prod.rating) || 4.8) * baseCount;
        const addedSum = productReviews.reduce((s, r) => s + (Number(r.rating) || 5), 0);
        const totalCount = baseCount + productReviews.length;
        merged.reviewCount = totalCount;
        merged.rating = Number(((baseSum + addedSum) / totalCount).toFixed(1));
      }
      return merged;
    };
    return [...BASE_PRODUCTS.map(normalize), ...customProducts.map(normalize)].filter((p) => !p.deleted);
  }, [customProducts, productOverrides, reviewsByProduct]);

  const approvedProducts = useMemo(
    () => allProducts.filter((p) => p.status === 'approved'),
    [allProducts]
  );

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const cat of categories) counts[cat.slug] = 0;
    for (const prod of approvedProducts) {
      counts[prod.category] = (counts[prod.category] || 0) + 1;
    }
    return counts;
  }, [categories, approvedProducts]);

  const getProductById = useCallback(
    (id) => allProducts.find((p) => p.id === id) || null,
    [allProducts]
  );

  const getCategoryBySlug = useCallback(
    (slug) => categories.find((c) => c.slug === slug) || null,
    [categories]
  );

  // Current User & Permissions
  const currentUser = useMemo(() => {
    if (!accountSession || !accountSession.loggedIn) {
      return {
        loggedIn: false,
        id: 'guest',
        name: 'Guest Visitor',
        email: '',
        role: ROLES.GUEST,
        status: 'active',
      };
    }
    const matched = users.find(
      (u) => u.email.toLowerCase() === String(accountSession.email || '').toLowerCase()
    );
    const role = matched?.role || accountSession.role || ROLES.CUSTOMER;
    const status = matched?.status || accountSession.status || 'active';
    return {
      loggedIn: status !== 'suspended',
      id: matched?.id || accountSession.id || `usr-${role}`,
      name: matched?.name || accountSession.name || 'Habesha User',
      email: matched?.email || accountSession.email || '',
      phone: matched?.phone || accountSession.phone || '',
      role: status === 'suspended' ? ROLES.GUEST : role,
      status,
    };
  }, [accountSession, users]);

  const hasPermission = useCallback(
    (permission, user = currentUser) => {
      const role = user?.loggedIn ? user.role : ROLES.GUEST;
      const perms = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.guest;
      return perms.has(permission);
    },
    [currentUser]
  );

  // Modal & Overlay Helpers
  const openAccountModal = useCallback((options = {}) => {
    setAccountModalState({
      isOpen: true,
      tab: options.tab || 'login',
      role: options.role === ROLES.SELLER ? ROLES.SELLER : ROLES.CUSTOMER,
      sellerOnly: Boolean(options.sellerOnly),
    });
  }, []);

  const closeAccountModal = useCallback(() => {
    setAccountModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const openProductModal = useCallback(
    (productId) => {
      if (!allProducts.some((p) => p.id === productId)) return;
      setActiveProductId(productId);
      setRecentlyViewed((prev) => {
        const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, MAX_RECENT_ITEMS);
        writeStorage(STORAGE_KEYS.RECENTLY_VIEWED, next);
        return next;
      });
    },
    [allProducts]
  );

  const closeProductModal = useCallback(() => setActiveProductId(null), []);
  const openCartDrawer = useCallback(() => setIsCartOpen(true), []);
  const closeCartDrawer = useCallback(() => setIsCartOpen(false), []);
  const openCompareModal = useCallback(() => setIsCompareOpen(true), []);
  const closeCompareModal = useCallback(() => setIsCompareOpen(false), []);

  const openSellerPortal = useCallback(
    (initialTab = 'store') => {
      if (!currentUser.loggedIn || currentUser.role !== ROLES.SELLER) {
        showToast('Seller access required. Please sign in as a Seller.', 'warning');
        openAccountModal({ role: ROLES.SELLER, tab: 'login' });
        return;
      }
      setPortalModalState({ isOpen: true, type: 'seller', tab: initialTab });
    },
    [currentUser, openAccountModal, showToast]
  );

  const openAdminPortal = useCallback(
    (initialTab = 'approvals') => {
      if (!currentUser.loggedIn || currentUser.role !== ROLES.ADMIN) {
        showToast('Administrator access required.', 'error');
        openAccountModal({ role: ROLES.ADMIN, tab: 'login' });
        return;
      }
      setPortalModalState({ isOpen: true, type: 'admin', tab: initialTab });
    },
    [currentUser, openAccountModal, showToast]
  );

  const closePortalModal = useCallback(() => {
    setPortalModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const setPortalTab = useCallback((tab) => {
    setPortalModalState((prev) => ({ ...prev, tab }));
  }, []);

  // Auth Actions
  const loginUser = useCallback(
    (email, password) => {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!found || found.password !== password) {
        return { ok: false, error: 'Invalid email or password.' };
      }
      if (found.status === 'suspended') {
        return { ok: false, error: 'This account has been suspended by the Administrator.' };
      }
      const nextSession = {
        loggedIn: true,
        id: found.id,
        name: found.name,
        email: found.email,
        phone: found.phone,
        role: found.role,
        status: found.status,
      };
      writeStorage(STORAGE_KEYS.ACCOUNT, nextSession);
      setAccountSession(nextSession);
      return { ok: true, user: nextSession };
    },
    [users]
  );

  const registerUser = useCallback(
    ({ name, email, phone, password, role, storeName, originCity }) => {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const safeRole = role === ROLES.SELLER ? ROLES.SELLER : ROLES.CUSTOMER;
      const userId = `usr-${Date.now()}`;
      const newUser = {
        id: userId,
        name: name.trim(),
        email: cleanEmail,
        phone: (phone || '').trim() || '+251 911 000 000',
        password,
        role: safeRole,
        status: 'active',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const nextUsers = [...users, newUser];
      writeStorage(STORAGE_KEYS.USERS, nextUsers);
      setUsers(nextUsers);

      if (safeRole === ROLES.SELLER && storeName?.trim()) {
        const nextStores = [
          ...stores,
          {
            id: `store-${Date.now()}`,
            ownerId: userId,
            ownerEmail: cleanEmail,
            name: storeName.trim(),
            originCity: (originCity || '').trim() || 'Addis Ababa',
            category: 'fashion-clothing',
            description: `Verified HabeshaCart seller store operated by ${name.trim()}.`,
            status: 'pending',
            createdAt: new Date().toISOString().slice(0, 10),
          },
        ];
        writeStorage(STORAGE_KEYS.STORES, nextStores);
        setStores(nextStores);
      }

      const nextSession = {
        loggedIn: true,
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        status: newUser.status,
      };
      writeStorage(STORAGE_KEYS.ACCOUNT, nextSession);
      setAccountSession(nextSession);
      return { ok: true, user: nextSession };
    },
    [users, stores]
  );

  const logoutUser = useCallback(() => {
    removeStorage(STORAGE_KEYS.ACCOUNT);
    setAccountSession(null);
  }, []);

  // Cart & Promo
  const updateCartStorage = useCallback((nextCart) => {
    writeStorage(STORAGE_KEYS.CART, nextCart);
    setCart(nextCart);
  }, []);

  const addToCart = useCallback(
    (productId, options = {}) => {
      if (!hasPermission('add_to_cart', currentUser)) {
        const msg = currentUser.loggedIn
          ? 'Only Customer accounts can add items to the shopping bag. Switch to a Customer account.'
          : 'Please sign in or register as a Customer to add items to your bag.';
        showToast(msg, 'warning');
        openAccountModal({ role: ROLES.CUSTOMER, tab: currentUser.loggedIn ? 'login' : 'register' });
        return false;
      }

      const product = getProductById(productId);
      if (!product) return false;
      if (product.status && product.status !== 'approved') {
        showToast('This product is currently awaiting Administrator approval.', 'warning');
        return false;
      }
      if (product.stock <= 0) {
        showToast('This item is currently out of stock.', 'warning');
        return false;
      }

      const color = options.color || (product.colors[0]?.name ?? '');
      const size = options.size || (product.sizes[0] ?? '');
      const qty = Math.max(1, Number(options.quantity) || 1);
      const key = cartItemKey({ productId, color, size });

      const nextCart = cart.map((entry) => ({ ...entry }));
      const existing = nextCart.find((entry) => cartItemKey(entry) === key);

      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + qty);
        if (nextQty === existing.quantity) {
          showToast(`Maximum available stock (${product.stock}) reached in bag.`, 'warning');
          return false;
        }
        existing.quantity = nextQty;
      } else {
        nextCart.push({
          productId,
          color,
          size,
          quantity: Math.min(product.stock, qty),
        });
      }

      updateCartStorage(nextCart);
      showToast(`${product.name} added to your bag.`, 'success');
      return true;
    },
    [cart, currentUser, getProductById, hasPermission, openAccountModal, showToast, updateCartStorage]
  );

  const updateCartItemQuantity = useCallback(
    (key, delta) => {
      const nextCart = cart.map((entry) => ({ ...entry }));
      const idx = nextCart.findIndex((entry) => cartItemKey(entry) === key);
      if (idx === -1) return;

      const product = getProductById(nextCart[idx].productId);
      const maxStock = product ? Math.max(1, product.stock) : 99;
      const nextQty = nextCart[idx].quantity + delta;

      if (nextQty <= 0) {
        nextCart.splice(idx, 1);
      } else if (nextQty > maxStock) {
        showToast(`Only ${maxStock} unit(s) available in stock.`, 'warning');
        return;
      } else {
        nextCart[idx].quantity = nextQty;
      }

      updateCartStorage(nextCart);
    },
    [cart, getProductById, showToast, updateCartStorage]
  );

  const removeFromCart = useCallback(
    (key) => {
      updateCartStorage(cart.filter((entry) => cartItemKey(entry) !== key));
      showToast('Item removed from bag.', 'success');
    },
    [cart, showToast, updateCartStorage]
  );

  const clearCart = useCallback(() => {
    removeStorage(STORAGE_KEYS.PROMO);
    setPromoCode('');
    updateCartStorage([]);
  }, [updateCartStorage]);

  const applyPromoCode = useCallback(
    (rawCode) => {
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code) {
        showToast('Enter a promo code (try ETHIO10 or ADDISFREE).', 'warning');
        return false;
      }
      if (!PROMO_CODES[code]) {
        showToast(`Code "${code}" not recognized. Try ETHIO10 or ADDISFREE.`, 'error');
        return false;
      }
      writeStorage(STORAGE_KEYS.PROMO, code);
      setPromoCode(code);
      showToast(`Promo ${code} applied (${PROMO_CODES[code].label}).`, 'success');
      return true;
    },
    [showToast]
  );

  const clearPromoCode = useCallback(() => {
    removeStorage(STORAGE_KEYS.PROMO);
    setPromoCode('');
  }, []);

  const cartSummary = useMemo(() => {
    let itemCount = 0;
    let subtotal = 0;
    const detailedItems = [];

    for (const entry of cart) {
      const product = getProductById(entry.productId);
      if (!product) continue;
      const lineTotal = product.price * entry.quantity;
      itemCount += entry.quantity;
      subtotal += lineTotal;
      detailedItems.push({
        key: cartItemKey(entry),
        product,
        color: entry.color,
        size: entry.size,
        quantity: entry.quantity,
        lineTotal,
      });
    }

    const activePromo = detailedItems.length > 0 ? promoCode : '';
    const promoRule = activePromo ? PROMO_CODES[activePromo] : null;
    const discountAmount = promoRule?.discountRate ? Math.round(subtotal * promoRule.discountRate) : 0;
    const qualifiesFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD || Boolean(promoRule?.freeDelivery);
    const deliveryFee = detailedItems.length === 0 ? 0 : qualifiesFreeDelivery ? 0 : STANDARD_DELIVERY_FEE;
    const total = Math.max(0, subtotal - discountAmount + deliveryFee);
    const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
    const progressPct = qualifiesFreeDelivery
      ? 100
      : Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

    return {
      items: detailedItems,
      itemCount,
      subtotal,
      promoCode: activePromo,
      promoLabel: promoRule?.label || '',
      discountAmount,
      deliveryFee,
      total,
      qualifiesFreeDelivery,
      remainingForFree,
      progressPct,
    };
  }, [cart, promoCode, getProductById]);

  const openCheckoutModal = useCallback(() => {
    if (!hasPermission('place_order', currentUser)) {
      const msg = currentUser.loggedIn
        ? 'Only Customer accounts can place orders and make payments. Switch to a Customer account.'
        : 'Please sign in or register as a Customer to place an order.';
      showToast(msg, 'warning');
      openAccountModal({ role: ROLES.CUSTOMER, tab: currentUser.loggedIn ? 'login' : 'register' });
      return;
    }
    if (cartSummary.items.length === 0) {
      showToast('Add at least one item to your bag before checking out.', 'warning');
      return;
    }
    setIsCheckoutOpen(true);
  }, [cartSummary.items.length, currentUser, hasPermission, openAccountModal, showToast]);

  const closeCheckoutModal = useCallback(() => setIsCheckoutOpen(false), []);

  const recordOrder = useCallback(
    (order) => {
      const nextOrders = [order, ...orders];
      writeStorage(STORAGE_KEYS.ORDERS, nextOrders);
      setOrders(nextOrders);
    },
    [orders]
  );

  // Wishlist, Compare & Recently Viewed
  const isWishlisted = useCallback((id) => wishlist.includes(id), [wishlist]);

  const toggleWishlist = useCallback(
    (productId) => {
      const product = getProductById(productId);
      if (!product) return false;
      const exists = wishlist.includes(productId);
      const next = exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
      writeStorage(STORAGE_KEYS.WISHLIST, next);
      setWishlist(next);
      showToast(
        exists ? `${product.name} removed from wishlist.` : `${product.name} saved to wishlist.`,
        'success'
      );
      return !exists;
    },
    [getProductById, showToast, wishlist]
  );

  const removeFromWishlist = useCallback(
    (productId) => {
      const next = wishlist.filter((id) => id !== productId);
      writeStorage(STORAGE_KEYS.WISHLIST, next);
      setWishlist(next);
      showToast('Removed from wishlist.', 'success');
    },
    [showToast, wishlist]
  );

  const clearWishlist = useCallback(() => {
    writeStorage(STORAGE_KEYS.WISHLIST, []);
    setWishlist([]);
  }, []);

  const isCompared = useCallback((id) => compareList.includes(id), [compareList]);

  const toggleCompare = useCallback(
    (productId) => {
      const product = getProductById(productId);
      if (!product) return false;
      if (compareList.includes(productId)) {
        const next = compareList.filter((id) => id !== productId);
        writeStorage(STORAGE_KEYS.COMPARE, next);
        setCompareList(next);
        showToast(`${product.name} removed from comparison.`, 'success');
        return false;
      }
      if (compareList.length >= MAX_COMPARE_ITEMS) {
        showToast(`You can compare up to ${MAX_COMPARE_ITEMS} products at a time.`, 'warning');
        return false;
      }
      const next = [...compareList, productId];
      writeStorage(STORAGE_KEYS.COMPARE, next);
      setCompareList(next);
      showToast(`${product.name} added to comparison.`, 'success');
      return true;
    },
    [compareList, getProductById, showToast]
  );

  const removeFromCompare = useCallback(
    (productId) => {
      const next = compareList.filter((id) => id !== productId);
      writeStorage(STORAGE_KEYS.COMPARE, next);
      setCompareList(next);
    },
    [compareList]
  );

  const clearCompare = useCallback(() => {
    writeStorage(STORAGE_KEYS.COMPARE, []);
    setCompareList([]);
  }, []);

  const recentlyViewedProducts = useMemo(
    () => recentlyViewed.map((id) => getProductById(id)).filter(Boolean),
    [recentlyViewed, getProductById]
  );

  const clearRecentlyViewed = useCallback(() => {
    writeStorage(STORAGE_KEYS.RECENTLY_VIEWED, []);
    setRecentlyViewed([]);
    showToast('Recently viewed history cleared.', 'success');
  }, [showToast]);

  // Reviews & Customer Orders
  const getProductReviews = useCallback(
    (productId) => (Array.isArray(reviewsByProduct[productId]) ? reviewsByProduct[productId] : []),
    [reviewsByProduct]
  );

  const submitProductReview = useCallback(
    (productId, { rating, comment }) => {
      if (!hasPermission('review_product', currentUser)) {
        return { ok: false, error: 'Only signed-in Customers can submit product reviews.' };
      }
      const cleanComment = String(comment || '').trim();
      const numRating = Math.min(5, Math.max(1, Number(rating) || 5));
      if (cleanComment.length < 4) {
        return { ok: false, error: 'Please write at least 4 characters for your review.' };
      }
      const list = Array.isArray(reviewsByProduct[productId]) ? reviewsByProduct[productId] : [];
      const review = {
        id: `rev-${Date.now()}`,
        author: currentUser.name,
        authorEmail: currentUser.email,
        rating: numRating,
        comment: cleanComment,
        date: new Date().toISOString().slice(0, 10),
      };
      const next = { ...reviewsByProduct, [productId]: [review, ...list] };
      writeStorage(STORAGE_KEYS.REVIEWS, next);
      setReviewsByProduct(next);
      return { ok: true, review };
    },
    [currentUser, hasPermission, reviewsByProduct]
  );

  const getCustomerOrders = useCallback(
    (user = currentUser) => {
      if (!user?.loggedIn || user.role !== ROLES.CUSTOMER) return [];
      return orders.filter(
        (o) => !o.buyerEmail || o.buyerEmail.toLowerCase() === user.email.toLowerCase()
      );
    },
    [currentUser, orders]
  );

  // Seller Actions
  const getSellerStore = useCallback(
    (user = currentUser) => {
      if (!user || user.role !== ROLES.SELLER) return null;
      return (
        stores.find(
          (s) =>
            s.ownerId === user.id ||
            s.ownerEmail.toLowerCase() === String(user.email || '').toLowerCase()
        ) || null
      );
    },
    [currentUser, stores]
  );

  const saveSellerStore = useCallback(
    ({ name, originCity, category, description }) => {
      if (!hasPermission('create_store', currentUser)) {
        return { ok: false, error: 'Seller role required to create or update a store.' };
      }
      const cleanName = String(name || '').trim();
      if (cleanName.length < 3) {
        return { ok: false, error: 'Store name must be at least 3 characters.' };
      }
      const nextStores = [...stores];
      const existingIdx = nextStores.findIndex(
        (s) => s.ownerId === currentUser.id || s.ownerEmail.toLowerCase() === currentUser.email.toLowerCase()
      );
      if (existingIdx !== -1) {
        nextStores[existingIdx] = {
          ...nextStores[existingIdx],
          name: cleanName,
          originCity: String(originCity || '').trim() || 'Addis Ababa',
          category: category || nextStores[existingIdx].category || 'fashion-clothing',
          description: String(description || '').trim(),
        };
        writeStorage(STORAGE_KEYS.STORES, nextStores);
        setStores(nextStores);
        return { ok: true, store: nextStores[existingIdx] };
      }
      const created = {
        id: `store-${Date.now()}`,
        ownerId: currentUser.id,
        ownerEmail: currentUser.email,
        name: cleanName,
        originCity: String(originCity || '').trim() || 'Addis Ababa',
        category: category || 'fashion-clothing',
        description: String(description || '').trim() || 'Independent seller on HabeshaCart.',
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      nextStores.push(created);
      writeStorage(STORAGE_KEYS.STORES, nextStores);
      setStores(nextStores);
      return { ok: true, store: created };
    },
    [currentUser, hasPermission, stores]
  );

  const getSellerProducts = useCallback(
    (user = currentUser) => {
      if (!user || user.role !== ROLES.SELLER) return [];
      const store = getSellerStore(user);
      return allProducts.filter(
        (p) =>
          p.sellerId === user.id ||
          (store && p.seller.toLowerCase() === store.name.toLowerCase()) ||
          (user.email === 'seller@habeshacart.et' &&
            p.sellerId === 'seed-marketplace' &&
            ['hc-001', 'hc-010', 'hc-026'].includes(p.id))
      );
    },
    [allProducts, currentUser, getSellerStore]
  );

  const uploadSellerProduct = useCallback(
    ({ name, category, price, previousPrice, stock, description, image }) => {
      if (!hasPermission('upload_product', currentUser)) {
        return { ok: false, error: 'Seller role required to upload products.' };
      }
      const store = getSellerStore(currentUser);
      if (!store) {
        return { ok: false, error: 'Please create your seller store before uploading products.' };
      }
      if (store.status !== 'approved') {
        return {
          ok: false,
          error: `Your store is currently "${store.status}". Admin approval is required before listing products.`,
        };
      }
      const cleanName = String(name || '').trim();
      const numPrice = Number(price);
      const numPrev = previousPrice ? Number(previousPrice) : null;
      const numStock = Math.max(0, Math.floor(Number(stock) || 0));
      const cleanDesc = String(description || '').trim();

      if (cleanName.length < 3) return { ok: false, error: 'Product name must be at least 3 characters.' };
      if (!numPrice || numPrice <= 0) return { ok: false, error: 'Enter a valid price in ETB.' };
      if (cleanDesc.length < 6) return { ok: false, error: 'Enter a concise one-line product description.' };

      const product = {
        id: `hc-s-${Date.now()}`,
        name: cleanName,
        category: category || store.category || 'fashion-clothing',
        price: numPrice,
        previousPrice: numPrev && numPrev > numPrice ? numPrev : null,
        rating: 5.0,
        reviewCount: 0,
        seller: store.name,
        sellerId: currentUser.id,
        storeId: store.id,
        originCity: store.originCity || 'Addis Ababa',
        stock: numStock,
        stockTotal: Math.max(numStock, 10),
        isFeatured: false,
        isFlashDeal: false,
        createdAt: new Date().toISOString().slice(0, 10),
        popularity: 80,
        status: 'pending',
        image: image || 'assets/images/products/tshirt-1.jpg',
        colors: [],
        sizes: [],
        description: cleanDesc,
        features: [
          `Sold directly by ${store.name} (${store.originCity})`,
          'Quality-checked Ethiopian marketplace listing',
        ],
      };

      const nextCustom = [product, ...customProducts];
      writeStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, nextCustom);
      setCustomProducts(nextCustom);
      return { ok: true, product };
    },
    [currentUser, customProducts, getSellerStore, hasPermission]
  );

  const updateSellerProduct = useCallback(
    (productId, { price, stock }) => {
      if (!hasPermission('manage_own_products', currentUser)) {
        return { ok: false, error: 'Seller role required to manage products.' };
      }
      const owned = getSellerProducts(currentUser).some((p) => p.id === productId);
      if (!owned) {
        return { ok: false, error: 'Access denied: you can only edit products from your own store.' };
      }
      const numPrice = Number(price);
      const numStock = Math.max(0, Math.floor(Number(stock)));
      if (!numPrice || numPrice <= 0) return { ok: false, error: 'Price must be greater than 0 ETB.' };

      const customIdx = customProducts.findIndex((p) => p.id === productId);
      if (customIdx !== -1) {
        const nextCustom = [...customProducts];
        nextCustom[customIdx] = { ...nextCustom[customIdx], price: numPrice, stock: numStock };
        writeStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, nextCustom);
        setCustomProducts(nextCustom);
      } else {
        const nextOverrides = {
          ...productOverrides,
          [productId]: { ...(productOverrides[productId] || {}), price: numPrice, stock: numStock },
        };
        writeStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, nextOverrides);
        setProductOverrides(nextOverrides);
      }
      return { ok: true };
    },
    [currentUser, customProducts, getSellerProducts, hasPermission, productOverrides]
  );

  const deleteSellerProduct = useCallback(
    (productId) => {
      if (!hasPermission('manage_own_products', currentUser)) {
        return { ok: false, error: 'Seller role required.' };
      }
      const owned = getSellerProducts(currentUser).some((p) => p.id === productId);
      if (!owned) {
        return { ok: false, error: 'Access denied: cannot delete another seller’s product.' };
      }
      if (customProducts.some((p) => p.id === productId)) {
        const nextCustom = customProducts.filter((p) => p.id !== productId);
        writeStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, nextCustom);
        setCustomProducts(nextCustom);
      } else {
        const nextOverrides = {
          ...productOverrides,
          [productId]: { ...(productOverrides[productId] || {}), deleted: true },
        };
        writeStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, nextOverrides);
        setProductOverrides(nextOverrides);
      }
      return { ok: true };
    },
    [currentUser, customProducts, getSellerProducts, hasPermission, productOverrides]
  );

  const getSellerOrders = useCallback(
    (user = currentUser) => {
      if (!user || user.role !== ROLES.SELLER) return [];
      const store = getSellerStore(user);
      const myIds = new Set(getSellerProducts(user).map((p) => p.id));
      return orders.filter((ord) =>
        (ord.items || []).some(
          (it) =>
            it.sellerId === user.id ||
            (it.productId && myIds.has(it.productId)) ||
            (store && it.seller && it.seller.toLowerCase() === store.name.toLowerCase())
        )
      );
    },
    [currentUser, getSellerProducts, getSellerStore, orders]
  );

  const updateOrderStatus = useCallback(
    (orderId, nextStatus) => {
      if (!hasPermission('process_seller_orders', currentUser) && !hasPermission('monitor_transactions', currentUser)) {
        return { ok: false, error: 'Permission denied to update order status.' };
      }
      const allowedStatuses = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
      if (!allowedStatuses.includes(nextStatus)) {
        return { ok: false, error: 'Invalid order status.' };
      }
      const idx = orders.findIndex((o) => o.orderId === orderId);
      if (idx === -1) return { ok: false, error: 'Order not found.' };
      const nextOrders = [...orders];
      nextOrders[idx] = { ...nextOrders[idx], status: nextStatus };
      writeStorage(STORAGE_KEYS.ORDERS, nextOrders);
      setOrders(nextOrders);
      return { ok: true, order: nextOrders[idx] };
    },
    [currentUser, hasPermission, orders]
  );

  // Admin Actions
  const moderateSeller = useCallback(
    (storeId, decision) => {
      if (!hasPermission('approve_seller', currentUser)) {
        return { ok: false, error: 'Administrator access required to approve or reject sellers.' };
      }
      if (!['approved', 'rejected', 'pending'].includes(decision)) {
        return { ok: false, error: 'Invalid decision.' };
      }
      const idx = stores.findIndex((s) => s.id === storeId);
      if (idx === -1) return { ok: false, error: 'Store not found.' };
      const nextStores = [...stores];
      nextStores[idx] = { ...nextStores[idx], status: decision };
      writeStorage(STORAGE_KEYS.STORES, nextStores);
      setStores(nextStores);
      return { ok: true, store: nextStores[idx] };
    },
    [currentUser, hasPermission, stores]
  );

  const moderateProduct = useCallback(
    (productId, decision) => {
      if (!hasPermission('approve_product', currentUser)) {
        return { ok: false, error: 'Administrator access required to approve or reject products.' };
      }
      if (!['approved', 'rejected', 'pending'].includes(decision)) {
        return { ok: false, error: 'Invalid status.' };
      }
      const idx = customProducts.findIndex((p) => p.id === productId);
      if (idx !== -1) {
        const nextCustom = [...customProducts];
        nextCustom[idx] = { ...nextCustom[idx], status: decision };
        writeStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, nextCustom);
        setCustomProducts(nextCustom);
      } else {
        const nextOverrides = {
          ...productOverrides,
          [productId]: { ...(productOverrides[productId] || {}), status: decision },
        };
        writeStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, nextOverrides);
        setProductOverrides(nextOverrides);
      }
      return { ok: true };
    },
    [currentUser, customProducts, hasPermission, productOverrides]
  );

  const setUserStatus = useCallback(
    (userId, nextStatus) => {
      if (!hasPermission('manage_users', currentUser)) {
        return { ok: false, error: 'Administrator access required.' };
      }
      if (userId === currentUser.id) {
        return { ok: false, error: 'You cannot suspend your own active Administrator session.' };
      }
      const idx = users.findIndex((u) => u.id === userId);
      if (idx === -1) return { ok: false, error: 'User not found.' };
      const nextUsers = [...users];
      nextUsers[idx] = {
        ...nextUsers[idx],
        status: nextStatus === 'suspended' ? 'suspended' : 'active',
      };
      writeStorage(STORAGE_KEYS.USERS, nextUsers);
      setUsers(nextUsers);
      return { ok: true, user: nextUsers[idx] };
    },
    [currentUser, hasPermission, users]
  );

  const addCategory = useCallback(
    ({ name, description, iconName }) => {
      if (!hasPermission('manage_categories', currentUser)) {
        return { ok: false, error: 'Administrator access required to manage categories.' };
      }
      const cleanName = String(name || '').trim();
      if (cleanName.length < 3) return { ok: false, error: 'Category name must be at least 3 characters.' };
      const slug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      if (!slug) return { ok: false, error: 'Invalid category name.' };
      if (categories.some((c) => c.slug === slug)) {
        return { ok: false, error: 'A category with this name already exists.' };
      }

      const newCat = {
        slug,
        name: cleanName,
        icon: iconName || 'package',
        image: 'assets/images/products/habesha-kemis-1.jpg',
        description: String(description || '').trim() || `Curated ${cleanName} products on HabeshaCart.`,
        isCustom: true,
      };
      const nextCustom = [...customCategories, newCat];
      writeStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, nextCustom);
      setCustomCategories(nextCustom);

      const nextHidden = hiddenCategories.filter((s) => s !== slug);
      writeStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, nextHidden);
      setHiddenCategories(nextHidden);
      return { ok: true, category: newCat };
    },
    [categories, currentUser, customCategories, hasPermission, hiddenCategories]
  );

  const removeCategory = useCallback(
    (slug) => {
      if (!hasPermission('manage_categories', currentUser)) {
        return { ok: false, error: 'Administrator access required.' };
      }
      if ((categoryCounts[slug] || 0) > 0) {
        return {
          ok: false,
          error: `Cannot remove "${slug}" while ${categoryCounts[slug]} active products belong to it.`,
        };
      }
      const nextCustom = customCategories.filter((c) => c.slug !== slug);
      writeStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, nextCustom);
      setCustomCategories(nextCustom);

      if (BASE_CATEGORIES.some((b) => b.slug === slug)) {
        const nextHidden = Array.from(new Set([...hiddenCategories, slug]));
        writeStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, nextHidden);
        setHiddenCategories(nextHidden);
      }
      return { ok: true };
    },
    [categoryCounts, currentUser, customCategories, hasPermission, hiddenCategories]
  );

  const getPlatformReport = useCallback(() => {
    if (!hasPermission('view_reports', currentUser)) return null;
    const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const customers = users.filter((u) => u.role === ROLES.CUSTOMER);
    const sellers = users.filter((u) => u.role === ROLES.SELLER);

    return {
      totalRevenue,
      totalOrders: orders.length,
      customerCount: customers.length,
      sellerCount: sellers.length,
      approvedStores: stores.filter((s) => s.status === 'approved').length,
      pendingStores: stores.filter((s) => s.status === 'pending').length,
      approvedProducts: allProducts.filter((p) => p.status === 'approved').length,
      pendingProducts: allProducts.filter((p) => p.status === 'pending').length,
      rejectedProducts: allProducts.filter((p) => p.status === 'rejected').length,
      categoryBreakdown: categories.map((cat) => ({
        name: cat.name,
        slug: cat.slug,
        count: categoryCounts[cat.slug] || 0,
      })),
    };
  }, [allProducts, categories, categoryCounts, currentUser, hasPermission, orders, stores, users]);

  // Global Escape Key Handler for Modals/Drawer
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setIsCartOpen(false);
        setActiveProductId(null);
        setIsCompareOpen(false);
        setIsCheckoutOpen(false);
        closeAccountModal();
        closePortalModal();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [closeAccountModal, closePortalModal]);

  const value = {
    ROLES,
    ROLE_LABELS,
    users,
    stores,
    orders,
    currentUser,
    hasPermission,
    loginUser,
    registerUser,
    logoutUser,

    categories,
    allProducts,
    approvedProducts,
    categoryCounts,
    getProductById,
    getCategoryBySlug,

    cart,
    cartSummary,
    addToCart,
    updateCartItemQuantity,
    removeFromCart,
    clearCart,
    applyPromoCode,
    clearPromoCode,

    wishlist,
    isWishlisted,
    toggleWishlist,
    removeFromWishlist,
    clearWishlist,

    compareList,
    isCompared,
    toggleCompare,
    removeFromCompare,
    clearCompare,

    recentlyViewedProducts,
    clearRecentlyViewed,

    getProductReviews,
    submitProductReview,
    getCustomerOrders,
    recordOrder,

    getSellerStore,
    saveSellerStore,
    getSellerProducts,
    uploadSellerProduct,
    updateSellerProduct,
    deleteSellerProduct,
    getSellerOrders,
    updateOrderStatus,

    moderateSeller,
    moderateProduct,
    setUserStatus,
    addCategory,
    removeCategory,
    getPlatformReport,

    isCartOpen,
    openCartDrawer,
    closeCartDrawer,
    activeProductId,
    openProductModal,
    closeProductModal,
    isCompareOpen,
    openCompareModal,
    closeCompareModal,
    isCheckoutOpen,
    openCheckoutModal,
    closeCheckoutModal,
    accountModalState,
    openAccountModal,
    closeAccountModal,
    portalModalState,
    openSellerPortal,
    openAdminPortal,
    closePortalModal,
    setPortalTab,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
