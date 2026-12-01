/**
 * HabeshaCart Multi-Step Checkout & Demo Orders Module
 * Implements a 4-step frontend checkout flow with Ethiopian address fields,
 * local payment method simulations (Cash on Delivery, Bank Transfer, Telebirr, CBE Birr),
 * client-side validation, promo carryover, and LocalStorage order persistence.
 */

import { STORAGE_KEYS, readStorage, writeStorage } from './storage.js';
import { getCartSummary, clearCart } from './cart.js';
import { getAllOrders, getCurrentUser, hasPermission } from './roles.js';
import { formatETB, escapeHTML, icon, showToast } from './utils.js';

const ETHIOPIAN_REGIONS = [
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

const PAYMENT_METHODS = [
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

export function getDemoOrders() {
  return getAllOrders();
}

function saveDemoOrder(order) {
  const existing = getAllOrders();
  writeStorage(STORAGE_KEYS.ORDERS, [order, ...existing]);
  window.dispatchEvent(new CustomEvent('hc:orders-updated'));
}

export function openCheckoutModal() {
  const currentUser = getCurrentUser();
  if (!hasPermission('place_order', currentUser)) {
    const msg = currentUser.loggedIn
      ? 'Only Customer accounts can place orders and make payments. Switch to a Customer account.'
      : 'Please sign in or register as a Customer to place an order.';
    showToast(msg, 'warning');
    window.dispatchEvent(
      new CustomEvent('hc:open-auth', { detail: { role: 'customer', tab: currentUser.loggedIn ? 'login' : 'register' } })
    );
    return;
  }

  const summary = getCartSummary();
  if (summary.items.length === 0) {
    showToast('Add at least one item to your bag before checking out.', 'warning');
    return;
  }

  const modal = document.getElementById('hc-checkout-modal');
  const content = document.getElementById('hc-checkout-content');
  if (!modal || !content) return;

  const formState = {
    step: 1,
    fullName: currentUser.loggedIn ? currentUser.name : '',
    email: currentUser.loggedIn ? currentUser.email : '',
    phone: currentUser.loggedIn && currentUser.phone ? currentUser.phone : '',
    region: 'Addis Ababa',
    city: 'Addis Ababa',
    subCity: 'Bole',
    street: '',
    payment: 'cod',
    errors: {},
  };

  function captureCurrentInputs() {
    if (formState.step === 1) {
      formState.fullName = document.getElementById('co-fullname')?.value ?? formState.fullName;
      formState.email = document.getElementById('co-email')?.value ?? formState.email;
      formState.phone = document.getElementById('co-phone')?.value ?? formState.phone;
    } else if (formState.step === 2) {
      formState.region = document.getElementById('co-region')?.value ?? formState.region;
      formState.city = document.getElementById('co-city')?.value ?? formState.city;
      formState.subCity = document.getElementById('co-subcity')?.value ?? formState.subCity;
      formState.street = document.getElementById('co-street')?.value ?? formState.street;
    }
  }

  function validateStep(step) {
    const errors = {};
    if (step === 1) {
      if (formState.fullName.trim().length < 3) {
        errors.fullName = 'Please enter your full name (at least 3 characters).';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email.trim())) {
        errors.email = 'Please enter a valid email address.';
      }
      const cleanPhone = formState.phone.replace(/[\s-]/g, '');
      if (!/^(\+251|0)(9|7)\d{8}$/.test(cleanPhone)) {
        errors.phone = 'Enter a valid Ethiopian phone number (e.g. 0911234567 or +251911234567).';
      }
    } else if (step === 2) {
      if (!formState.region) errors.region = 'Select your region.';
      if (formState.city.trim().length < 2) errors.city = 'Enter your city or town.';
      if (formState.subCity.trim().length < 2) errors.subCity = 'Enter your sub-city or woreda.';
      if (formState.street.trim().length < 5) {
        errors.street = 'Please enter a street address or nearby landmark.';
      }
    }
    formState.errors = errors;
    return Object.keys(errors).length === 0;
  }

  function renderStepper() {
    const labels = ['Customer Info', 'Delivery Address', 'Payment Method', 'Order Review'];
    return `
      <div class="stepper" role="tablist" aria-label="Checkout progress">
        ${labels
          .map((label, index) => {
            const num = index + 1;
            const cls =
              num === formState.step ? 'is-active' : num < formState.step ? 'is-done' : '';
            return `
              <div class="stepper__step ${cls}">
                <div class="stepper__num"><span>${num < formState.step ? '✓' : num}</span></div>
                <span>${label}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderStepBody() {
    const currentSummary = getCartSummary();

    if (formState.step === 1) {
      return `
        <form id="hc-checkout-form" novalidate style="display:flex; flex-direction:column; gap:14px;">
          <div class="field">
            <label class="field__label" for="co-fullname">Full Name</label>
            <input class="input ${formState.errors.fullName ? 'is-error' : ''}" id="co-fullname" type="text" value="${escapeHTML(formState.fullName)}" placeholder="e.g. Abebe Bikila" required>
            <span class="field__error">${escapeHTML(formState.errors.fullName || '')}</span>
          </div>
          <div class="field">
            <label class="field__label" for="co-email">Email Address</label>
            <input class="input ${formState.errors.email ? 'is-error' : ''}" id="co-email" type="email" value="${escapeHTML(formState.email)}" placeholder="name@example.com" required>
            <span class="field__error">${escapeHTML(formState.errors.email || '')}</span>
          </div>
          <div class="field">
            <label class="field__label" for="co-phone">Ethiopian Phone Number</label>
            <input class="input ${formState.errors.phone ? 'is-error' : ''}" id="co-phone" type="tel" value="${escapeHTML(formState.phone)}" placeholder="0911 234 567 or +251 911 234 567" required>
            <span class="field__error">${escapeHTML(formState.errors.phone || '')}</span>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:8px;">
            <button type="submit" class="btn btn--primary">Continue to Delivery ${icon('arrowRight', 16)}</button>
          </div>
        </form>
      `;
    }

    if (formState.step === 2) {
      return `
        <form id="hc-checkout-form" novalidate style="display:flex; flex-direction:column; gap:14px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:14px;">
            <div class="field">
              <label class="field__label" for="co-region">Region / City Admin</label>
              <select class="select ${formState.errors.region ? 'is-error' : ''}" id="co-region">
                ${ETHIOPIAN_REGIONS.map(
                  (reg) =>
                    `<option value="${escapeHTML(reg)}" ${formState.region === reg ? 'selected' : ''}>${escapeHTML(reg)}</option>`
                ).join('')}
              </select>
              <span class="field__error">${escapeHTML(formState.errors.region || '')}</span>
            </div>
            <div class="field">
              <label class="field__label" for="co-city">City / Town</label>
              <input class="input ${formState.errors.city ? 'is-error' : ''}" id="co-city" type="text" value="${escapeHTML(formState.city)}" placeholder="e.g. Addis Ababa, Hawassa">
              <span class="field__error">${escapeHTML(formState.errors.city || '')}</span>
            </div>
          </div>
          <div class="field">
            <label class="field__label" for="co-subcity">Sub-City / Woreda</label>
            <input class="input ${formState.errors.subCity ? 'is-error' : ''}" id="co-subcity" type="text" value="${escapeHTML(formState.subCity)}" placeholder="e.g. Bole, Kirkos, Yeka, Arada">
            <span class="field__error">${escapeHTML(formState.errors.subCity || '')}</span>
          </div>
          <div class="field">
            <label class="field__label" for="co-street">Street Address / Landmark</label>
            <input class="input ${formState.errors.street ? 'is-error' : ''}" id="co-street" type="text" value="${escapeHTML(formState.street)}" placeholder="e.g. Cameroon St, near Edna Mall, Building 4">
            <span class="field__error">${escapeHTML(formState.errors.street || '')}</span>
          </div>
          <div style="display:flex; justify-content:space-between; gap:10px; margin-top:8px;">
            <button type="button" class="btn btn--outline" id="co-prev">Back</button>
            <button type="submit" class="btn btn--primary">Continue to Payment ${icon('arrowRight', 16)}</button>
          </div>
        </form>
      `;
    }

    if (formState.step === 3) {
      return `
        <form id="hc-checkout-form" novalidate>
          <div style="padding:12px 14px; border-radius:var(--radius-sm); background:var(--color-secondary-soft); border:1px solid rgba(197,155,56,0.4); font-size:0.84rem; margin-bottom:16px;">
            <strong>Frontend Demo Notice:</strong> No real payment is processed on this site. Payment selections below simulate a commercial Ethiopian checkout experience.
          </div>
          ${PAYMENT_METHODS.map(
            (pm) => `
            <label class="payment-option ${formState.payment === pm.id ? 'is-selected' : ''}">
              <input type="radio" name="co-payment" value="${pm.id}" ${formState.payment === pm.id ? 'checked' : ''} style="margin-top:4px; accent-color:var(--color-primary);">
              <div>
                <div style="font-weight:600; font-size:0.94rem;">${escapeHTML(pm.name)}</div>
                <div style="font-size:0.82rem; color:var(--color-text-muted); margin-top:2px;">${escapeHTML(pm.desc)}</div>
              </div>
            </label>
          `
          ).join('')}
          <div style="display:flex; justify-content:space-between; gap:10px; margin-top:18px;">
            <button type="button" class="btn btn--outline" id="co-prev">Back</button>
            <button type="submit" class="btn btn--primary">Review Order ${icon('arrowRight', 16)}</button>
          </div>
        </form>
      `;
    }

    const selectedMethod = PAYMENT_METHODS.find((m) => m.id === formState.payment);
    const regionalExtra = formState.region === 'Addis Ababa' ? 0 : 170;
    const deliveryFee =
      currentSummary.deliveryFee === 0 ? 0 : currentSummary.deliveryFee + regionalExtra;
    const finalTotal = Math.max(
      0,
      currentSummary.subtotal - currentSummary.discountAmount + deliveryFee
    );

    return `
      <div style="display:grid; gap:16px;">
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
          <div style="padding:14px; border:1px solid var(--color-border); border-radius:var(--radius-sm); background:var(--color-bg);">
            <div style="font-size:0.74rem; text-transform:uppercase; color:var(--color-text-muted); font-weight:600;">Customer &amp; Delivery</div>
            <p style="font-weight:600; margin-top:6px;">${escapeHTML(formState.fullName)}</p>
            <p style="font-size:0.84rem; color:var(--color-text-subtle);">${escapeHTML(formState.phone)} · ${escapeHTML(formState.email)}</p>
            <p style="font-size:0.84rem; color:var(--color-text-subtle); margin-top:4px;">${escapeHTML(formState.street)}, ${escapeHTML(formState.subCity)}, ${escapeHTML(formState.city)}, ${escapeHTML(formState.region)}</p>
          </div>
          <div style="padding:14px; border:1px solid var(--color-border); border-radius:var(--radius-sm); background:var(--color-bg);">
            <div style="font-size:0.74rem; text-transform:uppercase; color:var(--color-text-muted); font-weight:600;">Payment Method (Demo)</div>
            <p style="font-weight:600; margin-top:6px;">${escapeHTML(selectedMethod?.name || '')}</p>
            <p style="font-size:0.82rem; color:var(--color-text-muted); margin-top:4px;">Simulated order placement only — no real charge.</p>
          </div>
        </div>

        <div style="border:1px solid var(--color-border); border-radius:var(--radius-sm); padding:14px;">
          <div style="font-weight:600; margin-bottom:10px;">Order Items (${currentSummary.itemCount})</div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${currentSummary.items
              .map(
                (item) => `
              <div style="display:flex; justify-content:space-between; font-size:0.88rem; gap:10px;">
                <span>${escapeHTML(item.product.name)} × ${item.quantity} ${
                  item.color || item.size
                    ? `<small style="color:var(--color-text-muted);">(${escapeHTML([item.color, item.size].filter(Boolean).join(', '))})</small>`
                    : ''
                }</span>
                <strong style="flex-shrink:0;">${formatETB(item.lineTotal)}</strong>
              </div>
            `
              )
              .join('')}
          </div>
          <div style="margin-top:12px; padding-top:12px; border-top:1px solid var(--color-border); display:flex; flex-direction:column; gap:6px; font-size:0.9rem;">
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--color-text-muted);">Subtotal</span>
              <span>${formatETB(currentSummary.subtotal)}</span>
            </div>
            ${
              currentSummary.discountAmount > 0
                ? `
              <div style="display:flex; justify-content:space-between; color:var(--color-success);">
                <span>Promo (${escapeHTML(currentSummary.promoCode)})</span>
                <strong>-${formatETB(currentSummary.discountAmount)}</strong>
              </div>
            `
                : ''
            }
            <div style="display:flex; justify-content:space-between;">
              <span style="color:var(--color-text-muted);">Delivery Fee (${escapeHTML(formState.region)})</span>
              <span>${deliveryFee === 0 ? 'Free' : formatETB(deliveryFee)}</span>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:1.08rem; padding-top:6px; border-top:1px solid var(--color-border);">
              <strong>Total</strong>
              <strong style="color:var(--color-primary);">${formatETB(finalTotal)}</strong>
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; gap:10px;">
          <button type="button" class="btn btn--outline" id="co-prev">Back</button>
          <button type="button" class="btn btn--primary" id="co-place-order">
            ${icon('check', 16)} Place Demo Order
          </button>
        </div>
      </div>
    `;
  }

  function render() {
    content.innerHTML = `
      <div>
        <span class="badge badge--gold">Frontend Checkout Simulation</span>
        <h2 style="font-size:1.6rem; font-weight:700; margin-top:8px;">Complete Your Order</h2>
        ${renderStepper()}
        ${renderStepBody()}
      </div>
    `;

    const form = document.getElementById('hc-checkout-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        captureCurrentInputs();
        if (formState.step === 1) {
          if (!validateStep(1)) {
            render();
            return;
          }
          formState.step = 2;
          render();
        } else if (formState.step === 2) {
          if (!validateStep(2)) {
            render();
            return;
          }
          formState.step = 3;
          render();
        } else if (formState.step === 3) {
          const checked = form.querySelector('input[name="co-payment"]:checked');
          formState.payment = checked ? checked.value : 'cod';
          formState.step = 4;
          render();
        }
      });

      if (formState.step === 3) {
        form.querySelectorAll('input[name="co-payment"]').forEach((radio) => {
          radio.addEventListener('change', (e) => {
            formState.payment = e.target.value;
            render();
          });
        });
      }
    }

    document.getElementById('co-prev')?.addEventListener('click', () => {
      captureCurrentInputs();
      formState.step = Math.max(1, formState.step - 1);
      formState.errors = {};
      render();
    });

    document.getElementById('co-place-order')?.addEventListener('click', () => {
      const latest = getCartSummary();
      const regionalExtra = formState.region === 'Addis Ababa' ? 0 : 170;
      const deliveryFee = latest.deliveryFee === 0 ? 0 : latest.deliveryFee + regionalExtra;
      const finalTotal = Math.max(0, latest.subtotal - latest.discountAmount + deliveryFee);
      const orderId = `HC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const selectedMethod = PAYMENT_METHODS.find((m) => m.id === formState.payment);

      saveDemoOrder({
        orderId,
        date: new Date().toISOString().slice(0, 10),
        status: 'Confirmed',
        paymentMethod: selectedMethod?.name || 'Cash on Delivery',
        buyerName: formState.fullName.trim(),
        buyerEmail: currentUser.email || formState.email.trim(),
        city: `${formState.city} · ${formState.subCity}`,
        subtotal: latest.subtotal,
        discountAmount: latest.discountAmount,
        deliveryFee,
        total: finalTotal,
        items: latest.items.map((it) => ({
          productId: it.product.id,
          name: it.product.name,
          seller: it.product.seller,
          sellerId: it.product.sellerId || 'seed-marketplace',
          quantity: it.quantity,
          price: it.product.price,
        })),
      });

      clearCart();
      showToast(`Demo order ${orderId} confirmed!`, 'success');

      content.innerHTML = `
        <div class="empty-state" style="border-style:solid;">
          <div class="empty-state__icon" style="background:var(--color-primary); color:#FFFFFF;">${icon('check', 28)}</div>
          <span class="badge badge--gold" style="margin-bottom:10px;">Frontend Simulation Complete</span>
          <h2 class="empty-state__title">Thank you, ${escapeHTML(formState.fullName)}!</h2>
          <p class="empty-state__desc">
            Your simulated HabeshaCart order <strong>${orderId}</strong> for <strong>${formatETB(finalTotal)}</strong> has been recorded in your local demo order history. No real payment was charged.
          </p>
          <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn--primary" id="co-done-close">Done</button>
          </div>
        </div>
      `;

      document.getElementById('co-done-close')?.addEventListener('click', () => {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
      });
    });
  }

  render();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}
