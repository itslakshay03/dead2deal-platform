import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, Send, CheckCircle } from 'lucide-react';
import styles from './Modal.module.css';
import { createOfferFromModal, addOffer } from '../../data/offers';
import { useNotifications } from '../../context/NotificationsContext';
import { NOTIF_TYPE } from '../../data/notifications';

const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

export default function RFQModal({ isOpen, onClose, product }) {
  const { triggerWorkflowNotif, addNotification } = useNotifications();
  const [step, setStep] = useState('form'); // 'form' | 'success'
  const [submittedId, setSubmittedId] = useState(null);
  const [form, setForm] = useState({
    quantity: product?.moq || 1,
    targetPrice: '',
    message: '',
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
  });
  const [errors, setErrors] = useState({});
  const firstInputRef = useRef(null);

  // Lock scroll while open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => firstInputRef.current?.focus(), 100);
    } else {
      document.body.style.overflow = '';
      setStep('form');
      setErrors({});
      setSubmittedId(null);
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Keyboard close
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const validate = () => {
    const e = {};
    if (!form.quantity || form.quantity < (product.moq || 1))
      e.quantity = `Minimum order quantity is ${product.moq || 1} units`;
    if (!form.companyName.trim()) e.companyName = 'Company name is required';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Valid business email is required';
    if (!form.phone.trim()) e.phone = 'Contact number is required';
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    // Persist to localStorage via offers.js
    const newOffer = createOfferFromModal({
      type: 'RFQ',
      product,
      formData: form,
      buyerInfo: { sellerName: product.seller || 'Seller', buyerId: 'buyer_001' },
    });
    addOffer(newOffer);
    setSubmittedId(newOffer.id);
    setStep('success');

    // Notify seller: RFQ received
    triggerWorkflowNotif('seller', NOTIF_TYPE.RFQ_RECEIVED, {
      offerId:      newOffer.id,
      productTitle: product.title || product.name,
      quantity:     Number(form.quantity),
      buyerCompany: form.companyName || 'A Buyer',
      sellerName:   product.seller || 'Seller',
    });
    // Notify buyer (current user): RFQ submitted confirmation
    addNotification({
      type:        NOTIF_TYPE.RFQ_SUBMITTED,
      category:    'Transactions',
      title:       'RFQ Submitted',
      description: `Your RFQ for "${product.title || product.name}" (${form.quantity} units) has been submitted.`,
      actionLabel: 'Track RFQ',
      actionPath:  `/offers/${newOffer.id}`,
      relatedType: 'offer',
      relatedId:   newOffer.id,
    });
  };

  const handleChange = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    if (errors[field]) setErrors(e => { const n = { ...e }; delete n[field]; return n; });
  };

  const totalValue = form.quantity && form.targetPrice
    ? form.quantity * Number(form.targetPrice)
    : null;

  return (
    <div
      className={styles.overlay}
      onClick={e => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rfq-modal-title"
    >
      <div className={styles.modal}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div>
            <h2 id="rfq-modal-title" className={styles.modalTitle}>Send RFQ</h2>
            <p className={styles.modalSubtitle}>Request for Quotation — {product.title}</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close" type="button">
            <X size={18} />
          </button>
        </div>

        {step === 'form' ? (
          <form onSubmit={handleSubmit} noValidate>
            {/* Product Summary */}
            <div className={styles.productSummary}>
              <img
                src={product.images[0]}
                alt={product.title}
                className={styles.summaryImg}
                onError={e => { e.target.src = 'https://images.unsplash.com/photo-1553413077-190dd305871c?w=80&q=60'; }}
              />
              <div className={styles.summaryInfo}>
                <span className={styles.summaryTitle}>{product.title}</span>
                <span className={styles.summaryPrice}>
                  ₹{formatINR(product.pricePerUnit)} / unit &nbsp;·&nbsp; MOQ: {product.moq} units
                </span>
              </div>
            </div>

            <div className={styles.modalBody}>
              {/* Row: Quantity + Target Price */}
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-quantity">
                    Quantity Required <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="rfq-quantity"
                    ref={firstInputRef}
                    type="number"
                    className={`${styles.input} ${errors.quantity ? styles.inputError : ''}`}
                    value={form.quantity}
                    min={product.moq || 1}
                    onChange={e => handleChange('quantity', e.target.value)}
                    placeholder={`Min ${product.moq} units`}
                  />
                  {errors.quantity && <span className={styles.errorMsg}>{errors.quantity}</span>}
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-target-price">
                    Target Price / Unit (₹) <span className={styles.optional}>(optional)</span>
                  </label>
                  <input
                    id="rfq-target-price"
                    type="number"
                    className={styles.input}
                    value={form.targetPrice}
                    onChange={e => handleChange('targetPrice', e.target.value)}
                    placeholder="Your target price"
                  />
                  {totalValue && (
                    <span className={styles.calcNote}>
                      Estimated total: ₹{formatINR(totalValue)}
                    </span>
                  )}
                </div>
              </div>

              {/* Message */}
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="rfq-message">
                  Message to Seller
                </label>
                <textarea
                  id="rfq-message"
                  className={styles.textarea}
                  value={form.message}
                  onChange={e => handleChange('message', e.target.value)}
                  placeholder="Describe your requirement, delivery timeline, preferred terms..."
                  rows={3}
                />
              </div>

              <div className={styles.divider} />
              <p className={styles.sectionLabel}>Your Business Details</p>

              {/* Row: Company + Contact */}
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-company">
                    Company Name <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="rfq-company"
                    type="text"
                    className={`${styles.input} ${errors.companyName ? styles.inputError : ''}`}
                    value={form.companyName}
                    onChange={e => handleChange('companyName', e.target.value)}
                    placeholder="Your company name"
                  />
                  {errors.companyName && <span className={styles.errorMsg}>{errors.companyName}</span>}
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-contact">Contact Person</label>
                  <input
                    id="rfq-contact"
                    type="text"
                    className={styles.input}
                    value={form.contactPerson}
                    onChange={e => handleChange('contactPerson', e.target.value)}
                    placeholder="Your name"
                  />
                </div>
              </div>

              {/* Row: Email + Phone */}
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-email">
                    Business Email <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="rfq-email"
                    type="email"
                    className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
                    value={form.email}
                    onChange={e => handleChange('email', e.target.value)}
                    placeholder="you@company.com"
                  />
                  {errors.email && <span className={styles.errorMsg}>{errors.email}</span>}
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-phone">
                    Contact Number <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="rfq-phone"
                    type="tel"
                    className={`${styles.input} ${errors.phone ? styles.inputError : ''}`}
                    value={form.phone}
                    onChange={e => handleChange('phone', e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                  />
                  {errors.phone && <span className={styles.errorMsg}>{errors.phone}</span>}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className={styles.modalFooter}>
              <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
              <button type="submit" className={styles.submitBtn} id="rfq-submit-btn">
                <Send size={15} />
                Send RFQ
              </button>
            </div>
          </form>
        ) : (
          /* Success State */
          <div className={styles.successState}>
            <div className={styles.successIcon}>
              <CheckCircle size={48} />
            </div>
            <h3 className={styles.successTitle}>RFQ Sent Successfully!</h3>
            <p className={styles.successDesc}>
              Your Request for Quotation has been sent to the <strong>{product.title}</strong> seller.
              You can expect a response within 24 business hours.
            </p>
            <div className={styles.successRef}>
              <span>RFQ Reference</span>
              <strong>{submittedId || `D2D-RFQ-${Date.now().toString().slice(-8)}`}</strong>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
              {submittedId && (
                <Link
                  to={`/offers/${submittedId}`}
                  className={styles.submitBtn}
                  onClick={onClose}
                  style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  View RFQ →
                </Link>
              )}
              <button className={styles.cancelBtn} onClick={onClose}>
                Back to Product
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
