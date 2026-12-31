import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, Send, CheckCircle } from 'lucide-react';
import styles from './Modal.module.css';
import { useAuth } from '../../context/AuthContext';
import { createRFQ } from '../../services/rfqService';
import { formatINR } from '../../utils/currency.js';



export default function RFQModal({ isOpen, onClose, product }) {
  const { user } = useAuth();
  const [step, setStep] = useState('form'); // 'form' | 'success'
  const [submittedId, setSubmittedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [form, setForm] = useState({
    quantity: product?.moq || 1,
    targetPrice: '',
    message: '',
    companyName: user?.company || '',
    contactPerson: user?.name || '',
  });
  const [errors, setErrors] = useState({});
  const firstInputRef = useRef(null);

  // Lock scroll while open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (!form.companyName && user?.company) {
        setForm(f => ({ ...f, companyName: user.company, contactPerson: f.contactPerson || user.name || '' }));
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
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    // This goes to the platform. It used to write the RFQ to localStorage and show a success
    // screen, so the seller never received anything and no record existed.
    setSubmitting(true);
    setSubmitError(null);
    try {
      const rfq = await createRFQ({
        inventoryItemId: product.id,
        quantity: Number(form.quantity),
        requestedPrice: Number(form.targetPrice) || undefined,
        message: form.message || undefined,
      });
      setSubmittedId(rfq?.id || null);
      setStep('success');
    } catch (err) {
      setSubmitError(err?.message || 'Your RFQ could not be sent. Please try again.');
    } finally {
      setSubmitting(false);
    }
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
                width={52}
                height={52}
                loading="lazy"
                decoding="async"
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

              {/* Row: Company + Contact Person */}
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
                  <label className={styles.label} htmlFor="rfq-contact">
                    Contact Person <span className={styles.optional}>(optional)</span>
                  </label>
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
            </div>

            {/* Footer */}
            {submitError && (

              <p role="alert" style={{ color: '#b91c1c', fontSize: 13, margin: '0 0 8px' }}>{submitError}</p>

            )}

            <div className={styles.modalFooter}>
              <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
              <button type="submit" className={styles.submitBtn} id="rfq-submit-btn" disabled={submitting} aria-busy={submitting}>
                <Send size={15} />
                {submitting ? 'Sending…' : 'Send RFQ'}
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
