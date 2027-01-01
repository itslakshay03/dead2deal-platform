import { LIMITS } from '../../constants/limits';
import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Send, CheckCircle, Package, Building2, User,
  MessageSquare, Calendar, DollarSign, Info, ShieldCheck,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { apiClient } from '../../services/apiClient';
import { createRFQ } from '../../services/rfqService';
import { useAuth } from '../../context/AuthContext';
import { checkContactGuard } from '../../utils/contactGuard';
import styles from './CreateRFQ.module.css';
import { unitLabel } from '../../utils/units.js';

// The listing an RFQ is about is read from the API. There is no demo product to fall back
// to: if the listing cannot be loaded, the buyer is told so instead of quoting a fake one.
const mapListing = (item) => ({
  id: item.id,
  title: item.title || item.productName,
  category: item.category,
  condition: item.condition ? String(item.condition).replace(/_/g, ' ').toLowerCase() : '',
  availableQty: item.quantity,
  moq: item.moq || 1,
  listedPrice: item.unitPrice != null ? Number(item.unitPrice) : null,
  seller: item.seller?.company?.companyName || item.seller?.name || item.company?.companyName || 'Seller',
  sellerId: item.sellerId || item.seller?.id,
  location: [item.locationCity, item.locationState].filter(Boolean).join(', ') || null,
});

const fmtINR = (n) =>
  '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

export default function CreateRFQPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [productError, setProductError] = useState('');

  const [step, setStep] = useState('form');
  const [submittedId, setSubmittedId] = useState(null);
  const [form, setForm] = useState({
    quantity:      '',
    targetPrice:   '',
    deliveryDate:  '',
    message:       '',
    companyName:   user?.company || '',
    contactPerson: user?.name || '',
    gst:           '',
  });
  const totalValue = Number(form.quantity || 0) * Number(form.targetPrice || 0);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingProduct(true);
      setProductError('');
      try {
        // The public product route: buyers are not allowed to read /inventory, and the
        // marketplace view of a listing is the one an RFQ is raised against.
        const res = await apiClient.get(`/products/${productId}`);
        if (cancelled) return;
        const listing = mapListing(res.product || res.item || res);
        setProduct(listing);
        setForm((prev) => ({
          ...prev,
          quantity: prev.quantity || listing.moq || 1,
          targetPrice: prev.targetPrice || listing.listedPrice || '',
        }));
      } catch (err) {
        if (!cancelled) setProductError(err?.message || 'This listing could not be loaded.');
      } finally {
        if (!cancelled) setLoadingProduct(false);
      }
    })();
    return () => { cancelled = true; };
  }, [productId]);

  const handleChange = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    if (errors[field]) setErrors(e => { const n = { ...e }; delete n[field]; return n; });
  };

  const validate = () => {
    const e = {};
    const qty = Number(form.quantity);
    const moq = Number(product.moq || 1);
    const avail = Number(product.availableQty || 9999);
    if (!qty || qty < moq)
      e.quantity = `Minimum order quantity is ${moq.toLocaleString('en-IN')} ${unitLabel(product?.unit, moq)}.`;
    else if (qty > avail)
      e.quantity = `Only ${avail.toLocaleString('en-IN')} ${unitLabel(product?.unit, avail)} available.`;
    if (!Number.isInteger(qty)) e.quantity = `Quantity must be a whole number of ${unitLabel(product?.unit, 2)}.`;
    if (qty > LIMITS.RFQ_MAX_QUANTITY) e.quantity = `Quantity cannot be more than ${LIMITS.RFQ_MAX_QUANTITY.toLocaleString('en-IN')} ${unitLabel(product?.unit, 2)}.`;
    if (form.targetPrice && Number(form.targetPrice) <= 0)
      e.targetPrice = 'Target price must be greater than 0.';
    if (form.targetPrice && Number(form.targetPrice) > LIMITS.RFQ_MAX_PRICE)
      e.targetPrice = `Target price cannot be more than ${LIMITS.RFQ_MAX_PRICE.toLocaleString('en-IN')} per unit.`;
    if (!form.deliveryDate)
      e.deliveryDate = 'Required delivery timeline is required.';
    if (!form.companyName.trim())
      e.companyName = 'Company name is required.';
    if (!form.contactPerson.trim())
      e.contactPerson = 'Contact person name is required.';
    // Anti-circumvention: block contact info in messages
    if (form.message) {
      const guard = checkContactGuard(form.message);
      if (guard.blocked) e.message = guard.reason;
    }
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    if (submitting) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const rfq = await createRFQ({
        inventoryItemId: product.id,
        quantity: Number(form.quantity),
        requestedPrice: form.targetPrice ? Number(form.targetPrice) : undefined,
        message: form.message || undefined,
        notes: form.deliveryDate ? `Required by ${form.deliveryDate}` : undefined,
      });
      setSubmittedId(rfq?.id || null);
      setStep('success');
    } catch (err) {
      // The server knows why it refused (own listing, stock, contact details in the message).
      setSubmitError(err?.message || 'Your RFQ could not be submitted.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProduct) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center', color: '#6b7280' }}>Loading this listing…</div>
    );
  }

  if (productError || !product) {
    // With the navbar, so a bad link leaves the visitor somewhere they can move on from.
    return (
      <div className={styles.page}>
        <PublicNavbar variant="marketplace" />
        <div style={{ padding: '4rem 1.5rem', textAlign: 'center', maxWidth: 560, margin: '0 auto' }}>
          <h1 style={{ fontSize: '1.35rem', margin: '0 0 8px' }}>{productError || 'Listing not found'}</h1>
          <p style={{ color: '#4b5563', fontSize: 14 }}>
            An RFQ has to be raised against a live listing. It may have been sold or withdrawn.
          </p>
          <Link to="/marketplace" style={{ color: '#059669', fontWeight: 700 }}>← Back to the marketplace</Link>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className={styles.page}>
        <PublicNavbar variant="marketplace" />
        <div className={styles.successWrap}>
          <div className={styles.successCard}>
            <div className={styles.successIconWrap}>
              <CheckCircle size={48} strokeWidth={1.5} />
            </div>
            <h1 className={styles.successTitle}>RFQ Submitted!</h1>
            <p className={styles.successSubtitle}>
              Your Request for Quotation has been sent to{' '}
              <strong>{product.seller}</strong>. They will review and respond
              with a commercial offer.
            </p>

            <div className={styles.successMeta}>
              <div className={styles.successMetaRow}>
                <span className={styles.successMetaLabel}>Product</span>
                <span className={styles.successMetaValue}>{product.title || product.name}</span>
              </div>
              <div className={styles.successMetaRow}>
                <span className={styles.successMetaLabel}>Quantity Requested</span>
                <span className={styles.successMetaValue}>
                  {Number(form.quantity).toLocaleString('en-IN')} {unitLabel(product?.unit, form.quantity)}
                </span>
              </div>
              {form.targetPrice && (
                <div className={styles.successMetaRow}>
                  <span className={styles.successMetaLabel}>Target Price</span>
                  <span className={styles.successMetaValue}>{fmtINR(Number(form.targetPrice))} / unit</span>
                </div>
              )}
              {totalValue && (
                <div className={styles.successMetaRow}>
                  <span className={styles.successMetaLabel}>Total Target Value</span>
                  <span className={styles.successMetaGreen}>{fmtINR(totalValue)}</span>
                </div>
              )}
            </div>

            <div className={styles.successNotice}>
              <Info size={14} />
              <span>
                The seller typically responds within <strong>2–3 business days</strong>.
                You will receive a notification when they send their commercial offer.
              </span>
            </div>

            <div className={styles.successActions}>
              <Link to={`/offers/${submittedId}`} className={styles.btnPrimary} id="view-rfq-link">
                <CheckCircle size={16} /> View RFQ Status
              </Link>
              <Link to="/offers" className={styles.btnSecondary} id="all-rfqs-link">
                All RFQs &amp; Offers
              </Link>
              <Link to="/marketplace" className={styles.btnGhost} id="back-to-marketplace-link">
                Back to Marketplace
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── Form ── */
  return (
    <div className={styles.page}>
      <PublicNavbar variant="marketplace" />
      <div className={styles.pageContent}>

        <Link to={`/marketplace/${productId}`} className={styles.backLink}>
          <ArrowLeft size={15} /> Back to Product
        </Link>

        <div className={styles.pageGrid}>

          {/* ── Left: Form ── */}
          <div className={styles.formCol}>
            <div className={styles.formHeader}>
              <h1 className={styles.formTitle}>Request for Quotation</h1>
              <p className={styles.formSubtitle}>
                Submit a formal B2B quote request. The seller will review and respond with
                a commercial offer.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate>

              {submitError && (
                <div role="alert" style={{
                  background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b',
                  borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14,
                }}>
                  <strong>Your RFQ was not sent.</strong> {submitError}
                </div>
              )}

              {/* Request Details */}
              <div className={styles.section}>
                <p className={styles.sectionTitle}>
                  <Package size={14} /> Request Details
                </p>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="rfq-qty">
                      Quantity Required <span className={styles.req}>*</span>
                    </label>
                    <input
                      id="rfq-qty"
                      type="number"
                      className={`${styles.input} ${errors.quantity ? styles.inputError : ''}`}
                      value={form.quantity}
                      onChange={e => handleChange('quantity', e.target.value)}
                      min={product.moq || 1}
                      max={Math.min(product.availableQty || LIMITS.RFQ_MAX_QUANTITY, LIMITS.RFQ_MAX_QUANTITY)}
                      step="1" inputMode="numeric" 
                      placeholder={`Min. ${(product.moq || 1).toLocaleString('en-IN')} ${unitLabel(product.unit, product.moq || 1)}`}
                    />
                    {errors.quantity && <span className={styles.error}>{errors.quantity}</span>}
                    <span className={styles.hint}>
                      Available: {(product.availableQty || 'N/A').toLocaleString?.('en-IN') || product.availableQty} {unitLabel(product.unit, product.availableQty)}
                      {product.moq > 1 && ` · MOQ: ${product.moq} ${unitLabel(product.unit, product.moq)}`}
                    </span>
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="rfq-price">
                      Target Price (₹/unit)
                    </label>
                    <div className={styles.inputAddon}>
                      <DollarSign size={14} className={styles.addonIcon} />
                      <input
                        id="rfq-price"
                        type="number"
                        className={`${styles.input} ${styles.inputWithAddon} ${errors.targetPrice ? styles.inputError : ''}`}
                        value={form.targetPrice}
                        onChange={e => handleChange('targetPrice', e.target.value)}
                        placeholder={`Listed at ${fmtINR(product.listedPrice || 0)}`}
                        min={0}
                        max={LIMITS.RFQ_MAX_PRICE}
                      />
                    </div>
                    {errors.targetPrice && <span className={styles.error}>{errors.targetPrice}</span>}
                    <span className={styles.hint}>Leave blank to let the seller quote their best price.</span>
                  </div>
                </div>

                {totalValue && (
                  <div className={styles.totalBanner}>
                    <span className={styles.totalLabel}>Total Target Value</span>
                    <span className={styles.totalValue}>{fmtINR(totalValue)}</span>
                    <span className={styles.totalSub}>
                      {Number(form.quantity).toLocaleString('en-IN')} {unitLabel(product?.unit, form.quantity)} × {fmtINR(Number(form.targetPrice))} / {unitLabel(product?.unit, 2)}
                    </span>
                  </div>
                )}

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-delivery">
                    Required Delivery Timeline <span className={styles.req}>*</span>
                  </label>
                  <div className={styles.inputAddon}>
                    <Calendar size={14} className={styles.addonIcon} />
                    <input
                      id="rfq-delivery"
                      type="text"
                      className={`${styles.input} ${styles.inputWithAddon} ${errors.deliveryDate ? styles.inputError : ''}`}
                      value={form.deliveryDate}
                      onChange={e => handleChange('deliveryDate', e.target.value)}
                      placeholder="e.g. Within 30 days, By Dec 2026…"
                    />
                  </div>
                  {errors.deliveryDate && <span className={styles.error}>{errors.deliveryDate}</span>}
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-message">
                    Additional Requirements or Message
                  </label>
                  <textarea
                    maxLength={2000}
                    id="rfq-message"
                    className={`${styles.textarea} ${errors.message ? styles.inputError : ''}`}
                    value={form.message}
                    onChange={e => handleChange('message', e.target.value)}
                    placeholder="Include packaging requirements, certifications, inspection access, part numbers, technical specs…"
                    rows={4}
                  />
                  {errors.message && (
                    <span className={styles.error}>
                      <ShieldCheck size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {errors.message}
                    </span>
                  )}
                </div>
              </div>

              {/* Business Information */}
              <div className={styles.section}>
                <p className={styles.sectionTitle}>
                  <Building2 size={14} /> Business Information
                </p>

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="rfq-company">
                    Company Name <span className={styles.req}>*</span>
                  </label>
                  <div className={styles.inputAddon}>
                    <Building2 size={14} className={styles.addonIcon} />
                    <input
                      id="rfq-company"
                      type="text"
                      className={`${styles.input} ${styles.inputWithAddon} ${errors.companyName ? styles.inputError : ''}`}
                      value={form.companyName}
                      onChange={e => handleChange('companyName', e.target.value)}
                      maxLength={160}
                      placeholder="Your registered business name"
                    />
                  </div>
                  {errors.companyName && <span className={styles.error}>{errors.companyName}</span>}
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="rfq-contact">
                      Contact Person <span className={styles.req}>*</span>
                    </label>
                    <div className={styles.inputAddon}>
                      <User size={14} className={styles.addonIcon} />
                      <input
                        id="rfq-contact"
                        type="text"
                        className={`${styles.input} ${styles.inputWithAddon} ${errors.contactPerson ? styles.inputError : ''}`}
                        value={form.contactPerson}
                        onChange={e => handleChange('contactPerson', e.target.value)}
                        maxLength={120}
                        placeholder="Full name"
                      />
                    </div>
                    {errors.contactPerson && <span className={styles.error}>{errors.contactPerson}</span>}
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label} htmlFor="rfq-gst">
                      GSTIN (optional)
                    </label>
                    <input
                      id="rfq-gst"
                      type="text"
                      className={styles.input}
                      value={form.gst}
                      onChange={e => handleChange('gst', e.target.value)}
                      placeholder="e.g. 07AABCU9603R1ZX"
                      maxLength={15}
                    />
                  </div>
                </div>

                {/* Platform communication notice — replaces removed email/phone fields */}
                <div className={styles.platformNotice}>
                  <ShieldCheck size={14} />
                  <span>
                    Your contact details are securely linked to your Dead2Deal account.
                    All communication with the seller happens through the platform.
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                id="submit-rfq-btn"
                disabled={submitting}
              >
                <Send size={16} />
                {submitting ? 'Submitting…' : 'Submit RFQ'}
              </button>

              <p className={styles.submitNote}>
                By submitting, you agree to Dead2Deal's B2B platform terms. This is not a
                binding purchase order — the seller must respond with a formal offer before
                any transaction proceeds.
              </p>
            </form>
          </div>

          {/* ── Right: Product Summary ── */}
          <aside className={styles.sideCol}>
            <div className={styles.productCard}>
              <p className={styles.productCardLabel}>You are quoting for</p>
              <h2 className={styles.productCardTitle}>{product.title || product.name}</h2>
              <div className={styles.productCardMeta}>
                <div className={styles.productCardRow}>
                  <span className={styles.productCardKey}>Category</span>
                  <span className={styles.productCardVal}>{product.category}</span>
                </div>
                <div className={styles.productCardRow}>
                  <span className={styles.productCardKey}>Condition</span>
                  <span className={styles.productCardVal}>{product.condition}</span>
                </div>
                <div className={styles.productCardRow}>
                  <span className={styles.productCardKey}>Available Qty</span>
                  <span className={styles.productCardVal}>
                    {(product.availableQty || '—').toLocaleString?.('en-IN') || product.availableQty} {unitLabel(product.unit, product.availableQty)}
                  </span>
                </div>
                {product.moq > 1 && (
                  <div className={styles.productCardRow}>
                    <span className={styles.productCardKey}>Min. Order Qty</span>
                    <span className={styles.productCardVal}>{product.moq} {unitLabel(product.unit, product.moq)}</span>
                  </div>
                )}
                <div className={styles.productCardRow}>
                  <span className={styles.productCardKey}>Listed Price</span>
                  <span className={styles.productCardVal}>
                    {product.listedPrice ? fmtINR(product.listedPrice) + ' / unit' : 'Negotiable'}
                  </span>
                </div>
                <div className={styles.productCardRow}>
                  <span className={styles.productCardKey}>Seller</span>
                  <span className={styles.productCardVal}>{product.seller}</span>
                </div>
                {product.location && (
                  <div className={styles.productCardRow}>
                    <span className={styles.productCardKey}>Location</span>
                    <span className={styles.productCardVal}>{product.location}</span>
                  </div>
                )}
              </div>
              <Link
                to={`/marketplace/${productId}`}
                className={styles.viewProductLink}
                id="view-product-detail-link"
              >
                View Full Listing ↗
              </Link>
            </div>

            <div className={styles.trustCard}>
              <p className={styles.trustTitle}>B2B Trust &amp; Transparency</p>
              <ul className={styles.trustList}>
                <li>✓ {product?.seller?.isVerified ? 'Verified seller listing' : 'Seller-declared listing'}</li>
                <li>✓ Seller-declared condition</li>
                <li>✓ Your RFQ is secure and private</li>
                <li>✓ No commitment until offer accepted</li>
                <li>✓ Negotiation supported on platform</li>
              </ul>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}
