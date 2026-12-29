import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, Truck, FileText, Download, ChevronRight,
  Search, ShieldCheck, CheckCircle2, Clock, MapPin
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import { getOrdersForBuyer, ORDER_STATUS } from '../../data/orders';
import { useAuth } from '../../context/AuthContext';
import styles from './Orders.module.css';

const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

const formatDate = (isoStr) => {
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const STATUS_BADGE_STYLE = {
  [ORDER_STATUS.RFQ_SUBMITTED]: { bg: '#eff6ff', color: '#1d4ed8', icon: FileText },
  [ORDER_STATUS.UNDER_REVIEW]:  { bg: '#fef3c7', color: '#b45309', icon: Clock },
  [ORDER_STATUS.IN_TRANSIT]:    { bg: '#e0f2fe', color: '#0369a1', icon: Truck },
  [ORDER_STATUS.DELIVERED]:     { bg: '#dcfce7', color: '#15803d', icon: CheckCircle2 },
  [ORDER_STATUS.COMPLETED]:     { bg: '#ecfdf5', color: '#047857', icon: CheckCircle2 },
  [ORDER_STATUS.PROCESSING]:    { bg: '#fef3c7', color: '#b45309', icon: Clock },
};

export default function BuyerOrdersView() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadMsg, setDownloadMsg] = useState('');

  const buyerOrders = getOrdersForBuyer(user?.id || 'user_002');

  const filteredOrders = buyerOrders.filter((ord) => {
    const matchesTab =
      activeTab === 'All' ||
      (activeTab === 'RFQ Enquiries' && (ord.status === ORDER_STATUS.RFQ_SUBMITTED || ord.status === ORDER_STATUS.UNDER_REVIEW)) ||
      (activeTab === 'In Transit' && ord.status === ORDER_STATUS.IN_TRANSIT) ||
      (activeTab === 'Completed' && (ord.status === ORDER_STATUS.COMPLETED || ord.status === ORDER_STATUS.DELIVERED));
    const matchesSearch =
      ord.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ord.items.some((i) => i.title.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const handleDownloadInvoice = (orderId) => {
    setDownloadMsg(`Tax Invoice for ${orderId} generated & downloaded.`);
    setTimeout(() => setDownloadMsg(''), 4000);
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
            <span className={styles.breadcrumbCurrent}>My Purchase Orders</span>
          </nav>

          <div className={styles.headerRow}>
            <div>
              <h1 className={styles.pageTitle}>Purchase Orders &amp; Escrow Deliveries</h1>
              <p className={styles.subtitle}>
                Track shipments, download tax invoices, and inspect delivered surplus lots before escrow release.
              </p>
            </div>
            <Link to="/marketplace" className={styles.newProcureBtn}>
              + Explore New Deals
            </Link>
          </div>

          {downloadMsg && (
            <div className={styles.alertSuccess}>
              <CheckCircle2 size={18} />
              <span>{downloadMsg}</span>
            </div>
          )}

          {/* Controls: Tabs & Search */}
          <div className={styles.controlsRow}>
            <div className={styles.tabs}>
              {['All', 'RFQ Enquiries', 'In Transit', 'Completed'].map((tab) => (
                <button
                  key={tab}
                  className={`${styles.tabBtn} ${activeTab === tab ? styles.tabBtnActive : ''}`}
                  onClick={() => setActiveTab(tab)}
                  type="button"
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className={styles.searchWrap}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search by Order ID or item..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>

          {/* Order Cards */}
          {filteredOrders.length === 0 ? (
            <div className={styles.emptyCard}>
              <Package size={48} className={styles.emptyIcon} />
              <h3>No purchase orders found</h3>
              <p>You do not have any orders matching your current filters.</p>
              <Link to="/marketplace" className={styles.exploreBtn}>
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <div className={styles.ordersList}>
              {filteredOrders.map((ord) => {
                const badge = STATUS_BADGE_STYLE[ord.status] || { bg: '#f1f5f9', color: '#475569', icon: Package };
                const StatusIcon = badge.icon;

                return (
                  <div key={ord.id} className={styles.orderCard}>
                    {/* Order Head */}
                    <div className={styles.orderCardHead}>
                      <div className={styles.headLeft}>
                        <span className={styles.orderId}>{ord.id}</span>
                        <span className={styles.orderDate}>Placed on {formatDate(ord.createdAt)}</span>
                      </div>
                      <div className={styles.headRight}>
                        <span
                          className={styles.statusPill}
                          style={{ background: badge.bg, color: badge.color }}
                        >
                          <StatusIcon size={14} />
                          {ord.status}
                        </span>
                      </div>
                    </div>

                    {/* Order Body */}
                    <div className={styles.orderCardBody}>
                      {/* Items */}
                      <div className={styles.itemsSection}>
                        {ord.items.map((item) => (
                          <div key={item.id} className={styles.itemRow}>
                            <img src={item.image} alt={item.title} className={styles.itemThumb} />
                            <div className={styles.itemMeta}>
                              <h4>{item.title}</h4>
                              <p className={styles.sellerName}>Sold by: <strong>{ord.seller.company}</strong> ({ord.seller.location})</p>
                              <div className={styles.itemSpecs}>
                                <span>Condition: <strong>{item.condition}</strong></span>
                                <span>Qty: <strong>{item.quantity} units</strong></span>
                                <span>HSN: {item.hsnCode}</span>
                              </div>
                            </div>
                            <div className={styles.itemPriceCol}>
                              <span className={styles.itemTotal}>₹{formatINR(item.totalPrice)}</span>
                              <span className={styles.itemUnit}>₹{formatINR(item.unitPrice)} / unit</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Tracking / Milestones */}
                      {ord.tracking && (
                        <div className={styles.trackingBox}>
                          <div className={styles.trackingMeta}>
                            <div>
                              <span className={styles.trackLabel}>Carrier &amp; Tracking:</span>
                              <strong>{ord.tracking.carrier} — {ord.tracking.trackingNumber}</strong>
                            </div>
                            <div>
                              <span className={styles.trackLabel}>Status:</span>
                              <span>{ord.tracking.currentLocation}</span>
                            </div>
                          </div>

                          <div className={styles.milestonesBar}>
                            {ord.tracking.milestones.map((m, idx) => (
                              <div
                                key={idx}
                                className={`${styles.milestone} ${m.completed ? styles.milestoneDone : ''}`}
                              >
                                <div className={styles.milestoneDot} />
                                <span className={styles.milestoneTitle}>{m.title}</span>
                                <span className={styles.milestoneDate}>{m.date}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Order Foot */}
                    <div className={styles.orderCardFoot}>
                      <div className={styles.escrowStatus}>
                        <ShieldCheck size={18} className={styles.escrowIcon} />
                        <div>
                          <strong>{ord.pricing.paymentStatus}</strong>
                          <p>Total Deal Value: <strong>₹{formatINR(ord.pricing.totalAmount)}</strong> (incl. 18% GST &amp; Freight)</p>
                        </div>
                      </div>

                      <div className={styles.footActions}>
                        <button
                          type="button"
                          className={styles.invoiceBtn}
                          onClick={() => handleDownloadInvoice(ord.id)}
                        >
                          <Download size={14} /> Tax Invoice &amp; Challan
                        </button>
                        <Link to="/offers" className={styles.detailsBtn}>
                          Deal Log &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </main>

      <Footer />
    </div>
  );
}
