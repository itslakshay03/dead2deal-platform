import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, Tag, CheckCircle } from 'lucide-react';
import styles from './Modal.module.css';
import { createOfferFromModal, addOffer } from '../../data/offers';

const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

export default function OfferModal({ isOpen, onClose, product }) {
  const [step, setStep] = useState('form');
  const [submittedId, setSubmittedId] = useState(null);
  const [form, setForm] = useState({
    quantity: product?.moq || 1,
    offerPrice: '',
    message: '',
    companyName: '',
    email: '',
    phone: '',
    validFor: '7',
  });
  const [errors, setErrors] = useState({});
  const firstInputRef = useRef(null);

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

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const discount = form.offerPrice && product?.pricePerUnit
    ? Math.round((1 - Number(form.offerPrice) / product.pricePerUnit) * 100)
    : null;

  const totalOfferValue = form.quantity && form.offerPrice
    ? Number(form.quantity) * Number(form.offerPrice)
    : null;

  const validate = () => {
    const e = {};
    if (!form.quantity || form.quantity < (product.moq || 1))
      e.quantity = `Minimum order quantity is ${product.moq || 1} units`;
    if (!form.offerPrice || Number(form.offerPrice) <= 0)
      e.offerPrice = 'Enter your offer price per unit';
    if (!form.companyName.trim()) e.companyName = 'Company name is required';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Valid business email is required';
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    // Persist to localStorage via offers.js
    const newOffer = createOfferFromModal({
      type: 'Offer',
      product,
      formData: form,
      buyerInfo: { sellerName: product.seller || 'Seller', buyerId: 'buyer_001' },
    });
    addOffer(newOffer);
    setSubmittedId(newOffer.id);
    setStep('success');
  };

  const handleChange = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    if (errors[field]) setErrors(e => { const n = { ...e }; delete n[field]; return n; });
  };

  return (
    <div
      className={styles.overlay}
      onClick={e => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-modal-title"
    >
      <div className={styles.modal}>
        {/* Header */}
        <div className={`${styles.modalHeader} ${styles.offerHeader}`}>
          <div>
            <h2 id="offer-modal-title" className={styles.modalTitle}>Make an Offer</h2>
            <p className={styles.modalSubtitle}>{product.title}</p>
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
                  Listed at ₹{formatINR(product.pricePerUnit)} / unit
                </span>
              </div>
            </div>

            <div className={styles.modalBody}>
              {/* Row: Quantity + Offer Price */}
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="offer-quantity">
                    Quantity <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="offer-quantity"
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
                  <label className={styles.label} htmlFor="offer-price">
                    Your Offer (₹/unit) <span className={styles.required}>*</span>
                  </label>
                  <div className={styles.inputWithSuffix}>
                    <span className={styles.inputPrefix}>₹</span>
                    <input
                      id="offer-price"
                      type="number"
                      className={`${styles.inputInner} ${errors.offerPrice ? styles.inputError : ''}`}
                      value={form.offerPrice}
                      onChange={e => handleChange('offerPrice', e.target.value)}
                      placeholder="0"
                      min="1"
                    />
                  </div>
                  {errors.offerPrice && <span className={styles.errorMsg}>{errors.offerPrice}</span>}
                  {discount !== null && discount > 0 && (
                    <span className={styles.discountTag}>
                      <Tag size={11} /> {discount}% below listed price
                    </span>
                  )}
                  {discount !== null && discount < 0 && (
                    <span className={styles.aboveTag}>
                      {Math.abs(discount)}% above listed price
                    </span>
                  )}
                </div>
              </div>

              {/* Total Value */}
              {totalOfferValue && (
                <div className={styles.offerSummary}>
                  <span>Total Offer Value</span>
                  <strong>₹{formatINR(totalOfferValue)}</strong>
                </div>
              )}

              {/* Valid For */}
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="offer-valid">Offer Valid For</label>
                <select
                  id="offer-valid"
                  className={styles.select}
                  value={form.validFor}
                  onChange={e => handleChange('validFor', e.target.value)}
                >
                  <option value="3">3 days</option>
                  <option value="7">7 days</option>
                  <option value="14">14 days</option>
                  <option value="30">30 days</option>
                </select>
              </div>

              {/* Message */}
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="offer-message">Message (optional)</label>
                <textarea
                  id="offer-message"
                  className={styles.textarea}
                  value={form.message}
                  onChange={e => handleChange('message', e.target.value)}
                  placeholder="Explain your offer or any special terms..."
                  rows={2}
                />
              </div>

              <div className={styles.divider} />
              <p className={styles.sectionLabel}>Your Business Details</p>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="offer-company">
                    Company <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="offer-company"
                    type="text"
                    className={`${styles.input} ${errors.companyName ? styles.inputError : ''}`}
                    value={form.companyName}
                    onChange={e => handleChange('companyName', e.target.value)}
                    placeholder="Your company name"
                  />
                  {errors.companyName && <span className={styles.errorMsg}>{errors.companyName}</span>}
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="offer-email">
                    Email <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="offer-email"
                    type="email"
                    className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
                    value={form.email}
                    onChange={e => handleChange('email', e.target.value)}
                    placeholder="you@company.com"
                  />
                  {errors.email && <span className={styles.errorMsg}>{errors.email}</span>}
                </div>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
              <button type="submit" className={`${styles.submitBtn} ${styles.offerBtn}`} id="offer-submit-btn">
                <Tag size={15} />
                Submit Offer
              </button>
            </div>
          </form>
        ) : (
          <div className={styles.successState}>
            <div className={`${styles.successIcon} ${styles.offerSuccessIcon}`}>
              <CheckCircle size={48} />
            </div>
            <h3 className={styles.successTitle}>Offer Submitted!</h3>
            <p className={styles.successDesc}>
              Your offer of <strong>₹{formatINR(Number(form.offerPrice))} / unit</strong> for{' '}
              <strong>{form.quantity} units</strong> has been sent to the seller.
              The seller will review and respond within 48 hours.
            </p>
            <div className={styles.successRef}>
              <span>Offer Reference</span>
              <strong>{submittedId || `D2D-OFR-${Date.now().toString().slice(-8)}`}</strong>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
              {submittedId && (
                <Link
                  to={`/offers/${submittedId}`}
                  className={`${styles.submitBtn} ${styles.offerBtn}`}
                  onClick={onClose}
                  style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  View Offer →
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
