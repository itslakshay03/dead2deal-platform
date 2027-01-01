import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, AlertCircle, X, Info, Check } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { createInventoryItem, getInventoryItem, updateInventoryItem as updateInventoryItemApi } from '../../services/inventoryService';
import { useAuth } from '../../context/AuthContext';
import { uploadProductImages } from '../../services/assetService';
import { LIMITS, formatLimit } from '../../constants/limits';
import {
  newInventoryId,
  INVENTORY_STATUS, INVENTORY_CATEGORIES, UNITS,
} from '../../data/inventory';
import styles from './AddInventory.module.css';

// ── Steps config ─────────────────────────────────────────────────
const STEPS = [
  { number: 1, label: 'Product' },
  { number: 2, label: 'Condition' },
  { number: 3, label: 'Quantity & Price' },
  { number: 4, label: 'Evidence' },
  { number: 5, label: 'Review' },
];

const CONDITIONS_OPTIONS = [
  { value: 'New / Unused', label: 'New / Unused', desc: 'Unused inventory in original or unused condition. Never put in service.' },
  { value: 'Open Box',     label: 'Open Box',     desc: 'Packaging opened but product is generally unused. May have been inspected.' },
  { value: 'Used',         label: 'Used',         desc: 'Previously used inventory with normal signs of use and wear.' },
  { value: 'Refurbished',  label: 'Refurbished',  desc: 'Previously used inventory that has been restored or reconditioned.' },
];

// The API speaks the standard condition vocabulary; the form shows friendlier labels.
const CONDITION_TO_API = {
  'New / Unused': 'NEW_UNUSED',
  'Open Box': 'OPEN_BOX',
  'Used': 'USED',
  'Refurbished': 'REFURBISHED',
};

// What the upload endpoint enforces (server/src/middleware/uploadMiddleware.js): five images per
// request, 5 MB each. The form used to say 10 MB, so a seller picked a file the API then refused.
const MAX_PHOTO_MB = 5;
const MAX_PHOTOS = 5;

const FORM_CONDITION = {
  NEW_UNUSED: 'New / Unused',
  OPEN_BOX: 'Open Box',
  USED: 'Used',
  REFURBISHED: 'Refurbished',
};

const fileNameFromUrl = (url) => {
  const clean = String(url || '').split('?')[0];
  const last = clean.split('/').filter(Boolean).pop() || 'Photo';
  return decodeURIComponent(last);
};

const toApiPayload = (form, status, imageUrls = []) => ({
  title: form.title.trim(),
  sku: form.sku?.trim() || undefined,
  // What a GST invoice line needs. Optional, but without it the buyer cannot claim input credit.
  hsnCode: form.hsnCode?.trim() || undefined,
  category: form.category || 'Uncategorised',
  description: form.description || undefined,
  quantity: Number(form.quantity),
  unitPrice: Number(form.pricePerUnit),
  originalPrice: form.referencePrice ? Number(form.referencePrice) : undefined,
  moq: Number(form.moq) || 1,
  unit: form.unit || 'Units',
  condition: CONDITION_TO_API[form.condition] || 'USED',
  status,
  brand: form.brand || undefined,
  model: form.model || undefined,
  locationCity: form.location || undefined,
  images: imageUrls,
});

const fmt = (n) => {
  const num = Number(n);
  if (isNaN(num) || n === '') return '—';
  return `₹${num.toLocaleString('en-IN')}`;
};

// ── Step indicator ────────────────────────────────────────────────
function StepIndicator({ current }) {
  return (
    <div className={styles.stepIndicator}>
      {STEPS.map((s, i) => {
        const done   = s.number < current;
        const active = s.number === current;
        return (
          <div key={s.number} className={`${styles.stepItem} ${active ? styles.stepActive : ''} ${done ? styles.stepDone : ''}`}>
            <div className={styles.stepCircle}>
              {done ? <Check size={13} /> : s.number}
            </div>
            <span className={styles.stepLabel}>{s.label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Step 1 — Product ─────────────────────────────────────────────
function ProductStep({ data, onChange, errors }) {
  const set = (k, v) => { onChange({ ...data, [k]: v }); };
  return (
    <div className={styles.formCard}>
      <div>
        <h2 className={styles.stepHeading}>Product Information</h2>
        <p className={styles.stepSubheading}>Tell us about the inventory you want to list.</p>
      </div>

      <div className={styles.fieldGrid2}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="prd-name">Product Name <span className={styles.required}>*</span></label>
          <input id="prd-name" className={`${styles.input} ${errors.title ? styles.inputError : ''}`}
            placeholder="e.g. Industrial Hydraulic Pump" value={data.title}
            onChange={e => set('title', e.target.value)} />
          {errors.title && <p className={styles.errorMsg}><AlertCircle size={11}/>{errors.title}</p>}
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="prd-sku">SKU / Product ID</label>
          <input id="prd-sku" className={styles.input}
            placeholder="e.g. HYD-2048" value={data.sku}
            onChange={e => set('sku', e.target.value)} />
        </div>
      </div>

      <div className={styles.fieldGrid2}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="prd-category">Category <span className={styles.required}>*</span></label>
          <select id="prd-category" className={`${styles.select} ${errors.category ? styles.inputError : ''}`}
            value={data.category} onChange={e => set('category', e.target.value)}>
            <option value="">Select category…</option>
            {INVENTORY_CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          {errors.category && <p className={styles.errorMsg}><AlertCircle size={11}/>{errors.category}</p>}
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="prd-subcat">Subcategory</label>
          <input id="prd-subcat" className={styles.input}
            placeholder="e.g. Pumps" value={data.subcategory}
            onChange={e => set('subcategory', e.target.value)} />
        </div>
      </div>

      <div className={styles.fieldGrid3}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="prd-hsn">HSN / SAC code (recommended)</label>
          <input id="prd-hsn" className={styles.input}
            placeholder="e.g. 8479" value={data.hsnCode}
            maxLength={20}
            onChange={e => set('hsnCode', e.target.value)} />
          <p style={{ margin: '2px 0 10px', fontSize: '0.75rem', color: '#475569' }}>
            Optional, but recommended: the invoice prints this code, so without it the invoice line
            reads "HSN/SAC: not provided" and the buyer cannot claim input credit on it.
          </p>

          <label className={styles.label} htmlFor="prd-brand">Brand</label>
          <input id="prd-brand" className={styles.input}
            placeholder="e.g. the manufacturer" value={data.brand}
            onChange={e => set('brand', e.target.value)} />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="prd-model">Model</label>
          <input id="prd-model" className={styles.input}
            placeholder="e.g. A10VSO" value={data.model}
            onChange={e => set('model', e.target.value)} />
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="prd-location">Location <span className={styles.required}>*</span></label>
          <input id="prd-location" className={`${styles.input} ${errors.location ? styles.inputError : ''}`}
            placeholder="e.g. Noida, UP" value={data.location}
            onChange={e => set('location', e.target.value)} />
          {errors.location && <p className={styles.errorMsg}><AlertCircle size={11}/>{errors.location}</p>}
        </div>
      </div>

      <div className={`${styles.fieldGroup} ${styles.fieldFull}`}>
        <label className={styles.label} htmlFor="prd-desc">Description <span className={styles.required}>*</span></label>
        <textarea id="prd-desc" className={`${styles.textarea} ${errors.description ? styles.inputError : ''}`}
          placeholder="Describe the inventory, why it's surplus, storage conditions, quantity available..."
          value={data.description} onChange={e => set('description', e.target.value)} rows={4} />
        {errors.description && <p className={styles.errorMsg}><AlertCircle size={11}/>{errors.description}</p>}
      </div>
    </div>
  );
}

// ── Step 2 — Condition ───────────────────────────────────────────
function ConditionStep({ data, onChange, errors }) {
  return (
    <div className={styles.formCard}>
      <div>
        <h2 className={styles.stepHeading}>Seller-Declared Condition</h2>
        <p className={styles.stepSubheading}>
          You are the authoritative source for product condition. Select the condition that accurately describes your inventory.
        </p>
      </div>

      <div className={styles.conditionGrid}>
        {CONDITIONS_OPTIONS.map(opt => (
          <button
            key={opt.value}
            type="button"
            id={`cond-${opt.value.replace(/\s/g, '-').toLowerCase()}`}
            className={`${styles.conditionCard} ${data.condition === opt.value ? styles.conditionCardActive : ''}`}
            onClick={() => onChange({ ...data, condition: opt.value })}
            aria-pressed={data.condition === opt.value}
          >
            <div className={styles.conditionRadio}>
              {data.condition === opt.value && <div className={styles.conditionRadioInner} />}
            </div>
            <div className={styles.conditionText}>
              <span className={styles.conditionLabel}>{opt.label}</span>
              <span className={styles.conditionDesc}>{opt.desc}</span>
            </div>
          </button>
        ))}
      </div>

      {errors.condition && <p className={styles.errorMsg}><AlertCircle size={11}/>{errors.condition}</p>}

      {data.condition && (
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="cond-note">Condition Details (optional)</label>
          <textarea id="cond-note" className={styles.textarea}
            placeholder="Add any specific notes about the condition, storage, or defects…"
            value={data.conditionNote}
            onChange={e => onChange({ ...data, conditionNote: e.target.value })}
            rows={3} />
        </div>
      )}

      <div className={styles.conditionDisclaimer}>
        <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Condition is declared by the seller</strong> and supported by uploaded evidence.
          Dead2Deal does not independently verify physical condition from photographs or documents.
        </span>
      </div>
    </div>
  );
}

// ── Step 3 — Quantity & Pricing ──────────────────────────────────
function PricingStep({ data, onChange, errors }) {
  const set = (k, v) => onChange({ ...data, [k]: v });
  return (
    <div className={styles.formCard}>
      <div>
        <h2 className={styles.stepHeading}>Quantity & Pricing</h2>
        <p className={styles.stepSubheading}>Enter the available quantity and your expected pricing.</p>
      </div>

      <div className={styles.fieldGrid3}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="qty-qty">Available Quantity <span className={styles.required}>*</span></label>
          <input id="qty-qty" type="number" className={`${styles.input} ${errors.quantity ? styles.inputError : ''}`}
            placeholder="500" min="1" max={LIMITS.LISTING_MAX_QUANTITY} value={data.quantity}
            onChange={e => set('quantity', e.target.value)} />
          {errors.quantity && <p className={styles.errorMsg}><AlertCircle size={11}/>{errors.quantity}</p>}
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="qty-unit">Unit</label>
          <select id="qty-unit" className={styles.select} value={data.unit} onChange={e => set('unit', e.target.value)}>
            {UNITS.map(u => <option key={u}>{u}</option>)}
          </select>
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="qty-moq">Min. Order Quantity</label>
          <input id="qty-moq" type="number" className={`${styles.input} ${errors.moq ? styles.inputError : ''}`}
            placeholder="50" min="1" max={LIMITS.LISTING_MAX_QUANTITY} value={data.moq}
            onChange={e => set('moq', e.target.value)} />
          {errors.moq && <p className={styles.errorMsg}><AlertCircle size={11}/>{errors.moq}</p>}
        </div>
      </div>

      <div className={styles.fieldGrid2}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="qty-ref">Original / Reference Value (₹ per unit)</label>
          <input id="qty-ref" type="number" className={styles.input}
            placeholder="e.g. 150000" value={data.referencePrice}
            onChange={e => set('referencePrice', e.target.value)} />
          <p className={styles.helperText}>Your original purchase or cost price. Helps buyers understand the discount.</p>
        </div>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="qty-price">Expected Selling Price (₹ per unit) <span className={styles.required}>*</span></label>
          <input id="qty-price" type="number" className={`${styles.input} ${errors.pricePerUnit ? styles.inputError : ''}`}
            placeholder="e.g. 125000" max={LIMITS.LISTING_MAX_UNIT_PRICE} value={data.pricePerUnit}
            onChange={e => set('pricePerUnit', e.target.value)} />
          {errors.pricePerUnit && <p className={styles.errorMsg}><AlertCircle size={11}/>{errors.pricePerUnit}</p>}
        </div>
      </div>

      {data.pricePerUnit && data.quantity && (
        <div style={{ padding: 'var(--space-4)', background: '#f0fdf4', borderRadius: 'var(--radius-lg)', display: 'flex', gap: 'var(--space-6)' }}>
          <div>
            <p style={{ fontSize: '0.62rem', color: 'var(--color-emerald-700)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 2px' }}>Total Listing Value</p>
            <p style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800, color: 'var(--color-navy-900)', margin: 0, letterSpacing: '-0.03em' }}>
              {fmt(Number(data.pricePerUnit) * Number(data.quantity))}
            </p>
          </div>
          <div>
            <p style={{ fontSize: '0.62rem', color: 'var(--color-gray-500)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 2px' }}>Price Intelligence</p>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)', margin: 0 }}>
              Market pricing recommendation will be provided after submission.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Step 4 — Evidence ────────────────────────────────────────────
function EvidenceStep({ data, onChange }) {
  const fileInputRefs = {
    photos: useRef(), video: useRef(), invoice: useRef(), docs: useRef(),
  };
  // What the browser refuses before the upload does. The API's limits are the real ones; saying
  // them here means a seller is not told after a 5 MB file has spent a minute uploading.
  const [fileError, setFileError] = useState('');
  // Which control the message belongs to. The message used to sit at the bottom of the card,
  // below three other uploads, so a refused photo looked like no message at all.
  const [fileErrorType, setFileErrorType] = useState('');

  const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${(b / 1024).toFixed(0)} KB`);

  const handleFileChange = (type, files) => {
    // The File itself is kept on the entry: the preview needs a name and a URL, but the upload
    // needs the file, and dropping it here is why every photo upload failed at submit time.
    const chosen = Array.from(files);
    if (type === 'photos') {
      // Type as well as size: a .txt sat in the photo list until the API refused it at publish.
      const wrongType = chosen.filter((f) => f.type && !/^image\/(jpeg|png|webp)$/i.test(f.type));
      if (wrongType.length) {
        setFileErrorType(type);
        setFileError(`${wrongType.map((f) => f.name).join(', ')} ${wrongType.length === 1 ? 'is not an image' : 'are not images'}. Photos must be JPG, PNG or WebP.`);
        return;
      }
      const tooBig = chosen.filter((f) => f.size > MAX_PHOTO_MB * 1024 * 1024);
      const room = MAX_PHOTOS - (data.photos || []).length;
      if (tooBig.length) {
        setFileErrorType(type);
        setFileError(`${tooBig.map((f) => f.name).join(', ')} ${tooBig.length === 1 ? 'is' : 'are'} over the ${MAX_PHOTO_MB} MB limit for one photo (${tooBig.map((f) => fmtSize(f.size)).join(', ')}). Remove ${tooBig.length === 1 ? 'it' : 'them'} and pick a smaller file.`);
        return;
      }
      if (chosen.length > room) {
        setFileErrorType(type);
        setFileError(`A listing takes up to ${MAX_PHOTOS} photos, and this one already has ${(data.photos || []).length}.`);
        return;
      }
      setFileErrorType('');
      setFileError('');
    }

    const fileArr = chosen.map(f => ({
      name: f.name, size: f.size, type: f.type, file: f, mockUrl: URL.createObjectURL(f),
    }));

    if (type === 'photos') {
      onChange({ ...data, photos: [...(data.photos || []), ...fileArr] });
    } else if (type === 'video') {
      onChange({ ...data, video: fileArr[0] || null });
    } else if (type === 'invoice') {
      onChange({ ...data, invoice: fileArr[0] || null });
    } else {
      onChange({ ...data, documents: [...(data.documents || []), ...fileArr] });
    }
  };

  const removeFile = (type, idx) => {
    if (type === 'photos') {
      onChange({ ...data, photos: data.photos.filter((_, i) => i !== idx) });
    } else if (type === 'video') {
      onChange({ ...data, video: null });
    } else if (type === 'invoice') {
      onChange({ ...data, invoice: null });
    } else {
      onChange({ ...data, documents: data.documents.filter((_, i) => i !== idx) });
    }
  };


  const DropZone = ({ label, subLabel, type, accept, multiple }) => (
    <div className={styles.uploadSection}>
      <div>
        <p className={styles.uploadLabel}>{label}</p>
        <p className={styles.uploadSubLabel}>{subLabel}</p>
      </div>
      <div
        className={styles.dropZone}
        onClick={() => fileInputRefs[type].current?.click()}
        onDragOver={e => { e.preventDefault(); }}
        onDrop={e => { e.preventDefault(); handleFileChange(type, e.dataTransfer.files); }}
        role="button"
        tabIndex={0}
        aria-label={`Upload ${label}`}
        onKeyDown={e => { if (e.key === 'Enter') fileInputRefs[type].current?.click(); }}
      >
        <div className={styles.dropZoneIcon}>📁</div>
        <p className={styles.dropZoneText}>
          Drag & drop files here, or{' '}
          <span className={styles.dropZoneLink}>browse files</span>
        </p>
        <input
          ref={fileInputRefs[type]} type="file" accept={accept}
          multiple={multiple} style={{ display: 'none' }}
          // The input lives inside the clickable zone, so its own click bubbled back to the
          // wrapper and opened the file picker a second time. Choosing a file in the second
          // dialog then reported nothing on the first one.
          onClick={e => e.stopPropagation()}
          onChange={e => {
            handleFileChange(type, e.target.files);
            // Without this, picking the same file again after removing it fires no change event.
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );

  const FileList = ({ files, type }) => {
    if (!files || (Array.isArray(files) && files.length === 0)) return null;
    const arr = Array.isArray(files) ? files : [files];
    return (
      <div className={styles.fileList}>
        {arr.map((raw, i) => {
          // A photo already saved on the listing is a URL, not a File: it has no size, and the
          // row used to read "undefined" and "NaN KB".
          const stored = typeof raw === 'string';
          const f = stored ? { name: fileNameFromUrl(raw), url: raw } : raw;
          return (
          <div key={i} className={styles.fileItem}>
            {f.type?.startsWith('image') && (f.url || f.mockUrl) ? (
              // A thumbnail is the only way a seller can tell they attached the right photo.
              <img src={f.url || f.mockUrl} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
            ) : (
              <span className={styles.fileIcon}>
                {stored ? '🖼' : f.type?.startsWith('video') ? '🎥' : '📄'}
              </span>
            )}
            <div className={styles.fileInfo}>
              <div className={styles.fileName}>{f.name}</div>
              <div className={styles.fileSize}>{stored ? 'Saved on this listing' : fmtSize(f.size)}</div>
            </div>
            <button className={styles.fileRemove} onClick={() => removeFile(type, i)} aria-label="Remove file">
              <X size={14} />
            </button>
          </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className={styles.formCard}>
      <div>
        <h2 className={styles.stepHeading}>Supporting Evidence</h2>
        <p className={styles.stepSubheading}>
          Upload photos, videos, invoices, and documents to support your listing.
          Evidence is seller-provided and helps buyers make informed decisions.
        </p>
      </div>

      <DropZone label="Product Photos" subLabel={`Upload clear photos of the inventory. JPG, PNG, WebP. Max ${MAX_PHOTO_MB}MB each, up to ${MAX_PHOTOS} photos.`} type="photos" accept="image/*" multiple />
      <FileList files={data.photos} type="photos" />
      {fileError && fileErrorType === 'photos' && (
        <p role="alert" style={{ margin: '4px 0 0', fontSize: 13, color: '#b91c1c' }}>{fileError}</p>
      )}
      {!fileError && (data.photos?.length || 0) > 0 && (
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#047857' }}>
          {data.photos.length} photo{data.photos.length === 1 ? '' : 's'} attached. The first one is the cover photo buyers see.
        </p>
      )}

      <DropZone label="Product Video (optional)" subLabel="Short video walkthrough of the inventory. MP4, MOV. Max 100MB." type="video" accept="video/*" multiple={false} />
      <FileList files={data.video ? [data.video] : []} type="video" />

      <DropZone label="Purchase Invoice / Proof of Ownership" subLabel="Upload original invoice. PDF, JPG, PNG. Max 10MB." type="invoice" accept=".pdf,image/*" multiple={false} />
      <FileList files={data.invoice ? [data.invoice] : []} type="invoice" />

      <DropZone label="Supporting Documents (optional)" subLabel="Test reports, certificates, warranty docs, service records. PDF, JPG. Max 10MB each." type="docs" accept=".pdf,image/*" multiple />
      <FileList files={data.documents} type="docs" />

      {fileError && fileErrorType !== 'photos' && (
        <p role="alert" style={{ margin: '4px 0 0', fontSize: 13, color: '#b91c1c' }}>
          {fileError}
        </p>
      )}

      <p className={styles.uploadDisclaimer}>
        All evidence is seller-provided. Dead2Deal does not independently verify authenticity of uploaded documents.
      </p>
    </div>
  );
}

// ── Step 5 — Review ───────────────────────────────────────────────
function ReviewStep({ data }) {
  const total = Number(data.pricePerUnit || 0) * Number(data.quantity || 0);
  return (
    <div className={styles.formCard}>
      <div>
        <h2 className={styles.stepHeading}>Review Your Listing</h2>
        <p className={styles.stepSubheading}>Check all details before submitting. You can go back to edit any section.</p>
      </div>

      <div className={styles.reviewGrid}>
        <div className={styles.reviewSection}>
          <p className={styles.reviewSectionTitle}>Product</p>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Name</span><span className={styles.reviewVal}>{data.title || '—'}</span></div>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>SKU</span><span className={styles.reviewVal}>{data.sku || '—'}</span></div>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Category</span><span className={styles.reviewVal}>{data.category || '—'}</span></div>
          {data.brand && <div className={styles.reviewRow}><span className={styles.reviewKey}>Brand</span><span className={styles.reviewVal}>{data.brand}</span></div>}
          {data.model && <div className={styles.reviewRow}><span className={styles.reviewKey}>Model</span><span className={styles.reviewVal}>{data.model}</span></div>}
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Location</span><span className={styles.reviewVal}>{data.location || '—'}</span></div>
        </div>

        <div className={styles.reviewSection}>
          <p className={styles.reviewSectionTitle}>Pricing & Quantity</p>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Quantity</span><span className={styles.reviewVal}>{data.quantity || '—'} {data.unit}</span></div>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Min. Order</span><span className={styles.reviewVal}>{data.moq || '—'} {data.unit}</span></div>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Price / Unit</span><span className={styles.reviewVal}>{fmt(data.pricePerUnit)}</span></div>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Total Value</span><span className={styles.reviewVal} style={{ fontWeight: 800, color: 'var(--color-navy-900)' }}>{fmt(total)}</span></div>
        </div>

        <div className={styles.reviewSection}>
          <p className={styles.reviewSectionTitle}>Seller-Declared Condition</p>
          {data.condition
            ? <span className={styles.reviewCondBadge}>{data.condition}</span>
            : <span className={styles.reviewVal}>—</span>
          }
          {data.conditionNote && (
            <div className={styles.reviewRow} style={{ marginTop: 'var(--space-3)' }}>
              <span className={styles.reviewKey}>Condition Notes</span>
              <span className={styles.reviewVal}>{data.conditionNote}</span>
            </div>
          )}
        </div>

        <div className={styles.reviewSection}>
          <p className={styles.reviewSectionTitle}>Evidence</p>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Photos</span><span className={styles.reviewVal}>{data.photos?.length || 0} file(s)</span></div>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Video</span><span className={styles.reviewVal}>{data.video ? '1 file' : 'None'}</span></div>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Invoice</span><span className={styles.reviewVal}>{data.invoice ? '1 file' : 'None'}</span></div>
          <div className={styles.reviewRow}><span className={styles.reviewKey}>Documents</span><span className={styles.reviewVal}>{data.documents?.length || 0} file(s)</span></div>
        </div>
      </div>

      <div style={{ padding: 'var(--space-4)', background: '#f0f9ff', borderRadius: 'var(--radius-lg)', display: 'flex', gap: 'var(--space-2)' }}>
        <Info size={14} style={{ flexShrink: 0, marginTop: 2, color: '#0284c7' }} />
        <p style={{ fontSize: 'var(--font-size-xs)', color: '#0369a1', margin: 0 }}>
          After you publish, the listing goes live in the marketplace and buyers can send you an RFQ on it. Demand estimates, price suggestions and buyer matching are not available yet: you set the price and the terms yourself.
        </p>
      </div>
    </div>
  );
}

// ── Intelligence Result ────────────────────────────────────────────
function IntelligenceResult({ onViewInventory, onGoInventory, wasEditing = false }) {
  // This panel used to print a demand level, a recommended price range, a dead-stock risk and a
  // "recovery strategy" for a listing that had just been created, from a mock generator - while
  // the same screen said Inventory Intelligence is not part of this release. A seller cannot act
  // on an invented number, so the page now confirms the publish and stops.
  return (
    <div className={styles.intelligenceCard}>
      <div className={styles.intelligenceHeader}>
        <div className={styles.intelligenceIconWrap}>✓</div>
        <div>
          <p className={styles.intelligenceTitle}>{wasEditing ? 'Listing updated' : 'Listing published'}</p>
          <p className={styles.intelligenceSubtitle}>
            {wasEditing
              ? 'Your changes are saved and the listing is live in the marketplace, where buyers can raise an RFQ against it.'
              : 'It is live in the marketplace and buyers can raise an RFQ against it.'}
          </p>
        </div>
      </div>

      <p className={styles.strategyText}>
        Demand estimates, price suggestions and buyer matching are not available yet. You set the
        price and the terms; buyers come to you through the marketplace and by RFQ.
      </p>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
        <button className={styles.btnNext} onClick={onViewInventory} id="intel-view-inventory-btn">
          View in Inventory →
        </button>
        <Link to="/marketplace" className={styles.btnBack} style={{ textDecoration: 'none' }}>
          Browse Marketplace
        </Link>
      </div>
    </div>
  );
}

// ── Main AddInventoryPage ─────────────────────────────────────────
export default function AddInventoryPage() {
  const navigate = useNavigate();
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  // "new" and "add" are the create routes, not ids: treating one as an id asked the API for a
  // listing that cannot exist.
  const rawEditId = paramId || searchParams.get('edit');
  const editId = rawEditId && !['new', 'add'].includes(String(rawEditId)) ? rawEditId : null;
  const isEditing = Boolean(editId);

  const [step, setStep] = useState(1);
  const [phase, setPhase] = useState('form'); // 'form' | 'processing' | 'intelligence' | 'success'
  const [errors, setErrors] = useState({});
  const [intelligence, setIntelligence] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [imageError, setImageError] = useState('');
  const [saveWithoutImages, setSaveWithoutImages] = useState(false);

  const [form, setForm] = useState({
    // Step 1
    title: '', sku: '', hsnCode: '', category: '', subcategory: '', brand: '', model: '', location: '', description: '',
    // Step 2
    condition: '', conditionNote: '',
    // Step 3
    quantity: '', unit: 'Units', moq: '', referencePrice: '', pricePerUnit: '', currency: 'INR',
    // Step 4
    photos: [], video: null, invoice: null, documents: [],
  });

  // A draft survives a refresh, a crash or a session that expires mid-form. Photos and documents
  // are files, so only the typed fields are kept.
  //
  // It is keyed per account: one key for the whole browser meant a new seller's form opened
  // pre-filled with the previous account's draft. Sign-out clears the account's key too.
  const { user: draftUser } = useAuth();
  const DRAFT_KEY = `d2d_inventory_draft:${draftUser?.id || 'anonymous'}`;
  const [draftRestored, setDraftRestored] = useState(false);

  useEffect(() => {
    if (isEditing) return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object' && (saved.title || saved.category || saved.description)) {
        setForm((current) => ({ ...current, ...saved, photos: [], video: null, invoice: null, documents: [] }));
        setDraftRestored(true);
      }
    } catch {
      // A corrupt draft is ignored; the form simply starts empty.
    }
  }, [isEditing, DRAFT_KEY]);

  useEffect(() => {
    if (isEditing || phase !== 'form') return;
    try {
      const { photos, video, invoice, documents, ...typed } = form;
      localStorage.setItem(DRAFT_KEY, JSON.stringify(typed));
    } catch {
      // Storage full or unavailable: the draft is a convenience, not the source of truth.
    }
  }, [form, isEditing, phase, DRAFT_KEY]);

  // Pre-load existing inventory data if editing, from the platform rather than the browser's
  // copy: the copy could be stale, or belong to a different device.
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    if (!editId) return undefined;
    let cancelled = false;
    getInventoryItem(editId)
      .then((item) => {
        if (cancelled || !item) return;
        const images = Array.isArray(item.images) ? item.images : [];
        setForm({
          title: item.title || item.productName || '',
          sku: item.sku || '',
          // Saved at create and never loaded back, so an edit silently dropped the HSN/SAC the
          // invoice prints.
          hsnCode: item.hsnCode || item.hsn || item.hsnSac || '',
          category: item.category || '',
          subcategory: item.subcategory || '',
          brand: item.brand || '',
          model: item.model || '',
          location: [item.locationCity, item.locationState].filter(Boolean).join(', '),
          description: item.description || '',
          // The form speaks labels ("New / Unused"); the API speaks enums (NEW_UNUSED).
          condition: FORM_CONDITION[item.condition] || item.condition || '',
          conditionNote: item.conditionNote || '',
          quantity: item.quantity != null ? String(item.quantity) : '',
          unit: item.unit || 'Units',
          moq: item.moq != null ? String(item.moq) : '',
          referencePrice: item.originalPrice != null ? String(item.originalPrice) : '',
          pricePerUnit: item.unitPrice != null ? String(item.unitPrice) : '',
          currency: 'INR',
          photos: images,
          video: null,
          invoice: null,
          documents: [],
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err?.message || 'Could not load this listing from the platform.');
      });
    return () => { cancelled = true; };
  }, [editId]);

  // ── Validation per step ──────────────────────────────────────
  const validateStep = (s) => {
    const errs = {};
    if (s === 1) {
      if (!form.title.trim())       errs.title       = 'Product name is required.';
      if (!form.category)           errs.category    = 'Please select a category.';
      if (!form.description.trim()) errs.description = 'Description is required.';
      if (!form.location.trim())    errs.location    = 'Location is required.';
    }
    if (s === 2) {
      if (!form.condition) errs.condition = 'Please select a seller-declared condition.';
    }
    if (s === 3) {
      const qty = Number(form.quantity);
      const price = Number(form.pricePerUnit);
      const moq = Number(form.moq || 1);
      if (!form.quantity || qty <= 0) errs.quantity = 'Quantity must be greater than 0.';
      else if (!Number.isInteger(qty)) errs.quantity = 'Quantity must be a whole number of units.';
      else if (qty > LIMITS.LISTING_MAX_QUANTITY) errs.quantity = `Quantity cannot be more than ${formatLimit(LIMITS.LISTING_MAX_QUANTITY)} units on one listing.`;
      if (!form.pricePerUnit || price <= 0) errs.pricePerUnit = 'Please enter a valid price.';
      else if (price > LIMITS.LISTING_MAX_UNIT_PRICE) errs.pricePerUnit = `Price cannot be more than ${formatLimit(LIMITS.LISTING_MAX_UNIT_PRICE)} per unit.`;
      if (moq > qty) errs.moq = 'Minimum order quantity cannot be more than the quantity you are listing.';
    }
    return errs;
  };

  const handleNext = () => {
    if (step < 5) {
      const errs = validateStep(step);
      setErrors(errs);
      if (Object.keys(errs).length > 0) return;
      setErrors({});
      setStep(s => s + 1);
    }
  };

  const handleBack = () => {
    setErrors({});
    setStep(s => s - 1);
  };

  // ── Save Draft ───────────────────────────────────────────────
  const handleSaveDraft = async () => {
    if (isEditing) {
      try {
        const imageUrls = await resolveImageUrls({ skipUpload: saveWithoutImages });
        await updateInventoryItemApi(editId, toApiPayload(form, 'DRAFT', imageUrls));
        alert('Listing updated as a draft.');
        navigate('/inventory');
      } catch (err) {
        setSubmitError(err?.message || 'The draft could not be saved. Please try again.');
      }
      return;
    }
    try {
      const imageUrls = await resolveImageUrls({ skipUpload: saveWithoutImages });
      const created = await createInventoryItem(toApiPayload(form, 'DRAFT', imageUrls));
      setSavedId(created.id);
      alert('Draft saved. You can continue editing it from your Inventory page.');
      navigate('/inventory');
    } catch (err) {
      setSubmitError(err?.message || 'The draft could not be saved. Please try again.');
    }
  };

  // ── Submit ───────────────────────────────────────────────────
  /**
   * Uploads any newly chosen photo files and returns the full list of image URLs.
   * Throws if storage refuses, so the listing is never saved pointing at images that do not
   * exist.
   */
  const resolveImageUrls = async ({ skipUpload = false } = {}) => {
    const chosen = form.photos || [];
    // A photo entry is either a stored URL or a picked file. Entries from an older session that
    // lost their file cannot be uploaded, so they are reported instead of failing the whole save.
    const files = chosen
      .filter((photo) => typeof photo !== 'string')
      .map((photo) => photo.file || photo)
      .filter((file) => typeof File !== 'undefined' && file instanceof File);
    const existingUrls = chosen.filter((photo) => typeof photo === 'string');

    // Saving without photos is a deliberate choice, not a silent drop.
    if (skipUpload || files.length === 0) return existingUrls;

    try {
      const uploaded = await uploadProductImages(files);
      const urls = [...existingUrls, ...uploaded.map((asset) => asset.secureUrl)];
      setForm((prev) => ({ ...prev, photos: urls }));
      setImageError('');
      return urls;
    } catch (err) {
      // The files stay in form.photos, so nothing the seller picked is lost and a retry
      // uploads the same selection.
      const status = err?.status;
      let message;
      if (status === 503) {
        message = 'Image storage is not set up on this server yet. You can save the listing without photos and add them once it is.';
      } else if (status === 401 || status === 403) {
        message = 'Your session cannot upload images. Sign in again, or save without photos.';
      } else if (status === 413 || status === 400) {
        message = err.message || 'One of the photos was rejected (too large, or not an image). Remove it and try again, or save without photos.';
      } else {
        message = err?.message || 'The photos could not be uploaded just now.';
      }
      setImageError(message);
      const wrapped = new Error(message);
      wrapped.isImageError = true;
      throw wrapped;
    }
  };

  const handleSubmit = async ({ skipUpload = false } = {}) => {
    // One listing per click: a second press while the first is still in flight would create a
    // duplicate listing on the server.
    if (phase === 'processing') return;
    setSubmitError('');
    setPhase('processing');

    try {
      // Passed in, not read from state: the "Save without photos" button sets the flag and calls
      // this in the same tick, so the state value was still the old one and the same bad file was
      // uploaded again.
      const imageUrls = await resolveImageUrls({ skipUpload: skipUpload || saveWithoutImages });

      if (isEditing) {
        const updated = await updateInventoryItemApi(editId, toApiPayload(form, 'ACTIVE', imageUrls));
        setSavedId(updated.id);
        setPhase('intelligence');
        return;
      }

      // A listing already created in this session is updated, not created again: pressing submit
      // twice used to leave two identical listings behind.
      const saved = savedId
        ? await updateInventoryItemApi(savedId, toApiPayload(form, 'ACTIVE', imageUrls))
        : await createInventoryItem(toApiPayload(form, 'ACTIVE', imageUrls));
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* nothing to clear */ }
      setSavedId(saved.id);
      setPhase('intelligence');
    } catch (err) {
      // Never claim success when the API refused the listing, and never take the form away: the
      // phase used to be set to a value nothing rendered, so the fields and the submit button
      // disappeared and only the banner was left. The seller stays on the step they were on.
      if (err?.isImageError) {
        setPhase('form');
        setStep(4);
        return;
      }
      setSubmitError(err?.message || 'The listing could not be saved. Please try again.');
      setPhase('form');
      if (isEditing) setStep(5);
    }
  };

  const handleViewInventory = () => {
    setPhase('success');
  };

  // ── Render ───────────────────────────────────────────────────
  return (
    <DashboardLayout>
      <div className={styles.pageWrap}>

        <Link to="/inventory" className={styles.backLink}>
          <ArrowLeft size={14} /> Back to Inventory
        </Link>

        {imageError && (
          <div role="alert" style={{
            background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e',
            borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14,
          }}>
            <strong>Your photos did not upload.</strong> {imageError}
            <div style={{ marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => { setImageError(''); handleSubmit({ skipUpload: false }); }}
                style={{ border: '1px solid #92400e', background: '#fff', color: '#92400e', borderRadius: 8, padding: '6px 12px', fontWeight: 600, cursor: 'pointer' }}
              >
                Try the upload again
              </button>
              <button
                type="button"
                onClick={() => { setSaveWithoutImages(true); setImageError(''); handleSubmit({ skipUpload: true }); }}
                style={{ border: '1px solid #92400e', background: '#92400e', color: '#fff', borderRadius: 8, padding: '6px 12px', fontWeight: 600, cursor: 'pointer' }}
              >
                Save without photos
              </button>
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 12 }}>
              Nothing you typed is lost, and the photos you picked are still attached to this form.
            </p>
          </div>
        )}

        {loadError && (
          <div role="alert" style={{
            background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b',
            borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14,
          }}>
            <strong>This listing could not be loaded.</strong> {loadError} Editing it now would
            overwrite it with an empty form, so reload before making changes.
          </div>
        )}

        {draftRestored && (
          <div role="status" style={{
            background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af',
            borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14,
          }}>
            <strong>Draft restored.</strong> We kept what you had typed before the page reloaded. Photos and documents need adding again.
          </div>
        )}

        {submitError && (
          <div role="alert" style={{
            background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b',
            borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 14,
          }}>
            <strong>Your listing was not saved.</strong> {submitError}
          </div>
        )}

        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>{isEditing ? 'Edit Inventory' : 'Add Inventory'}</h1>
          <p className={styles.pageSubtitle}>
            {isEditing
              ? 'Update your inventory specifications, pricing, declared condition, and verification evidence.'
              : 'List your surplus or excess inventory on Dead2Deal.'}
          </p>
        </div>

        {/* Processing state */}
        {phase === 'processing' && (
          <div className={styles.formCard}>
            <div className={styles.processingCard}>
              <div className={styles.processingSpinner} />
              <h3 className={styles.processingTitle}>Analyzing inventory opportunity…</h3>
              <p className={styles.processingText}>Dead2Deal Inventory Engine is generating market intelligence for your listing.</p>
            </div>
          </div>
        )}

        {/* Intelligence result */}
        {phase === 'intelligence' && (
          <IntelligenceResult
            onViewInventory={handleViewInventory}
            onGoInventory={() => navigate('/inventory')}
            wasEditing={isEditing}
          />
        )}

        {/* Success state */}
        {phase === 'success' && (
          <div className={styles.successCard}>
            <span className={styles.successIcon}>🎉</span>
            <h2 className={styles.successTitle}>Listing Created Successfully</h2>
            <p className={styles.successText}>
              Your inventory has been listed and is now Active. Verified buyers can discover and make offers on your listing.
            </p>
            <div className={styles.successActions}>
              <Link to="/inventory" className={styles.btnNext} style={{ textDecoration: 'none' }}>
                View Inventory →
              </Link>
              <Link to="/marketplace" className={styles.btnBack} style={{ textDecoration: 'none' }}>
                Browse Marketplace
              </Link>
            </div>
          </div>
        )}

        {/* Form steps */}
        {phase === 'form' && (
          <>
            <StepIndicator current={step} />

            {step === 1 && <ProductStep   data={form} onChange={setForm} errors={errors} />}
            {step === 2 && <ConditionStep data={form} onChange={setForm} errors={errors} />}
            {step === 3 && <PricingStep   data={form} onChange={setForm} errors={errors} />}
            {step === 4 && <EvidenceStep  data={form} onChange={setForm} />}
            {step === 5 && <ReviewStep    data={form} />}

            {/* Navigation */}
            <div className={styles.formNav}>
              <div className={styles.navLeft}>
                {step > 1 && (
                  <button className={styles.btnBack} onClick={handleBack} id="form-back-btn">
                    <ArrowLeft size={14} /> Back
                  </button>
                )}
              </div>
              <div className={styles.navRight}>
                <button className={styles.btnDraft} onClick={handleSaveDraft} id="form-draft-btn">
                  {isEditing ? 'Save as Draft' : 'Save Draft'}
                </button>
                {step < 5 ? (
                  <button className={styles.btnNext} onClick={handleNext} id="form-next-btn">
                    Continue <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    className={styles.btnSubmit}
                    onClick={handleSubmit}
                    id="form-submit-btn"
                    disabled={phase === 'processing'}
                  >
                    {phase === 'processing'
                      ? 'Publishing...'
                      : (isEditing ? 'Update & Publish Listing' : 'Submit Listing')}
                  </button>
                )}
              </div>
            </div>
          </>
        )}

      </div>
    </DashboardLayout>
  );
}
