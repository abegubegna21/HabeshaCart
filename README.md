# HabeshaCart — Premium Ethiopian E-Commerce Marketplace

**Tagline:** *Discover Ethiopia. Shop Smarter.*

HabeshaCart is a frontend-only Ethiopian online marketplace built exclusively with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** — with zero frontend frameworks or external CSS libraries.

## Features Implemented

- **Ethiopian Marketplace Identity:** ETB currency formatting, realistic Ethiopian sample products (Habesha Kemis, Jebena coffee sets, Modjo leather shoes, Yirgacheffe coffee, electronics, books), Ethiopian regions & Addis Ababa sub-cities in checkout, and local payment method simulations (Cash on Delivery, Bank Transfer, Telebirr, CBE Birr).
- **Complete Multi-Page Navigation:** Sticky responsive navigation bar, mobile slide-out drawer, live global search overlay, dark/light theme toggle, and dedicated pages (`index.html`, `pages/shop.html`, `pages/wishlist.html`, `pages/about.html`, `pages/contact.html`).
- **Shop Catalogue (`pages/shop.html`):** Live search, category filter with dynamic counts, min/max ETB price filter, minimum rating filter, deals filter, 5 sorting modes, grid/list view toggle, pagination, loading skeletons, and empty states.
- **Interactive Modals & Drawers:** Product Details / Quick View modal (color/finish swatches, size/option selector, quantity stepper, `Buy Now` shortcut, Escape-to-close), Shopping Bag drawer with free-delivery threshold tracker (`5,000 ETB`) and simulated promo codes (`ETHIO10`, `ADDISFREE`), Product Comparison tray & side-by-side modal (up to 4 products), 4-step Checkout simulation, and Frontend Demo Account modal (login/register, password visibility toggle, local order history with item breakdown).
- **Apple/iPhone-Inspired Responsive UI:** Frosted translucent sticky navbar, interactive Hero Spotlight switcher, Bento editorial grids, scroll-reveal motion, dark/light Pro mode toggle, and a frosted mobile bottom tab bar (`Home`, `Shop`, `Search`, `Wishlist`, `Bag`) with iOS-style bottom-sheet modals on narrow viewports.
- **Persistence & Extras:** `LocalStorage` persistence for cart, wishlist, comparison list, promo code, recently viewed products, theme preference, newsletter signups, and demo orders; live Flash Deals countdown timer; toast notifications; back-to-top button.

## Project Structure

```text
HabeshaCart/
├── index.html
├── pages/
│   ├── shop.html
│   ├── wishlist.html
│   ├── about.html
│   └── contact.html
├── css/
│   ├── style.css
│   ├── components.css
│   ├── animations.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── products.js
│   ├── cart.js
│   ├── wishlist.js
│   ├── filters.js
│   ├── checkout.js
│   ├── storage.js
│   └── utils.js
├── assets/
│   ├── images/
│   │   ├── products/
│   │   ├── categories/
│   │   └── banners/
│   └── icons/
└── README.md
```

## How to Run (VS Code Live Server)

Because HabeshaCart uses native ES6 JavaScript modules (`<script type="module">`), serve the project over HTTP rather than opening files via `file://`.

1. Open the `HabeshaCart` folder in **Visual Studio Code**.
2. Install/enable the **Live Server** extension (`ritwickdey.LiveServer`).
3. Right-click `index.html` and select **Open with Live Server** (or click **Go Live** in the bottom status bar).

*(Alternatively, run `npx serve .` or `python -m http.server 5500` in the project directory and visit `http://localhost:5500`.)*

## Adding Real Product & Category Images

All products and categories default to `image: null`, rendering clean neutral editorial frames with category icons. To attach real photos:

1. Place images inside `assets/images/products/` or `assets/images/categories/`.
2. Update the corresponding item's `image` field in `js/products.js` (e.g., `image: 'assets/images/products/habesha-kemis.jpg'`).
3. Images automatically render with `object-fit: cover` and fall back gracefully to the placeholder if a file is missing.

