import React, { useState, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Send, CheckCircle, Package, Building2, User,
  MessageSquare, Calendar, DollarSign, Info, ShieldCheck,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { createOfferFromModal, addOffer } from '../../data/offers';
import { getProductById as getStaticProductById } from '../../data/products';
import { sellers } from '../../data/sellers';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { NOTIF_TYPE } from '../../data/notifications';
import { checkContactGuard } from '../../utils/contactGuard';
import styles from './CreateRFQ.module.css';

// ── Product lookup from localStorage and static catalog ────────────
function getProductById(id) {
  try {
    const mpRaw = localStorage.getItem('dead2deal_products');
    if (mpRaw) {
      const found = JSON.parse(mpRaw).find(p => p.id === id);
      if (found) return found;
    }
    const invRaw = localStorage.getItem('dead2deal_inventory');
    if (invRaw) {
      const found = JSON.parse(invRaw).find(p => p.id === id);
      if (found) return found;
    }
  } catch { /* ignore */ }

  const staticProd = getStaticProductById(id);
  if (staticProd) {
    const s = sellers.find(sel => sel.id === staticProd.sellerId);
    return {
      ...staticProd,
      availableQty: staticProd.quantity,
      listedPrice: staticProd.pricePerUnit,
      seller: s?.companyName || 'Verified Enterprise',
      sellerId: staticProd.sellerId,
      location: staticProd.location?.display || 'India',
    };
  }

  return null;
}

const MOCK_FALLBACK = {
  id: 'DEMO',
  title: 'Industrial Machinery (Demo)',
  category: 'Machinery',
  condition: 'Used',
  availableQty: 500,
  moq: 10,
  listedPrice: 45000,
  seller: 'KSB Pumps India Pvt. Ltd.',
  sellerId: 'seller_001',
  location: 'Noida, UP',
};

const fmtINR = (n) =>
  '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

export default function CreateRFQPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { triggerWorkflowNotif, addNotification } = useNotifications();

  const product = useMemo(
    () => getProductById(productId) || MOCK_FALLBACK,
    [productId]
  );

  const [step, setStep] = useState('form');
  const [submittedId, setSubmittedId] = useState(null);
  const [form, setForm] = useState({
    quantity:      product.moq || 1,
    targetPrice:   product.listedPrice || '',
    deliveryDate:  '',
    message:       '',
    companyName:   user?.company || '',
    contactPerson: user?.name || '',
    gst:           '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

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
      e.quantity = `Minimum order quantity is ${moq.toLocaleString('en-IN')} units.`;
    else if (qty > avail)
      e.quantity = `Only ${avail.toLocaleString('en-IN')} units available.`;
    if (form.targetPrice && Number(form.targetPrice) <= 0)
      e.targetPrice = 'Target price must be greater than 0.';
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setSubmitting(true);

    const newOffer = createOfferFromModal({
      type: 'RFQ',
      product,
      formData: form,
      buyerInfo: {
        sellerName: product.seller || 'Seller',
        buyerId: 'buyer_001',
        deliveryTimeline: form.deliveryDate,
      },
    });
    addOffer(newOffer);
    setSubmittedId(newOffer.id);

    triggerWorkflowNotif('seller', NOTIF_TYPE.RFQ_RECEIVED, {
      offerId:      newOffer.id,
      productTitle: product.title || product.name,
      quantity:     Number(form.quantity),
      buyerCompany: form.companyName || 'A Buyer',
      sellerName:   product.seller || 'Seller',
    });
    if (addNotification) {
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
    }

    setSubmitting(false);
    setStep('success');
  };

  const totalValue = form.quantity && form.targetPrice
    ? Number(form.quantity) * Number(form.targetPrice)
    : null;

  /* ── Success ── */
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
                <span className={styles.successMetaLabel}>RFQ Reference</span>
                <span className={styles.successMetaValue}>{submittedId}</span>
              </div>
              <div className={styles.successMetaRow}>
                <span className={styles.successMetaLabel}>Product</span>
                <span className={styles.successMetaValue}>{product.title || product.name}</span>
              </div>
              <div className={styles.successMetaRow}>
                <span className={styles.successMetaLabel}>Quantity Requested</span>
                <span className={styles.successMetaValue}>
                  {Number(form.quantity).toLocaleString('en-IN')} units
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
                      max={product.availableQty || 9999}
                      placeholder={`Min. ${(product.moq || 1).toLocaleString('en-IN')} units`}
                    />
                    {errors.quantity && <span className={styles.error}>{errors.quantity}</span>}
                    <span className={styles.hint}>
                      Available: {(product.availableQty || 'N/A').toLocaleString?.('en-IN') || product.availableQty} units
                      {product.moq > 1 && ` · MOQ: ${product.moq} units`}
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
                      {Number(form.quantity).toLocaleString('en-IN')} units × {fmtINR(Number(form.targetPrice))} / unit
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
                    {(product.availableQty || '—').toLocaleString?.('en-IN') || product.availableQty} units
                  </span>
                </div>
                {product.moq > 1 && (
                  <div className={styles.productCardRow}>
                    <span className={styles.productCardKey}>Min. Order Qty</span>
                    <span className={styles.productCardVal}>{product.moq} units</span>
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
                <li>✓ Verified seller listing</li>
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
