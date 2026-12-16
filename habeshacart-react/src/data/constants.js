export const FREE_DELIVERY_THRESHOLD = 5000;
export const STANDARD_DELIVERY_FEE = 180;
export const MAX_COMPARE_ITEMS = 4;
export const MAX_RECENT_ITEMS = 8;
export const ITEMS_PER_PAGE = 8;

export const PROMO_CODES = {
  ETHIO10: { label: '10% Demo Discount', discountRate: 0.1, freeDelivery: false },
  ADDISFREE: { label: 'Free Addis Delivery (Demo)', discountRate: 0, freeDelivery: true },
};

export const HERO_SLIDE_IDS = [
  'hc-001',
  'hc-006',
  'hc-004',
  'hc-010',
  'hc-023',
  'hc-029',
  'hc-044',
  'hc-046',
  'hc-048',
  'hc-056',
];

export const ETHIOPIAN_REGIONS = [
  'Addis Ababa',
  'Oromia',
  'Amhara',
  'Sidama',
  'Tigray',
  'Central Ethiopia',
  'South Ethiopia',
  'Dire Dawa',
  'Harari',
  'Somali',
  'Afar',
  'Benishangul-Gumuz',
  'Gambela',
  'South West Ethiopia',
];

export const PAYMENT_METHODS = [
  {
    id: 'cod',
    name: 'Cash on Delivery',
    desc: 'Pay in ETB cash when your courier delivers to your door.',
  },
  {
    id: 'telebirr',
    name: 'Telebirr (Frontend Simulation)',
    desc: 'Simulated mobile wallet checkout demonstration — no real transaction occurs.',
  },
  {
    id: 'cbe-birr',
    name: 'CBE Birr (Frontend Simulation)',
    desc: 'Simulated Commercial Bank of Ethiopia mobile payment demonstration.',
  },
  {
    id: 'bank-transfer',
    name: 'Bank Transfer',
    desc: 'Receive simulated bank reference instructions upon demo order placement.',
  },
];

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

export const SEEDED_USERS = [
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

export const SEEDED_STORES = [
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

export const SEEDED_ORDERS = [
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
