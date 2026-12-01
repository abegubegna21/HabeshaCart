/**
 * HabeshaCart Role-Based Access Control (RBAC) & Multi-Actor Platform Module
 * Actors:
 *  - guest: Browse products, search categories, view product details, register/login
 *  - customer: Browse/search, add to cart, place orders & pay, review products
 *  - seller: Register as seller, create store, upload products/images, set price & stock, process orders
 *  - admin: Approve/reject sellers & products, manage users, monitor transactions, manage categories & reports
 */

import { STORAGE_KEYS, readStorage, writeStorage } from './storage.js';
import {
  BASE_CATEGORIES,
  getAllProducts,
  getApprovedProducts,
  getCategories,
  getCategoryCounts,
  getProductById,
  syncLiveCatalog,
} from './products.js';

export const ROLES = {
  GUEST: 'guest',
  CUSTOMER: 'customer',
  SELLER: 'seller',
  ADMIN: 'admin',
};

export const ROLE_LABELS = {
  guest: 'Guest',
  customer: 'Customer',
  seller: 'Seller',
  admin: 'Administrator',
};

export const ROLE_PERMISSIONS = {
  guest: new Set([
    'browse_products',
    'search_categories',
    'view_product_details',
    'register_or_login',
  ]),
  customer: new Set([
    'browse_products',
    'search_categories',
    'view_product_details',
    'add_to_cart',
    'place_order',
    'make_payment',
    'review_product',
    'view_own_orders',
  ]),
  seller: new Set([
    'browse_products',
    'search_categories',
    'view_product_details',
    'create_store',
    'upload_product',
    'manage_own_products',
    'process_seller_orders',
  ]),
  admin: new Set([
    'browse_products',
    'search_categories',
    'view_product_details',
    'approve_seller',
    'approve_product',
    'manage_users',
    'monitor_transactions',
    'manage_categories',
    'view_reports',
  ]),
};

const SEEDED_USERS = [
  {
    id: 'usr-customer-1',
    name: 'Selamawit Tadesse',
    email: 'customer@habeshacart.et',
    phone: '+251 911 234 567',
    password: 'Buyer@123',
    role: ROLES.CUSTOMER,
    status: 'active',
    createdAt: '2026-11-10',
  },
  {
    id: 'usr-seller-1',
    name: 'Dawit Mekonnen',
    email: 'seller@habeshacart.et',
    phone: '+251 912 345 678',
    password: 'Seller@123',
    role: ROLES.SELLER,
    status: 'active',
    createdAt: '2026-11-08',
  },
  {
    id: 'usr-seller-2',
    name: 'Tigist Alemu',
    email: 'artisan@habeshacart.et',
    phone: '+251 913 456 789',
    password: 'Seller@123',
    role: ROLES.SELLER,
    status: 'active',
    createdAt: '2026-11-28',
  },
  {
    id: 'usr-admin-1',
    name: 'HabeshaCart Admin',
    email: 'admin@habeshacart.et',
    phone: '+251 11 667 8900',
    password: 'Admin@123',
    role: ROLES.ADMIN,
    status: 'active',
    createdAt: '2026-11-01',
  },
];

const SEEDED_STORES = [
  {
    id: 'store-1',
    ownerId: 'usr-seller-1',
    ownerEmail: 'seller@habeshacart.et',
    name: 'Addis Loom & Lifestyle',
    originCity: 'Addis Ababa',
    category: 'traditional-ethiopian',
    description: 'Curated Habesha Kemis, casual apparel, and modern Ethiopian lifestyle goods.',
    status: 'approved',
    createdAt: '2026-11-08',
  },
  {
    id: 'store-2',
    ownerId: 'usr-seller-2',
    ownerEmail: 'artisan@habeshacart.et',
    name: 'Gondar Craft House',
    originCity: 'Gondar',
    category: 'home-living',
    description: 'Hand-fired Ethiopian clayware, coffee vessels, and artisan home decor.',
    status: 'pending',
    createdAt: '2026-11-28',
  },
];

const SEEDED_ORDERS = [
  {
    orderId: 'HC-2026-4108',
    date: '2026-11-19',
    status: 'Delivered',
    paymentMethod: 'Telebirr (Frontend Simulation)',
    buyerName: 'Selamawit Tadesse',
    buyerEmail: 'customer@habeshacart.et',
    city: 'Addis Ababa · Bole',
    subtotal: 7850,
    discountAmount: 0,
    deliveryFee: 0,
    total: 7850,
    items: [
      {
        productId: 'hc-001',
        name: 'Traditional Handwoven Habesha Kemis',
        seller: 'Shiro Meda Loom Collective',
        sellerId: 'usr-seller-1',
        quantity: 1,
        price: 7850,
      },
    ],
  },
  {
    orderId: 'HC-2026-4215',
    date: '2026-11-27',
    status: 'Processing',
    paymentMethod: 'CBE Birr (Frontend Simulation)',
    buyerName: 'Selamawit Tadesse',
    buyerEmail: 'customer@habeshacart.et',
    city: 'Addis Ababa · Yeka',
    subtotal: 3000,
    discountAmount: 0,
    deliveryFee: 180,
    total: 3180,
    items: [
      {
        productId: 'hc-010',
        name: 'Yirgacheffe Washed Single-Origin Coffee (500g)',
        seller: 'Gedeb Farmers Union',
        sellerId: 'usr-seller-1',
        quantity: 1,
        price: 3000,
      },
    ],
  },
];

function ensureSeededData() {
  const users = readStorage(STORAGE_KEYS.USERS, null);
  if (!Array.isArray(users) || users.length === 0) {
    writeStorage(STORAGE_KEYS.USERS, SEEDED_USERS);
  }
  const stores = readStorage(STORAGE_KEYS.STORES, null);
  if (!Array.isArray(stores) || stores.length === 0) {
    writeStorage(STORAGE_KEYS.STORES, SEEDED_STORES);
  }
  const orders = readStorage(STORAGE_KEYS.ORDERS, null);
  if (!Array.isArray(orders) || orders.length === 0) {
    writeStorage(STORAGE_KEYS.ORDERS, SEEDED_ORDERS);
  }
}

ensureSeededData();

function notifyCatalogChange() {
  syncLiveCatalog();
  window.dispatchEvent(new CustomEvent('hc:catalog-updated'));
}

function notifyAuthChange() {
  window.dispatchEvent(new CustomEvent('hc:auth-updated', { detail: { user: getCurrentUser() } }));
}

export function getAllUsers() {
  ensureSeededData();
  return readStorage(STORAGE_KEYS.USERS, SEEDED_USERS);
}

export function getAllStores() {
  ensureSeededData();
  return readStorage(STORAGE_KEYS.STORES, SEEDED_STORES);
}

export function getAllOrders() {
  ensureSeededData();
  return readStorage(STORAGE_KEYS.ORDERS, SEEDED_ORDERS);
}

export function getCurrentUser() {
  const account = readStorage(STORAGE_KEYS.ACCOUNT, null);
  if (!account || !account.loggedIn) {
    return {
      loggedIn: false,
      id: 'guest',
      name: 'Guest Visitor',
      email: '',
      role: ROLES.GUEST,
      status: 'active',
    };
  }
  const users = getAllUsers();
  const matched = users.find((u) => u.email.toLowerCase() === String(account.email || '').toLowerCase());
  const role = matched?.role || account.role || ROLES.CUSTOMER;
  const status = matched?.status || account.status || 'active';
  return {
    loggedIn: status !== 'suspended',
    id: matched?.id || account.id || `usr-${role}`,
    name: matched?.name || account.name || 'Habesha User',
    email: matched?.email || account.email || '',
    phone: matched?.phone || account.phone || '',
    role: status === 'suspended' ? ROLES.GUEST : role,
    status,
  };
}

export function hasPermission(permission, user = getCurrentUser()) {
  const role = user?.loggedIn ? user.role : ROLES.GUEST;
  const perms = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.guest;
  return perms.has(permission);
}

export function loginUser(email, password) {
  const users = getAllUsers();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const found = users.find((u) => u.email.toLowerCase() === cleanEmail);

  if (!found || found.password !== password) {
    return { ok: false, error: 'Invalid email or password.' };
  }
  if (found.status === 'suspended') {
    return { ok: false, error: 'This account has been suspended by the Administrator.' };
  }

  writeStorage(STORAGE_KEYS.ACCOUNT, {
    loggedIn: true,
    id: found.id,
    name: found.name,
    email: found.email,
    phone: found.phone,
    role: found.role,
    status: found.status,
  });
  notifyAuthChange();
  return { ok: true, user: getCurrentUser() };
}

export function quickDemoLogin(role) {
  if (role === ROLES.GUEST) {
    logoutUser();
    return { ok: true, user: getCurrentUser() };
  }
  const users = getAllUsers();
  const target =
    users.find((u) => u.role === role && u.status === 'active') ||
    SEEDED_USERS.find((u) => u.role === role);
  if (!target) {
    return { ok: false, error: `No demo user found for role "${role}".` };
  }
  writeStorage(STORAGE_KEYS.ACCOUNT, {
    loggedIn: true,
    id: target.id,
    name: target.name,
    email: target.email,
    phone: target.phone,
    role: target.role,
    status: target.status,
  });
  notifyAuthChange();
  return { ok: true, user: getCurrentUser() };
}

export function registerUser({ name, email, phone, password, role, storeName, originCity }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const users = getAllUsers();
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

  writeStorage(STORAGE_KEYS.USERS, [...users, newUser]);

  if (safeRole === ROLES.SELLER && storeName?.trim()) {
    const stores = getAllStores();
    stores.push({
      id: `store-${Date.now()}`,
      ownerId: userId,
      ownerEmail: cleanEmail,
      name: storeName.trim(),
      originCity: (originCity || '').trim() || 'Addis Ababa',
      category: 'fashion-clothing',
      description: `Verified HabeshaCart seller store operated by ${name.trim()}.`,
      status: 'pending',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    writeStorage(STORAGE_KEYS.STORES, stores);
  }

  writeStorage(STORAGE_KEYS.ACCOUNT, {
    loggedIn: true,
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    phone: newUser.phone,
    role: newUser.role,
    status: newUser.status,
  });
  notifyAuthChange();
  return { ok: true, user: getCurrentUser() };
}

export function logoutUser() {
  writeStorage(STORAGE_KEYS.ACCOUNT, { loggedIn: false, role: ROLES.GUEST });
  notifyAuthChange();
}

/* ==========================================================================
   Customer: Reviews & Own Orders
   ========================================================================== */
export function getProductReviews(productId) {
  const all = readStorage(STORAGE_KEYS.REVIEWS, {}) || {};
  return Array.isArray(all[productId]) ? all[productId] : [];
}

export function submitProductReview(productId, { rating, comment }) {
  const user = getCurrentUser();
  if (!hasPermission('review_product', user)) {
    return { ok: false, error: 'Only signed-in Customers can submit product reviews.' };
  }
  const cleanComment = String(comment || '').trim();
  const numRating = Math.min(5, Math.max(1, Number(rating) || 5));
  if (cleanComment.length < 4) {
    return { ok: false, error: 'Please write at least 4 characters for your review.' };
  }

  const all = readStorage(STORAGE_KEYS.REVIEWS, {}) || {};
  const list = Array.isArray(all[productId]) ? all[productId] : [];
  const review = {
    id: `rev-${Date.now()}`,
    author: user.name,
    authorEmail: user.email,
    rating: numRating,
    comment: cleanComment,
    date: new Date().toISOString().slice(0, 10),
  };
  all[productId] = [review, ...list];
  writeStorage(STORAGE_KEYS.REVIEWS, all);
  notifyCatalogChange();
  return { ok: true, review };
}

export function getCustomerOrders(user = getCurrentUser()) {
  const orders = getAllOrders();
  if (!user?.loggedIn || user.role !== ROLES.CUSTOMER) return [];
  const mine = orders.filter(
    (o) => !o.buyerEmail || o.buyerEmail.toLowerCase() === user.email.toLowerCase()
  );
  return mine;
}

/* ==========================================================================
   Seller (Vendor): Store, Product Upload, Price/Stock & Order Processing
   ========================================================================== */
export function getSellerStore(user = getCurrentUser()) {
  if (!user || user.role !== ROLES.SELLER) return null;
  const stores = getAllStores();
  return (
    stores.find(
      (s) =>
        s.ownerId === user.id ||
        s.ownerEmail.toLowerCase() === String(user.email || '').toLowerCase()
    ) || null
  );
}

export function saveSellerStore({ name, originCity, category, description }) {
  const user = getCurrentUser();
  if (!hasPermission('create_store', user)) {
    return { ok: false, error: 'Seller role required to create or update a store.' };
  }
  const cleanName = String(name || '').trim();
  if (cleanName.length < 3) {
    return { ok: false, error: 'Store name must be at least 3 characters.' };
  }

  const stores = getAllStores();
  const existingIdx = stores.findIndex(
    (s) => s.ownerId === user.id || s.ownerEmail.toLowerCase() === user.email.toLowerCase()
  );

  if (existingIdx !== -1) {
    stores[existingIdx] = {
      ...stores[existingIdx],
      name: cleanName,
      originCity: String(originCity || '').trim() || 'Addis Ababa',
      category: category || stores[existingIdx].category || 'fashion-clothing',
      description: String(description || '').trim(),
    };
    writeStorage(STORAGE_KEYS.STORES, stores);
    return { ok: true, store: stores[existingIdx] };
  }

  const created = {
    id: `store-${Date.now()}`,
    ownerId: user.id,
    ownerEmail: user.email,
    name: cleanName,
    originCity: String(originCity || '').trim() || 'Addis Ababa',
    category: category || 'fashion-clothing',
    description: String(description || '').trim() || 'Independent seller on HabeshaCart.',
    status: 'pending',
    createdAt: new Date().toISOString().slice(0, 10),
  };
  stores.push(created);
  writeStorage(STORAGE_KEYS.STORES, stores);
  return { ok: true, store: created };
}

export function getSellerProducts(user = getCurrentUser()) {
  if (!user || user.role !== ROLES.SELLER) return [];
  const store = getSellerStore(user);
  const all = getAllProducts();
  return all.filter(
    (p) =>
      p.sellerId === user.id ||
      (store && p.seller.toLowerCase() === store.name.toLowerCase()) ||
      (user.email === 'seller@habeshacart.et' && p.sellerId === 'seed-marketplace' && ['hc-001', 'hc-010', 'hc-026'].includes(p.id))
  );
}

export function uploadSellerProduct({ name, category, price, previousPrice, stock, description, image }) {
  const user = getCurrentUser();
  if (!hasPermission('upload_product', user)) {
    return { ok: false, error: 'Seller role required to upload products.' };
  }
  const store = getSellerStore(user);
  if (!store) {
    return { ok: false, error: 'Please create your seller store before uploading products.' };
  }
  if (store.status !== 'approved') {
    return { ok: false, error: `Your store is currently "${store.status}". Admin approval is required before listing products.` };
  }

  const cleanName = String(name || '').trim();
  const numPrice = Number(price);
  const numPrev = previousPrice ? Number(previousPrice) : null;
  const numStock = Math.max(0, Math.floor(Number(stock) || 0));
  const cleanDesc = String(description || '').trim();

  if (cleanName.length < 3) return { ok: false, error: 'Product name must be at least 3 characters.' };
  if (!numPrice || numPrice <= 0) return { ok: false, error: 'Enter a valid price in ETB.' };
  if (cleanDesc.length < 6) return { ok: false, error: 'Enter a concise one-line product description.' };

  const custom = readStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, []) || [];
  const product = {
    id: `hc-s-${Date.now()}`,
    name: cleanName,
    category: category || store.category || 'fashion-clothing',
    price: numPrice,
    previousPrice: numPrev && numPrev > numPrice ? numPrev : null,
    rating: 5.0,
    reviewCount: 0,
    seller: store.name,
    sellerId: user.id,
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

  writeStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, [product, ...custom]);
  notifyCatalogChange();
  return { ok: true, product };
}

export function updateSellerProduct(productId, { price, stock }) {
  const user = getCurrentUser();
  if (!hasPermission('manage_own_products', user)) {
    return { ok: false, error: 'Seller role required to manage products.' };
  }
  const owned = getSellerProducts(user).some((p) => p.id === productId);
  if (!owned) {
    return { ok: false, error: 'Access denied: you can only edit products from your own store.' };
  }

  const numPrice = Number(price);
  const numStock = Math.max(0, Math.floor(Number(stock)));
  if (!numPrice || numPrice <= 0) return { ok: false, error: 'Price must be greater than 0 ETB.' };

  const custom = readStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, []) || [];
  const customIdx = custom.findIndex((p) => p.id === productId);
  if (customIdx !== -1) {
    custom[customIdx] = { ...custom[customIdx], price: numPrice, stock: numStock };
    writeStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, custom);
  } else {
    const overrides = readStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, {}) || {};
    overrides[productId] = { ...(overrides[productId] || {}), price: numPrice, stock: numStock };
    writeStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, overrides);
  }
  notifyCatalogChange();
  return { ok: true };
}

export function deleteSellerProduct(productId) {
  const user = getCurrentUser();
  if (!hasPermission('manage_own_products', user)) {
    return { ok: false, error: 'Seller role required.' };
  }
  const owned = getSellerProducts(user).some((p) => p.id === productId);
  if (!owned) {
    return { ok: false, error: 'Access denied: cannot delete another seller’s product.' };
  }

  const custom = readStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, []) || [];
  if (custom.some((p) => p.id === productId)) {
    writeStorage(
      STORAGE_KEYS.CUSTOM_PRODUCTS,
      custom.filter((p) => p.id !== productId)
    );
  } else {
    const overrides = readStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, {}) || {};
    overrides[productId] = { ...(overrides[productId] || {}), deleted: true };
    writeStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, overrides);
  }
  notifyCatalogChange();
  return { ok: true };
}

export function getSellerOrders(user = getCurrentUser()) {
  if (!user || user.role !== ROLES.SELLER) return [];
  const store = getSellerStore(user);
  const myIds = new Set(getSellerProducts(user).map((p) => p.id));
  return getAllOrders().filter((ord) =>
    (ord.items || []).some(
      (it) =>
        it.sellerId === user.id ||
        (it.productId && myIds.has(it.productId)) ||
        (store && it.seller && it.seller.toLowerCase() === store.name.toLowerCase())
    )
  );
}

export function updateOrderStatus(orderId, nextStatus) {
  const user = getCurrentUser();
  if (!hasPermission('process_seller_orders', user) && !hasPermission('monitor_transactions', user)) {
    return { ok: false, error: 'Permission denied to update order status.' };
  }
  const allowedStatuses = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowedStatuses.includes(nextStatus)) {
    return { ok: false, error: 'Invalid order status.' };
  }
  const orders = getAllOrders();
  const idx = orders.findIndex((o) => o.orderId === orderId);
  if (idx === -1) return { ok: false, error: 'Order not found.' };
  orders[idx] = { ...orders[idx], status: nextStatus };
  writeStorage(STORAGE_KEYS.ORDERS, orders);
  window.dispatchEvent(new CustomEvent('hc:orders-updated'));
  return { ok: true, order: orders[idx] };
}

/* ==========================================================================
   Administrator: Approvals, Users, Transactions, Categories & Reports
   ========================================================================== */
export function moderateSeller(storeId, decision) {
  const user = getCurrentUser();
  if (!hasPermission('approve_seller', user)) {
    return { ok: false, error: 'Administrator access required to approve or reject sellers.' };
  }
  if (!['approved', 'rejected', 'pending'].includes(decision)) {
    return { ok: false, error: 'Invalid decision.' };
  }
  const stores = getAllStores();
  const idx = stores.findIndex((s) => s.id === storeId);
  if (idx === -1) return { ok: false, error: 'Store not found.' };
  stores[idx] = { ...stores[idx], status: decision };
  writeStorage(STORAGE_KEYS.STORES, stores);
  return { ok: true, store: stores[idx] };
}

export function moderateProduct(productId, decision) {
  const user = getCurrentUser();
  if (!hasPermission('approve_product', user)) {
    return { ok: false, error: 'Administrator access required to approve or reject products.' };
  }
  if (!['approved', 'rejected', 'pending'].includes(decision)) {
    return { ok: false, error: 'Invalid status.' };
  }
  const custom = readStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, []) || [];
  const idx = custom.findIndex((p) => p.id === productId);
  if (idx !== -1) {
    custom[idx] = { ...custom[idx], status: decision };
    writeStorage(STORAGE_KEYS.CUSTOM_PRODUCTS, custom);
  } else {
    const overrides = readStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, {}) || {};
    overrides[productId] = { ...(overrides[productId] || {}), status: decision };
    writeStorage(STORAGE_KEYS.PRODUCT_OVERRIDES, overrides);
  }
  notifyCatalogChange();
  return { ok: true };
}

export function setUserStatus(userId, nextStatus) {
  const current = getCurrentUser();
  if (!hasPermission('manage_users', current)) {
    return { ok: false, error: 'Administrator access required.' };
  }
  if (userId === current.id) {
    return { ok: false, error: 'You cannot suspend your own active Administrator session.' };
  }
  const users = getAllUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return { ok: false, error: 'User not found.' };
  users[idx] = { ...users[idx], status: nextStatus === 'suspended' ? 'suspended' : 'active' };
  writeStorage(STORAGE_KEYS.USERS, users);
  return { ok: true, user: users[idx] };
}

export function addCategory({ name, description, iconName }) {
  const current = getCurrentUser();
  if (!hasPermission('manage_categories', current)) {
    return { ok: false, error: 'Administrator access required to manage categories.' };
  }
  const cleanName = String(name || '').trim();
  if (cleanName.length < 3) return { ok: false, error: 'Category name must be at least 3 characters.' };
  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  if (!slug) return { ok: false, error: 'Invalid category name.' };

  const existing = getCategories();
  if (existing.some((c) => c.slug === slug)) {
    return { ok: false, error: 'A category with this name already exists.' };
  }

  const custom = readStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, []) || [];
  const newCat = {
    slug,
    name: cleanName,
    icon: iconName || 'package',
    image: 'assets/images/products/habesha-kemis-1.jpg',
    description: String(description || '').trim() || `Curated ${cleanName} products on HabeshaCart.`,
    isCustom: true,
  };
  writeStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, [...custom, newCat]);
  const hidden = new Set(readStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, []) || []);
  hidden.delete(slug);
  writeStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, [...hidden]);
  notifyCatalogChange();
  return { ok: true, category: newCat };
}

export function removeCategory(slug) {
  const current = getCurrentUser();
  if (!hasPermission('manage_categories', current)) {
    return { ok: false, error: 'Administrator access required.' };
  }
  const counts = getCategoryCounts();
  if ((counts[slug] || 0) > 0) {
    return { ok: false, error: `Cannot remove "${slug}" while ${counts[slug]} active products belong to it.` };
  }
  const custom = readStorage(STORAGE_KEYS.CUSTOM_CATEGORIES, []) || [];
  writeStorage(
    STORAGE_KEYS.CUSTOM_CATEGORIES,
    custom.filter((c) => c.slug !== slug)
  );
  if (BASE_CATEGORIES.some((b) => b.slug === slug)) {
    const hidden = new Set(readStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, []) || []);
    hidden.add(slug);
    writeStorage(STORAGE_KEYS.HIDDEN_CATEGORIES, [...hidden]);
  }
  notifyCatalogChange();
  return { ok: true };
}

export function getPlatformReport() {
  const current = getCurrentUser();
  if (!hasPermission('view_reports', current)) {
    return null;
  }
  const users = getAllUsers();
  const stores = getAllStores();
  const orders = getAllOrders();
  const allProducts = getAllProducts();
  const counts = getCategoryCounts();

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
    categoryBreakdown: getCategories().map((cat) => ({
      name: cat.name,
      slug: cat.slug,
      count: counts[cat.slug] || 0,
    })),
  };
}
