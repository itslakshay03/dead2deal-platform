import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2, Heart, Plus, Minus, ArrowRight, ShieldCheck,
  Package, Truck, ShoppingBag, CheckCircle2, ChevronRight,
  Info, AlertCircle, FileText
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import ConditionBadge from '../../components/ui/ConditionBadge';
import { useCommerce } from '../../context/CommerceContext';
import { useAuth } from '../../context/AuthContext';
import { createRFQ } from '../../services/rfqService';
import styles from './CartPage.module.css';
import { formatINR } from '../../utils/currency.js';
import { unitLabel } from '../../utils/units.js';



export default function CartPage() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    toggleWishlist,
    isInWishlist,
  } = useCommerce();

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [checkoutStep, setCheckoutStep] = useState('cart'); // 'cart' | 'confirm' | 'success'
  const [orderRef, setOrderRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // Calculations
  // Freight is quoted by the seller after they see the destination and the load, and the GST
  // treatment follows the seller's invoice. A fixed freight figure and a flat 18% on the cart
  // were placeholders shown as if they were prices, so the summary states only what it knows.
  const grandTotal = cartSubtotal;

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/cart');
      return;
    }
    setIsSubmitting(true);
    setCheckoutError('');
    try {
      const rfqs = await Promise.all(cart.map(({ product, quantity }) => createRFQ({
        inventoryItemId: product.id,
        quantity,
        requestedPrice: Number(product.pricePerUnit),
        message: 'Submitted from the Dead2Deal procurement cart.',
      })));
      // The seller sees the request in their list; the buyer only needs to know how many went
      // out. A fragment of a database id is not a reference anyone can quote.
      setOrderRef(`${rfqs.length} request${rfqs.length === 1 ? '' : 's'} sent to ${rfqs.length === 1 ? 'the seller' : 'the sellers'}`);
      await clearCart();
      setCheckoutStep('success');
    } catch (error) {
      setCheckoutError(error.message || 'Unable to submit the procurement RFQ. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <PublicNavbar />

      <main className={styles.main}>
        <div className={styles.container}>

          {/* Breadcrumbs */}
          <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <Link to="/marketplace">Marketplace</Link>
            <ChevronRight size={14} />
            <span className={styles.breadcrumbCurrent}>Procurement Cart</span>
          </nav>

          <h1 className={styles.pageTitle}>
            {checkoutStep === 'success'
              ? 'Requests sent'
              : cartCount === 0
                ? 'Your cart is empty'
                : `Industrial Procurement Cart (${cartCount} ${cartCount === 1 ? 'item' : 'items'})`}
          </h1>

          {checkoutStep === 'success' ? (
            <div className={styles.successCard}>
              <div className={styles.successIconWrap}>
                <CheckCircle2 size={48} />
              </div>
              <h2>Procurement RFQ &amp; Enquiry Transmitted!</h2>
              <p className={styles.orderRef}>
                <strong>{orderRef}</strong>
              </p>
              <p className={styles.successDesc}>
                Your consolidated procurement request has been transmitted directly to the sellers on the platform. No upfront payment has been deducted. Sellers will review stock availability, confirm logistics, and provide formal commercial proforma invoices in your Deals / Orders dashboard.
              </p>
              <div className={styles.successActions}>
                <Link to="/offers" className={styles.primaryBtn}>
                  Track these requests in Offers <ArrowRight size={16} />
                </Link>
                <Link to="/marketplace" className={styles.secondaryBtn}>
                  Continue Browsing Surplus
                </Link>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className={styles.emptyCartCard}>
              <div className={styles.emptyIconWrap}>
                <ShoppingBag size={54} />
              </div>
              <h2>Your Procurement Cart is Empty</h2>
              <p>Explore surplus industrial machinery, electrical equipment, and raw material lots ready for immediate procurement.</p>
              <Link to="/marketplace" className={styles.exploreBtn}>
                Browse Marketplace <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className={styles.cartLayout}>

              {/* Cart Items List */}
              <div className={styles.itemsList}>
                <div className={styles.listHeader}>
                  <span>Item Details</span>
                  <span>Quantity (MOQ)</span>
                  <span>Price / Total</span>
                </div>

                {cart.map(({ product, quantity }) => {
                  const lineTotal = product.pricePerUnit * quantity;
                  const moq = product.moq || 1;

                  return (
                    <div key={product.id} className={styles.cartItem}>
                      <div className={styles.itemMain}>
                        <img
                          src={product.images[0]}
                          alt={product.title}
                          className={styles.itemImage}
                          width={96}
                          height={96}
                          loading="lazy"
                          decoding="async"
                        />
                        <div className={styles.itemInfo}>
                          <Link to={`/marketplace/${product.id}`} className={styles.itemTitle}>
                            {product.title}
                          </Link>
                          <span className={styles.itemCategory}>{product.category}</span>
                          <div className={styles.badgeRow}>
                            <ConditionBadge condition={product.condition} size="sm" />
                            {product.location?.display && (
                              <span className={styles.locationPill}>
                                📍 {product.location.display}
                              </span>
                            )}
                          </div>
                          <div className={styles.itemActions}>
                            <button
                              type="button"
                              className={styles.actionBtn}
                              onClick={() => removeFromCart(product.id)}
                            >
                              <Trash2 size={14} /> Remove
                            </button>
                            <button
                              type="button"
                              className={`${styles.actionBtn} ${isInWishlist(product.id) ? styles.actionActive : ''}`}
                              onClick={() => toggleWishlist(product)}
                            >
                              <Heart size={14} />
                              {isInWishlist(product.id) ? 'Saved in Wishlist' : 'Save for Later'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Quantity Controller */}
                      <div className={styles.qtyCol}>
                        <div className={styles.qtyControls}>
                          <button
                            type="button"
                            className={styles.qtyBtn}
                            onClick={() => updateCartQuantity(product.id, Math.max(moq, quantity - 1))}
                            disabled={quantity <= moq}
                            title={quantity <= moq ? `Minimum Order Quantity is ${moq}` : 'Decrease quantity'}
                          >
                            <Minus size={14} />
                          </button>
                          {/* Typing beats clicking: a 22,000 unit order is not 22,000 presses. */}
                          <input
                            type="number"
                            value={quantity}
                            min={moq}
                            max={product.quantity}
                            step={1}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (!Number.isFinite(v)) return;
                              updateCartQuantity(product.id, Math.min(product.quantity, Math.max(moq, Math.floor(v))));
                            }}
                            aria-label={`Quantity for ${product.title || 'this item'}`}
                            style={{ width: 84, textAlign: 'center', padding: '6px 8px', borderRadius: 8, border: '1px solid #e2e8f0', fontWeight: 700 }}
                          />
                          <button
                            type="button"
                            className={styles.qtyBtn}
                            onClick={() => updateCartQuantity(product.id, Math.min(product.quantity, quantity + 1))}
                            disabled={quantity >= product.quantity}
                            title="Increase quantity"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <span className={styles.moqNote}>
                          MOQ: {moq} {unitLabel(product.unit, moq)} | Max: {product.quantity.toLocaleString('en-IN')} {unitLabel(product.unit, product.quantity)}
                        </span>
                      </div>

                      {/* Price Col */}
                      <div className={styles.priceCol}>
                        <div className={styles.linePrice}>₹{formatINR(lineTotal)}</div>
                        <div className={styles.unitPrice}>₹{formatINR(product.pricePerUnit)} / {unitLabel(product.unit, 2)}, excl. GST</div>
                      </div>
                    </div>
                  );
                })}

                <div className={styles.cartFooterActions}>
                  <Link to="/marketplace" className={styles.continueLink}>
                    &larr; Continue Shopping
                  </Link>
                  <button
                    type="button"
                    className={styles.clearCartBtn}
                    onClick={clearCart}
                  >
                    Clear Cart
                  </button>
                </div>
              </div>

              {/* Order Summary Sidebar */}
              <div className={styles.summarySidebar}>
                <div className={styles.summaryCard}>
                  <h3 className={styles.summaryTitle}>Procurement Summary</h3>

                  <div className={styles.summaryRow}>
                    <span>Estimated Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})</span>
                    <span>₹{formatINR(cartSubtotal)} <small style={{ color: '#6b7280', fontSize: 11 }}>excl. GST</small></span>
                  </div>

                  <div className={styles.summaryRow}>
                    <span className={styles.withTip}>
                      Freight
                      <Truck size={14} />
                    </span>
                    <span>Quoted after review</span>
                  </div>

                  <div className={styles.summaryRow}>
                    <span>GST</span>
                    <span>Added on the order, at the category rate</span>
                  </div>

                  <div className={styles.divider} />

                  <div className={styles.totalRow}>
                    <span>Estimated goods value</span>
                    <span className={styles.grandTotal}>₹{formatINR(grandTotal)}</span>
                  </div>

                  <p className={styles.taxNotice}>
                    Freight is quoted by the seller in their quotation. GST on the goods is added when the
                    order is placed, at the rate configured for the category, and the order page shows the
                    amount with its CGST/SGST split. Nothing is charged here: the order is placed after you
                    accept the seller&rsquo;s quote.
                  </p>

                  <button
                    type="button"
                    className={styles.checkoutBtn}
                    onClick={handleCheckout}
                    id="submit-procurement-enquiry-btn"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Submitting RFQ…' : 'Proceed to RFQ / Enquiry'} <ArrowRight size={16} />
                  </button>

                  {checkoutError && (
                    <p role="alert" style={{ color: '#b91c1c', fontSize: '0.78rem', marginTop: '10px' }}>
                      {checkoutError}
                    </p>
                  )}

                  <div className={styles.escrowTrustBadge}>
                    <ShieldCheck size={20} className={styles.escrowIcon} />
                    <div>
                      <strong>100% Escrow Protection</strong>
                      <p>Bank escrow holds payments safely until inspection verification at your site.</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>
      </main>

      <Footer />
    </div>
  );
}
