/**
 * HabeshaCart Storage Module
 * Safe wrapper around LocalStorage for persisting cart, wishlist, comparison,
 * recently viewed items, theme preference, demo user account, promo code, and demo orders.
 */

const PREFIX = 'habeshacart_';

export const STORAGE_KEYS = {
  CART: `${PREFIX}cart`,
  WISHLIST: `${PREFIX}wishlist`,
  COMPARE: `${PREFIX}compare`,
  RECENTLY_VIEWED: `${PREFIX}recently_viewed`,
  THEME: `${PREFIX}theme`,
  ACCOUNT: `${PREFIX}account`,
  ORDERS: `${PREFIX}orders`,
  NEWSLETTER: `${PREFIX}newsletter`,
  FLASH_END: `${PREFIX}flash_deal_end`,
  PROMO: `${PREFIX}promo_code`,
  USERS: `${PREFIX}users`,
  STORES: `${PREFIX}stores`,
  CUSTOM_PRODUCTS: `${PREFIX}custom_products`,
  PRODUCT_OVERRIDES: `${PREFIX}product_overrides`,
  CUSTOM_CATEGORIES: `${PREFIX}custom_categories`,
  HIDDEN_CATEGORIES: `${PREFIX}hidden_categories`,
  REVIEWS: `${PREFIX}reviews`,
};

export function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[Storage] Failed reading key "${key}":`, err);
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`[Storage] Failed writing key "${key}":`, err);
    return false;
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (err) {
    console.warn(`[Storage] Failed removing key "${key}":`, err);
  }
}
