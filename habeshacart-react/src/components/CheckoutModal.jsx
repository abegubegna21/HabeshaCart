import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ETHIOPIAN_REGIONS, PAYMENT_METHODS } from '../data/constants.js';
import { formatETB } from '../utils/format.js';
import Icon from './Icon.jsx';

export default function CheckoutModal() {
  const { isCheckoutOpen, closeCheckoutModal, currentUser, cartSummary, recordOrder, clearCart } =
    useApp();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('Addis Ababa');
  const [city, setCity] = useState('Addis Ababa');
  const [subCity, setSubCity] = useState('Bole');
  const [street, setStreet] = useState('');
  const [payment, setPayment] = useState('cod');
  const [errors, setErrors] = useState({});
  const [completedOrder, setCompletedOrder] = useState(null);

  useEffect(() => {
    if (isCheckoutOpen) {
      setStep(1);
      setFullName(currentUser.loggedIn ? currentUser.name : '');
      setEmail(currentUser.loggedIn ? currentUser.email : '');
      setPhone(currentUser.loggedIn && currentUser.phone ? currentUser.phone : '');
      setRegion('Addis Ababa');
      setCity('Addis Ababa');
      setSubCity('Bole');
      setStreet('');
      setPayment('cod');
      setErrors({});
      setCompletedOrder(null);
    }
  }, [isCheckoutOpen]);

  function validateStep(currentStep) {
    const nextErrors = {};
    if (currentStep === 1) {
      if (fullName.trim().length < 3) {
        nextErrors.fullName = 'Please enter your full name (at least 3 characters).';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        nextErrors.email = 'Please enter a valid email address.';
      }
      const cleanPhone = phone.replace(/[\s-]/g, '');
      if (!/^(\+251|0)(9|7)\d{8}$/.test(cleanPhone)) {
        nextErrors.phone = 'Enter a valid Ethiopian phone number (e.g. 0911234567 or +251911234567).';
      }
    } else if (currentStep === 2) {
      if (!region) nextErrors.region = 'Select your region.';
      if (city.trim().length < 2) nextErrors.city = 'Enter your city or town.';
      if (subCity.trim().length < 2) nextErrors.subCity = 'Enter your sub-city or woreda.';
      if (street.trim().length < 5) {
        nextErrors.street = 'Please enter a street address or nearby landmark.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleStepSubmit(e) {
    e.preventDefault();
    if (step === 1) {
      if (validateStep(1)) setStep(2);
    } else if (step === 2) {
      if (validateStep(2)) setStep(3);
    } else if (step === 3) {
      setStep(4);
    }
  }

  const regionalExtra = region === 'Addis Ababa' ? 0 : 170;
  const deliveryFee =
    cartSummary.deliveryFee === 0 ? 0 : cartSummary.deliveryFee + regionalExtra;
  const finalTotal = Math.max(
    0,
    cartSummary.subtotal - cartSummary.discountAmount + deliveryFee
  );
  const selectedMethod = PAYMENT_METHODS.find((m) => m.id === payment);

  function handlePlaceOrder() {
    const orderId = `HC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    recordOrder({
      orderId,
      date: new Date().toISOString().slice(0, 10),
      status: 'Confirmed',
      paymentMethod: selectedMethod?.name || 'Cash on Delivery',
      buyerName: fullName.trim(),
      buyerEmail: currentUser.email || email.trim(),
      city: `${city} · ${subCity}`,
      subtotal: cartSummary.subtotal,
      discountAmount: cartSummary.discountAmount,
      deliveryFee,
      total: finalTotal,
      items: cartSummary.items.map((it) => ({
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
    setCompletedOrder({
      orderId,
      fullName: fullName.trim(),
      finalTotal,
    });
  }

  const labels = ['Customer Info', 'Delivery Address', 'Payment Method', 'Order Review'];

  return (
    <div
      className={`modal ${isCheckoutOpen ? 'is-open' : ''}`}
      id="hc-checkout-modal"
      aria-hidden={!isCheckoutOpen}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
    >
      <div className="modal__backdrop" onClick={closeCheckoutModal} />
      <div className="modal__dialog">
        <button
          type="button"
          className="modal__close"
          aria-label="Close checkout"
          onClick={closeCheckoutModal}
        >
          <Icon name="x" size={18} />
        </button>

        <div id="hc-checkout-content">
          {completedOrder ? (
            <div className="empty-state empty-state--solid">
              <div className="empty-state__icon empty-state__icon--success">
                <Icon name="check" size={28} />
              </div>
              <span className="badge badge--gold mb-10">Frontend Simulation Complete</span>
              <h2 className="empty-state__title">Thank you, {completedOrder.fullName}!</h2>
              <p className="empty-state__desc">
                Your simulated HabeshaCart order <strong>{completedOrder.orderId}</strong> for{' '}
                <strong>{formatETB(completedOrder.finalTotal)}</strong> has been recorded in your
                local demo order history. No real payment was charged.
              </p>
              <div className="flex-center">
                <button
                  type="button"
                  className="btn btn--primary"
                  id="co-done-close"
                  onClick={closeCheckoutModal}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div>
              <span className="badge badge--gold">Frontend Checkout Simulation</span>
              <h2 className="co-heading">Complete Your Order</h2>

              <div className="stepper" role="tablist" aria-label="Checkout progress">
                {labels.map((label, index) => {
                  const num = index + 1;
                  const cls = num === step ? 'is-active' : num < step ? 'is-done' : '';
                  return (
                    <div key={label} className={`stepper__step ${cls}`}>
                      <div className="stepper__num">
                        <span>{num < step ? '✓' : num}</span>
                      </div>
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>

              {step === 1 ? (
                <form id="hc-checkout-form" noValidate className="flex-col gap-14" onSubmit={handleStepSubmit}>
                  <div className="field">
                    <label className="field__label" htmlFor="co-fullname">
                      Full Name
                    </label>
                    <input
                      className={`input ${errors.fullName ? 'is-error' : ''}`}
                      id="co-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                    <span className="field__error">{errors.fullName || ''}</span>
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="co-email">
                      Email Address
                    </label>
                    <input
                      className={`input ${errors.email ? 'is-error' : ''}`}
                      id="co-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <span className="field__error">{errors.email || ''}</span>
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="co-phone">
                      Ethiopian Phone Number
                    </label>
                    <input
                      className={`input ${errors.phone ? 'is-error' : ''}`}
                      id="co-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                    <span className="field__error">{errors.phone || ''}</span>
                  </div>
                  <div className="flex-end mt-8">
                    <button type="submit" className="btn btn--primary">
                      Continue to Delivery <Icon name="arrowRight" size={16} />
                    </button>
                  </div>
                </form>
              ) : null}

              {step === 2 ? (
                <form id="hc-checkout-form" noValidate className="flex-col gap-14" onSubmit={handleStepSubmit}>
                  <div className="co-grid-auto gap-14">
                    <div className="field">
                      <label className="field__label" htmlFor="co-region">
                        Region / City Admin
                      </label>
                      <select
                        className={`select ${errors.region ? 'is-error' : ''}`}
                        id="co-region"
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                      >
                        {ETHIOPIAN_REGIONS.map((reg) => (
                          <option key={reg} value={reg}>
                            {reg}
                          </option>
                        ))}
                      </select>
                      <span className="field__error">{errors.region || ''}</span>
                    </div>
                    <div className="field">
                      <label className="field__label" htmlFor="co-city">
                        City / Town
                      </label>
                      <input
                        className={`input ${errors.city ? 'is-error' : ''}`}
                        id="co-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                      <span className="field__error">{errors.city || ''}</span>
                    </div>
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="co-subcity">
                      Sub-City / Woreda
                    </label>
                    <input
                      className={`input ${errors.subCity ? 'is-error' : ''}`}
                      id="co-subcity"
                      type="text"
                      value={subCity}
                      onChange={(e) => setSubCity(e.target.value)}
                    />
                    <span className="field__error">{errors.subCity || ''}</span>
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="co-street">
                      Street Address / Landmark
                    </label>
                    <input
                      className={`input ${errors.street ? 'is-error' : ''}`}
                      id="co-street"
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                    />
                    <span className="field__error">{errors.street || ''}</span>
                  </div>
                  <div className="flex-between mt-8">
                    <button
                      type="button"
                      className="btn btn--outline"
                      id="co-prev"
                      onClick={() => {
                        setErrors({});
                        setStep(1);
                      }}
                    >
                      Back
                    </button>
                    <button type="submit" className="btn btn--primary">
                      Continue to Payment <Icon name="arrowRight" size={16} />
                    </button>
                  </div>
                </form>
              ) : null}

              {step === 3 ? (
                <form id="hc-checkout-form" noValidate onSubmit={handleStepSubmit}>
                  <div className="portal-notice mb-14">
                    <strong>Frontend Demo Notice:</strong> No real payment is processed on this site.
                    Payment selections below simulate a commercial Ethiopian checkout experience.
                  </div>
                  {PAYMENT_METHODS.map((pm) => (
                    <label
                      key={pm.id}
                      className={`payment-option ${payment === pm.id ? 'is-selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="co-payment"
                        value={pm.id}
                        checked={payment === pm.id}
                        onChange={(e) => setPayment(e.target.value)}
                        className="co-payment-radio"
                      />
                      <div>
                        <div className="fw-600 text-lg">{pm.name}</div>
                        <div className="text-sm text-muted mt-4">{pm.desc}</div>
                      </div>
                    </label>
                  ))}
                  <div className="flex-between mt-18">
                    <button
                      type="button"
                      className="btn btn--outline"
                      id="co-prev"
                      onClick={() => {
                        setErrors({});
                        setStep(2);
                      }}
                    >
                      Back
                    </button>
                    <button type="submit" className="btn btn--primary">
                      Review Order <Icon name="arrowRight" size={16} />
                    </button>
                  </div>
                </form>
              ) : null}

              {step === 4 ? (
                <div className="co-grid-gap">
                  <div className="co-grid-review">
                    <div className="co-box">
                      <div className="co-eyebrow fw-600">Customer &amp; Delivery</div>
                      <p className="fw-600 mt-6">{fullName}</p>
                      <p className="text-sm text-subtle">
                        {phone} · {email}
                      </p>
                      <p className="text-sm text-subtle mt-4">
                        {street}, {subCity}, {city}, {region}
                      </p>
                    </div>
                    <div className="co-box">
                      <div className="co-eyebrow fw-600">Payment Method (Demo)</div>
                      <p className="fw-600 mt-6">{selectedMethod?.name || ''}</p>
                      <p className="text-xs text-muted mt-4">
                        Simulated order placement only — no real charge.
                      </p>
                    </div>
                  </div>

                  <div className="co-items-box">
                    <div className="fw-600 mb-10">Order Items ({cartSummary.itemCount})</div>
                    <div className="co-items-list">
                      {cartSummary.items.map((item) => (
                        <div key={item.key} className="flex-between">
                          <span>
                            {item.product.name} × {item.quantity}{' '}
                            {item.color || item.size ? (
                              <small className="text-muted">
                                ({[item.color, item.size].filter(Boolean).join(', ')})
                              </small>
                            ) : null}
                          </span>
                          <strong className="co-item-price">{formatETB(item.lineTotal)}</strong>
                        </div>
                      ))}
                    </div>

                    <div className="co-summary-rows">
                      <div className="flex-between">
                        <span className="text-muted">Subtotal</span>
                        <span>{formatETB(cartSummary.subtotal)}</span>
                      </div>
                      {cartSummary.discountAmount > 0 ? (
                        <div className="flex-between text-success">
                          <span>Promo ({cartSummary.promoCode})</span>
                          <strong>-{formatETB(cartSummary.discountAmount)}</strong>
                        </div>
                      ) : null}
                      <div className="flex-between">
                        <span className="text-muted">Delivery Fee ({region})</span>
                        <span>{deliveryFee === 0 ? 'Free' : formatETB(deliveryFee)}</span>
                      </div>
                      <div className="co-total-row">
                        <strong>Total</strong>
                        <strong className="text-primary">{formatETB(finalTotal)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex-between">
                    <button
                      type="button"
                      className="btn btn--outline"
                      id="co-prev"
                      onClick={() => setStep(3)}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="btn btn--primary"
                      id="co-place-order"
                      onClick={handlePlaceOrder}
                    >
                      <Icon name="check" size={16} /> Place Demo Order
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
