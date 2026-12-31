import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, Tag, CheckCircle } from 'lucide-react';
import styles from './Modal.module.css';
import { createRFQ } from '../../services/rfqService';
import { useAuth } from '../../context/AuthContext';
import { formatINR } from '../../utils/currency.js';



export default function OfferModal({ isOpen, onClose, product }) {
  const { user } = useAuth();
  const [step, setStep] = useState('form');
  const [submittedId, setSubmittedId] = useState(null);
  const [form, setForm] = useState({
    quantity: product?.moq || 1,
    offerPrice: '',
    message: '',
    companyName: user?.company || '',
    validFor: '7',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const firstInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (!form.companyName && user?.company) {
        setForm(f => ({ ...f, companyName: user.company }));
      }
      setTimeout(() => firstInputRef.current?.focus(), 100);
    } else {
      document.body.style.overflow = '';
      setStep('form');
      setErrors({});
      setSubmittedId(null);
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen, user]);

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
      e.quantity = `Minimum order quantity is ${product.moq || 1} ${Number(product.moq || 1) === 1 ? 'unit' : 'units'}`;
    if (!form.offerPrice || Number(form.offerPrice) <= 0)
      e.offerPrice = 'Enter your offer price per unit';
    if (!form.companyName.trim()) e.companyName = 'Company name is required';
    return e;
  };

  // A buyer's offer is a request for quotation: it has to reach the platform so the seller can
  // see it. This used to write the offer into the browser's localStorage and show a success
  // screen, so nothing ever arrived at the other side.
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setSubmitError('');
    setSubmitting(true);
    try {
      const rfq = await createRFQ({
        inventoryItemId: product.id,
        quantity: Number(form.quantity),
        requestedPrice: Number(form.offerPrice),
        message: form.message || undefined,
      });
      setSubmittedId(rfq?.id || null);
      setStep('success');
    } catch (err) {
      setSubmitError(err?.message || 'Could not send your offer. Please try again.');
    } finally {
      setSubmitting(false);
    }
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
                width={52}
                height={52}
                loading="lazy"
                decoding="async"
                width={52}
                height={52}
                loading="lazy"
                decoding="async"
                onError={e => { e.target.style.display = 'none'; }}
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
                    placeholder={`Min ${product.moq} ${Number(product.moq) === 1 ? 'unit' : 'units'}`}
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

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="offer-company">
                  Company Name <span className={styles.required}>*</span>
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
            </div>

            <div className={styles.modalFooter} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
              {submitError && (
                <p role="alert" style={{ margin: 0, color: '#b91c1c', fontSize: 13 }}>{submitError}</p>
              )}
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" className={styles.cancelBtn} onClick={onClose} disabled={submitting}>Cancel</button>
                <button
                  type="submit"
                  className={`${styles.submitBtn} ${styles.offerBtn}`}
                  id="offer-submit-btn"
                  disabled={submitting}
                >
                  <Tag size={15} />
                  {submitting ? 'Sending...' : 'Submit Offer'}
                </button>
              </div>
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
              <strong>{form.quantity} {Number(form.quantity) === 1 ? 'unit' : 'units'}</strong> has been sent to the seller on the platform.
              The seller will see it in their requests and can respond with an offer.
            </p>
            <div className={styles.successRef}>
              <span>Offer Reference</span>
              <strong>{submittedId || 'Not recorded'}</strong>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
              {submittedId && (
                <Link
                  to={`/offers/rfq/${submittedId}`}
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
