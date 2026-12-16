import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';

const FAQS = [
  {
    q: 'How does delivery work in Addis Ababa and regional cities?',
    a: 'Orders over 5,000 ETB qualify for free standard delivery in Addis Ababa. Orders under 5,000 ETB carry a flat 180 ETB Addis fee, with regional courier options calculated during checkout.',
  },
  {
    q: 'Are Telebirr and CBE Birr payments live right now?',
    a: 'This release is a frontend-only commercial demonstration. Checkout supports Cash on Delivery, Bank Transfer, Telebirr, and CBE Birr as simulated flows without processing real money.',
  },
  {
    q: 'How can an Ethiopian seller list products on HabeshaCart?',
    a: 'Local makers, fashion studios, and electronics retailers can send an inquiry via the form on this page. Our merchant team verifies business registration and product quality prior to onboarding.',
  },
];

export default function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    document.title = 'Contact & Support — HabeshaCart';
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) nextErrors.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (trimmedSubject.length < 3) nextErrors.subject = 'Enter a brief subject.';
    if (trimmedMessage.length < 10) {
      nextErrors.message = 'Message must be at least 10 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
    setFeedback(
      `Thank you, ${trimmedName}. Your demo inquiry has been recorded by HabeshaCart Support.`
    );
    showToast('Message sent to HabeshaCart Support (Demo).', 'success');
  }

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Contact &amp; Support</span>
          </nav>
          <h1 className="page-hero__title">We&apos;re Here to Help</h1>
          <p className="page-hero__subtitle">
            Reach our Addis Ababa marketplace support desk or browse frequently asked questions
            below.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container contact-grid">
          {/* Contact Form */}
          <div className="surface-card">
            <h2 className="contact-heading">Send Us a Message</h2>
            <p className="text-sm text-muted mb-18">
              Frontend demonstration form — validates your input locally and displays confirmation.
            </p>

            <form
              id="hc-contact-form"
              noValidate
              className="flex-col gap-14"
              onSubmit={handleSubmit}
            >
              <div className="field">
                <label className="field__label" htmlFor="ct-name">
                  Full Name
                </label>
                <input
                  className="input"
                  id="ct-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <span className="field__error" id="ct-name-err">
                  {errors.name || ''}
                </span>
              </div>
              <div className="field">
                <label className="field__label" htmlFor="ct-email">
                  Email Address
                </label>
                <input
                  className="input"
                  id="ct-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <span className="field__error" id="ct-email-err">
                  {errors.email || ''}
                </span>
              </div>
              <div className="field">
                <label className="field__label" htmlFor="ct-subject">
                  Subject
                </label>
                <input
                  className="input"
                  id="ct-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <span className="field__error" id="ct-subject-err">
                  {errors.subject || ''}
                </span>
              </div>
              <div className="field">
                <label className="field__label" htmlFor="ct-message">
                  Message
                </label>
                <textarea
                  className="textarea"
                  id="ct-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <span className="field__error" id="ct-message-err">
                  {errors.message || ''}
                </span>
              </div>
              <button type="submit" className="btn btn--primary">
                Send Message
              </button>
              <p
                id="hc-contact-feedback"
                className="contact-feedback"
                aria-live="polite"
                style={feedback ? { color: 'var(--color-success)' } : undefined}
              >
                {feedback}
              </p>
            </form>
          </div>

          {/* Support Details & FAQ */}
          <div className="flex-col gap-20">
            <div className="surface-card">
              <h2 className="contact-heading">Addis Ababa Support Desk</h2>
              <div className="contact-details-list">
                <div>
                  <strong>Address:</strong> Bole Medhanialem, Cameroon St, Addis Ababa, Ethiopia
                </div>
                <div>
                  <strong>Phone:</strong> +251 11 667 8900 / +251 91 100 4500
                </div>
                <div>
                  <strong>Email:</strong> support@habeshacart.et
                </div>
                <div>
                  <strong>Hours:</strong> Monday – Saturday, 8:30 AM – 6:30 PM (EAT)
                </div>
              </div>
            </div>

            <div>
              <h2 className="contact-heading">Frequently Asked Questions</h2>

              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className={`accordion-item ${isOpen ? 'is-open' : ''}`}>
                    <button
                      type="button"
                      className="accordion-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq((prev) => (prev === idx ? -1 : idx))}
                    >
                      <span>{item.q}</span>
                      <span>+</span>
                    </button>
                    <div className="accordion-content">{item.a}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
